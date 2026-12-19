import assert from "node:assert/strict";
import { after, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { canon, decode, relate } from "../src/lib/partdna.js";

const originalFetch = globalThis.fetch;
after(() => { globalThis.fetch = originalFetch; });

test("bearing matching preserves clearance, seal variant and other markings", () => {
  const query = decode("SKF 6205-2RSH");
  assert.equal(relate(query, decode("SKF 6205-2RSH"))[0], "exact");
  for (const candidate of ["SKF 6205-2RS1", "SKF 6205-2RSH/C3", "SKF 6205-2RSH P6", "6205-2RSH", "FAG 6205-2RSH"]) {
    assert.equal(relate(query, decode(candidate))[0], "verify", candidate);
  }
  assert.equal(canon(decode("6305ZZC3")), "6305-ZZ/C3");
  assert.equal(relate(decode("Contactor 32A 415V"), decode("Contactor 40A"))[0], "verify");
  assert.equal(relate(decode("Contactor 32A 415V"), decode("Contactor 32A 230V")), null);
});

test("prototype search, pickup, retry and import work with saved browser data", async () => {
  const store = new Map();
  Object.assign(globalThis, {
    window: {},
    location: { hash: "" },
    addEventListener() {},
    localStorage: { getItem: (key) => store.get(key), setItem: (key, value) => store.set(key, value) },
    fetch: async () => ({ ok: false }),
  });
  const m = await import("../src/app/engine.js");
  m.start();
  await delay(15);
  const { E, startPing, answer, search } = m;
  const listing = () => E.LIST.find((l) => l.sid === "s1" && l.raw === "SKF 6205-2RSH");

  assert.ok(E.ST.res.some((o) => o.rel === "verify" && o.l.raw.endsWith("/C3")));
  assert.equal(listing().qty, 6);
  startPing();
  answer("s1", "yes", "teammate");
  m.closeOrder();
  m.closeOrder();
  assert.equal(listing().qty, 5);
  assert.equal(JSON.parse(store.get("lr:orders")).length, 1);

  const reload = await import("../src/app/engine.js?reload");
  reload.start();
  await delay(15);
  assert.equal(reload.E.LIST.find((l) => l.revision === listing().revision).qty, 5);

  search("SKF 6205-2RSH");
  startPing();
  answer("s1", "yes", "teammate");
  E.ST.ping.expires = Date.now() - 1;
  m.closeOrder();
  assert.equal(E.ST.box.type, "expired");
  assert.equal(JSON.parse(store.get("lr:orders")).length, 1);

  search("SKF 6205-2RSH");
  startPing();
  answer("s1", "no");
  search("B-52");
  await delay(925);
  assert.equal(E.ST.q, "B-52");
  assert.equal(E.ST.ping, null);

  let rejectAI;
  E.AI = { ask: () => new Promise((_, reject) => { rejectAI = reject; }) };
  search("unmarked spare");
  search("B-52");
  rejectAI(new Error("offline"));
  await delay(0);
  assert.equal(E.ST.q, "B-52");
  assert.equal(E.ST.busy, "");

  const sheet = (text) => m.sheetFile({ name: "stock.csv", text: async () => text });
  await sheet('Part,Qty\r\n"SKF\r\n6205-2RSH",4');
  assert.equal(m.impRows().length, 1);
  assert.equal(m.impRows()[0].qty, 4);
  await m.publish();
  await m.publish();
  assert.equal(E.SELLERS.filter((s) => s.name === E.nsn).length, 1);
  assert.equal(E.LIST.filter((l) => l.raw.includes("\n")).length, 1);
  await sheet('Part,Qty\r\n"SKF\r\n6205-2RSH",0');
  await m.publish();
  assert.equal(E.LIST.find((l) => l.raw.includes("\n")).qty, 0);
  await sheet("Part,Row\nSKF 6205-2RSH,1");
  assert.equal(m.impRows()[0].qty, null);
  await sheet("");
  assert.equal(E.IMP, null);
});

test("AI falls back to rules without a shared quota and denies Claude calls when quota fails", async () => {
  const names = ["ANTHROPIC_API_KEY", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "LR_AI_DAILY_LIMIT"];
  const prior = names.map((key) => process.env[key]);
  const req = { method: "POST", headers: {}, body: { kind: "one", text: "6205-2RS" } };
  const call = async (handler, request = req) => {
    const response = {
      setHeader() {},
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; return this; },
    };
    await handler(request, response);
    return response;
  };
  try {
    for (const key of names) delete process.env[key];
    const { default: off } = await import("../api/ai.js?off");
    assert.equal((await call(off, { method: "GET" })).body.ai, false);
    process.env.ANTHROPIC_API_KEY = "test";
    process.env.UPSTASH_REDIS_REST_URL = "https://quota.example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test";
    const { default: on } = await import("../api/ai.js?on");
    globalThis.fetch = async (url) => {
      assert.equal(url, process.env.UPSTASH_REDIS_REST_URL);
      return { ok: true, json: async () => ({ result: 0 }) };
    };
    assert.equal((await call(on)).code, 429);
    globalThis.fetch = async () => { throw new Error("Unavailable"); };
    assert.equal((await call(on)).code, 503);
  } finally {
    for (const [i, key] of names.entries()) {
      if (prior[i] === undefined) delete process.env[key];
      else process.env[key] = prior[i];
    }
    globalThis.fetch = originalFetch;
  }
});
