// LineRescue AI endpoint: reads part text, stock-sheet lines and part photos with Claude.
// Claude calls are available only when a shared request budget is configured.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.LR_MODEL || "claude-opus-5-5";
const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const dailyLimit = Number(process.env.LR_AI_DAILY_LIMIT || 100);
const client = process.env.ANTHROPIC_API_KEY && redisUrl && redisToken && Number.isSafeInteger(dailyLimit) && dailyLimit > 0
  ? new Anthropic()
  : null;

const FORMAT = `Map it to ONE canonical string in exactly one of these forms:
- deep-groove ball bearing: preserve the full visible bearing designation, including the seal or shield suffix and clearance. Do not invent missing markings. Examples: "6205-2RSH/C3", "6304-ZZ", "6206". Convert sizes to the code (25 mm bore, 52 mm OD = 6205; 30 bore, 72 OD = 6306).
- V-belt: section-length, e.g. "B-52", "SPZ-1000". Spoken numbers count ("B fifty two" = "B-52").
- contactor: "contactor <amps>A <coil volts>V", volts left out if not stated, e.g. "contactor 32A 415V". Catalogue numbers count (Schneider LC1D32 = 32 A).
- oil seal: "oil seal <shaft>x<bore>x<width>" in mm.
- induction motor: "motor <hp> HP <rpm> RPM", rpm left out if not stated; convert kW to HP (2.2 kW = 3 HP).
If it is none of these, or you cannot tell, use "".`;

const str = { type: "string" }, num = { type: "number" };
const obj = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });
const SCHEMA = {
  one: obj({ canonical: str, confidence: num, reason: str }),
  photo: obj({ seen: str, canonical: str, confidence: num, reason: str }),
  batch: obj({ items: { type: "array", items: obj({ i: { type: "integer" }, canonical: str, confidence: num }) } }),
};

function prompt(kind, body) {
  if (kind === "one")
    return `You normalise messy spare-part descriptions written by Indian factory engineers and dealers (English, Hindi or Marathi, any script, typos, shorthand).\n${FORMAT}\nGive "confidence" from 0 to 1 and a "reason" under 15 words.\nText: """${body.text}"""`;
  if (kind === "photo")
    return `This is a photo of an industrial spare part, its nameplate or its box, sent by a maintenance engineer whose line has stopped. Read every code or marking you can see on it.\n${FORMAT}\nPut the markings exactly as printed (under 80 characters) in "seen". Give "confidence" from 0 to 1 and a "reason" under 15 words.`;
  return `You normalise messy spare-part descriptions from Indian factory stock sheets (English, Hindi or Marathi, any script, typos, shorthand). For each numbered line:\n${FORMAT}\nReturn one item per line, with "i" the line number and "confidence" from 0 to 1.\n` +
    body.lines.map((t, i) => `${i}. ${t}`).join("\n");
}

// This update is atomic across Vercel instances.
const TAKE_QUOTA = `
  if tonumber(redis.call('GET', KEYS[1]) or '0') >= tonumber(ARGV[1]) or
     tonumber(redis.call('GET', KEYS[2]) or '0') >= 30 then return 0 end
  if redis.call('INCR', KEYS[1]) == 1 then redis.call('EXPIRE', KEYS[1], 90000) end
  if redis.call('INCR', KEYS[2]) == 1 then redis.call('EXPIRE', KEYS[2], 60) end
  return 1
`;
async function takeQuota(ip) {
  const day = new Date().toISOString().slice(0, 10);
  const response = await fetch(redisUrl, {
    method: "POST",
    headers: { authorization: `Bearer ${redisToken}`, "content-type": "application/json" },
    body: JSON.stringify(["EVAL", TAKE_QUOTA, 2, `{linerescue-ai}:day:${day}`, `{linerescue-ai}:visitor:${ip}`, dailyLimit]),
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error("Quota service unavailable");
  const { result } = await response.json();
  if (result !== 0 && result !== 1) throw new Error("Unreadable quota result");
  return result === 1;
}

function clean(kind, b) {
  if (!b || typeof b !== "object") return null;
  if (kind === "one") {
    const text = typeof b.text === "string" ? b.text.trim().slice(0, 300) : "";
    return text ? { text } : null;
  }
  if (kind === "batch") {
    if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 60) return null;
    return { lines: b.lines.map((t) => String(t).replace(/\s+/g, " ").slice(0, 200)) };
  }
  if (kind === "photo") {
    const im = b.image, types = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!im || !types.includes(im.media_type) || typeof im.data !== "string" || im.data.length > 3_500_000) return null;
    return { image: { media_type: im.media_type, data: im.data } };
  }
  return null;
}

async function ask(kind, body) {
  const content = [];
  if (kind === "photo") content.push({ type: "image", source: { type: "base64", ...body.image } });
  content.push({ type: "text", text: prompt(kind, body) });
  const req = {
    model: MODEL,
    max_tokens: kind === "batch" ? 4500 : 512,
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA[kind] } },
    messages: [{ role: "user", content }],
  };
  let msg;
  try {
    // Server-side fallback re-runs a declined request on another model inside the same call.
    msg = await client.beta.messages.create({ ...req, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
  } catch (e) {
    if (!(e instanceof Anthropic.BadRequestError)) throw e;
    msg = await client.messages.create(req); // the plain request, in case the fallback option is refused
  }
  if (msg.stop_reason === "refusal") { const e = new Error("refused"); e.code = "refused"; throw e; }
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ ai: !!client, images: true });
  if (req.method !== "POST") return res.status(405).json({ error: "Use GET or POST." });
  if (!client) return res.status(503).json({ code: "not_granted", error: "AI is not set up on this deployment." });
  const ip = String(req.headers?.["x-forwarded-for"] || "").split(",")[0].trim().slice(0, 64) || "anon";
  const kind = req.body?.kind;
  const body = ["one", "photo", "batch"].includes(kind) ? clean(kind, req.body) : null;
  if (!body) return res.status(400).json({ code: "bad_request", error: "Unreadable request." });
  try {
    if (!(await takeQuota(ip))) return res.status(429).json({ code: "rate_limited", error: "The demo AI request limit was reached." });
  } catch {
    return res.status(503).json({ code: "quota_unavailable", error: "AI temporarily unavailable. Use the rules-based search." });
  }
  try {
    return res.status(200).json({ result: await ask(kind, body) });
  } catch (e) {
    if (e?.code === "refused") return res.status(422).json({ code: "refused", error: "The AI declined this one." });
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ code: "rate_limited", error: "AI is busy." });
    if (e instanceof Anthropic.AuthenticationError) return res.status(503).json({ code: "not_granted", error: "The AI key on this deployment is not valid." });
    if (e instanceof Anthropic.APIError) return res.status(502).json({ code: "upstream", error: `AI error ${e.status ?? ""}`.trim() });
    if (e instanceof SyntaxError) return res.status(502).json({ code: "upstream", error: "AI reply was not readable." });
    return res.status(500).json({ code: "server", error: "Something went wrong." });
  }
}
