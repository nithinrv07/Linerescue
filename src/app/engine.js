/* LineRescue app engine: search, Ping-to-Confirm, gate pass, stock import, cluster figures and the accuracy test.
   Plain JS with mutable state; React reads it through useEngine() and re-renders when emit() runs. */
import { useSyncExternalStore } from "react";
import { decode, canon, relate, sim, norm } from "../lib/partdna.js";
import { connect, imagePart } from "../lib/caps.js";
import { BASE, SAMPLEORD, SAMPLEMISS, SAMPLESHEET, TSAMPLE } from "./data.js";

/* ---------- store ---------- */
let version = 0;
const subs = new Set();
let queued = false;
export function emit() {
  if (queued) return;
  queued = true;
  queueMicrotask(() => { queued = false; version++; subs.forEach((f) => f()); });
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const useEngine = () => { useSyncExternalStore(subscribe, () => version); return E; };

export const VIEWS = ["breakdown", "dealer", "stock", "cluster", "accuracy"];

/* Everything the screens show. */
export const E = {
  view: "breakdown",
  input: "",
  radius: 10,
  ST: { q: "", dec: null, photo: "", img: "", res: [], fix: [], radius: 10, ping: null, busy: "", note: "", box: null },
  mode: "pick",
  caps: { ai: "AI reading: starting", aiOn: false, room: "Live phone: starting", roomOn: false, db: "Saved data: starting", dbOn: false },
  AI: null, AIimg: false, AIoff: "",
  ROOM: null, ROOMOK: false, DEALERS: 0, CUR: null,
  DB: null,
  mic: null, micOn: false,
  live: { orders: [], misses: [], sellers: [], pings: [] },
  SELLERS: [], LIST: [],
  // stock import
  who: "new", nsn: "Gajanan Spares", nsk: "1.8", lmode: "Sell", IMP: null, impErr: "", impAiBusy: false, impAiMsg: "", pubBusy: false, pubMsg: "",
  // cluster
  base: "24", wipeMsg: "",
  // accuracy
  tsetText: TSAMPLE, TSET: [], TAI: {}, TSRC: "sample", accMsg: "", accBusy: false,
};

const GONE = new Set();
export const S = (id) => E.SELLERS.find((s) => s.id === id);
const freshF = (a) => (a === 0 ? 1 : a <= 2 ? 0.85 : a <= 5 ? 0.7 : 0.5);
export const freshT = (a) => (a === 0 ? "confirmed today" : a === 1 ? "sheet 1 day old" : a <= 7 ? `sheet ${a} days old` : "sheet over a week old");
export const kindT = (s) => (s.kind === "dealer" ? "Dealer" : s.kind === "repair" ? "Repair shop" : s.mode === "Pool" ? "Factory · lends via Pool" : "Factory · surplus");

function rebuild() {
  const { live } = E;
  E.SELLERS = BASE.map((s) => ({ ...s }));
  live.sellers.forEach((x) => {
    if (x.base && E.SELLERS.find((s) => s.id === x.base)) return;
    E.SELLERS.push({ id: "d" + x.id, name: String(x.name || "New shop").slice(0, 60), kind: "dealer", km: Math.min(15, Math.max(0.2, +x.km || 2)), deg: +x.deg || 0, rel: 0.8, age: 0, items: [] });
  });
  const LIST = [];
  E.SELLERS.forEach((s) => s.items.forEach(([r, q]) => LIST.push({ sid: s.id, raw: r, qty: q, mode: s.mode === "Pool" ? "Pool" : "Sell", dec: decode(r) })));
  live.sellers.forEach((x) => {
    const sid = x.base && E.SELLERS.find((s) => s.id === x.base) ? x.base : "d" + x.id;
    (Array.isArray(x.items) ? x.items : []).forEach((it) => {
      if (!Array.isArray(it)) return;
      const [r, q, mode, ai] = it;
      const dec = decode(r) || (ai ? decode(ai) : null);
      LIST.push({ sid, raw: String(r).slice(0, 120), qty: +q || 0, mode: mode === "Pool" ? "Pool" : mode === "Hidden" ? "Hidden" : "Sell", dec: dec && ai && !decode(r) ? { ...dec, method: "AI normaliser", ai: true, conf: 0.8 } : dec });
    });
  });
  const SOLD = {};
  live.orders.forEach((o) => { SOLD[o.seller] = (SOLD[o.seller] || 0) + 1; });
  E.SELLERS.forEach((s) => { const n = SOLD[s.name] || 0; s.rel = Math.min(0.99, s.rel + 0.02 * n); if (n) s.age = 0; });
  LIST.forEach((l) => { if (GONE.has(l.sid + "|" + l.raw)) l.qty = 0; });
  E.LIST = LIST;
  if (E.who !== "new" && !S(E.who)) E.who = "new";
  emit();
}

async function save(col, obj) {
  obj = { ...obj, at: Date.now() };
  if (E.DB) {
    try { await E.DB.collection(col).add(obj); return; }
    catch (e) { if (e?.code === "quota_exceeded") E.wipeMsg = "The saved data is full: clear the demo data to keep saving."; }
  }
  E.live[col].push({ ...obj, id: "l" + Math.random().toString(36).slice(2) });
  rebuild();
}

/* ---------- AI ---------- */
const clip = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const conf01 = (v) => Math.max(0, Math.min(1, +v || 0));
async function aiOne(text) {
  const v = await E.AI.ask({ kind: "one", text: String(text).slice(0, 300) });
  return { canonical: clip(v?.canonical, 60), conf: conf01(v?.confidence), reason: clip(v?.reason, 120) };
}
async function aiPhoto(blob) {
  const v = await E.AI.ask({ kind: "photo", image: await imagePart(blob) });
  return { seen: clip(v?.seen, 80), canonical: clip(v?.canonical, 60), conf: conf01(v?.confidence), reason: clip(v?.reason, 120) };
}
async function aiBatch(lines) {
  const v = await E.AI.ask({ kind: "batch", lines: lines.map((t) => String(t).slice(0, 200)) }), out = [];
  (Array.isArray(v?.items) ? v.items : []).forEach((x) => {
    const i = +x?.i;
    if (Number.isInteger(i) && i >= 0 && i < lines.length) out[i] = { canonical: clip(x.canonical, 60), conf: conf01(x.confidence) };
  });
  return out;
}
const aiErr = (e) => (e?.code === "rate_limited" ? "AI is busy (rate limit). Try again in a minute." : e?.code === "network" ? "Can't reach the AI right now. Check the connection and try again." : "AI could not answer this time.");
function fromAI(r, method) {
  const d = r.canonical ? decode(r.canonical) : null;
  if (!d) return null;
  return { ...d, method, conf: r.conf, ai: true, aiwhy: r.reason };
}
async function shrink(file) {
  try {
    const b = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement("canvas");
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob((x) => r(x || file), "image/jpeg", 0.85));
  } catch (e) { return file; }
}

/* ---------- Search ---------- */
export function search(q, dec, log = dec === undefined) {
  const ST = E.ST;
  ST.q = q.trim(); ST.radius = +E.radius; stopPing(); ST.ping = null; ST.box = null;
  const d = (ST.dec = dec !== undefined ? dec : decode(ST.q));
  const best = {};
  const lowAI = d && d.ai && d.conf < 0.8;
  E.LIST.forEach((l) => {
    const s = S(l.sid);
    if (!s || s.km > ST.radius || l.qty <= 0 || l.mode === "Hidden") return;
    let r = d ? relate(d, l.dec) : null;
    if (!d && ST.q.length > 2) { const x = sim(ST.q, l.raw); if (x >= 0.45) r = ["verify", `Text match ${Math.round(x * 100)}% only: part not decoded`]; }
    if (!r) return;
    if (lowAI) r = ["verify", `AI match ${Math.round(d.conf * 100)}%: engineer confirms before fitting`];
    const p = s.rel * freshF(s.age) * (r[0] === "verify" ? 0.85 : 1);
    const pick = Math.round((s.km / 22) * 60 + 6), cour = Math.round(10 + (s.km / 18) * 60);
    const score = Math.min(pick, cour) + (1 - p) * 45 + (r[0] === "verify" ? 15 : r[0] === "drop-in" ? 5 : 0);
    const o = { s, l, rel: r[0], why: r[1], p, pick, cour, score };
    if (!best[s.id] || score < best[s.id].score) best[s.id] = o;
  });
  ST.res = Object.values(best).sort((a, b) => a.score - b.score);
  ST.fix = (d && d.fam === "motor") || !ST.res.length ? E.SELLERS.filter((s) => s.kind === "repair" && s.km <= ST.radius) : [];
  const askAI = !d && E.AI && ST.q.length > 2 && dec === undefined;
  emit();
  if (log && ST.q && !ST.res.length && !askAI) save("misses", { q: ST.q.slice(0, 120), km: ST.radius });
  if (askAI) runAI(ST.q);
}
async function runAI(q) {
  const ST = E.ST;
  ST.busy = "Rules could not read this. Asking the AI normaliser…"; emit();
  try {
    const r = await aiOne(q);
    if (ST.q !== q.trim()) return;
    ST.busy = "";
    const d = fromAI(r, "AI normaliser");
    if (d) { ST.note = `AI read “${q}” as ${r.canonical}${r.reason ? " · " + r.reason : ""}`; search(q, d, true); }
    else { ST.note = "The AI normaliser could not map this to a part family we stock yet."; search(q, null, true); }
  } catch (e) { ST.busy = ""; ST.note = aiErr(e); search(q, null, true); }
}

export function submitSearch() { const ST = E.ST; ST.photo = ""; clearImg(); ST.note = ""; search(E.input); }
export function setRadius(v) { E.radius = +v; if (E.ST.q && !E.ST.ping) search(E.ST.q, E.ST.dec); else emit(); }
export function setInput(v) { E.input = v; emit(); }
function clearImg() { if (E.ST.img) URL.revokeObjectURL(E.ST.img); E.ST.img = ""; }
export function samplePhoto(p) {
  const ST = E.ST;
  E.input = p.t; clearImg(); ST.note = "Sample photo: its markings are read from the drawing, not by AI."; ST.photo = p.t; search(p.t);
}
export async function photoFile(f) {
  const ST = E.ST;
  stopPing(); ST.ping = null; ST.box = null;
  clearImg(); ST.img = URL.createObjectURL(f); ST.photo = ""; ST.note = "";
  if (!E.AI || !E.AIimg) {
    ST.q = ""; ST.dec = null; ST.res = []; ST.fix = [];
    ST.note = E.AI ? "This site can’t send photos to AI. Type the code you can see on the part, or pick a sample photo." : "AI is not set up on this site. Type the code you can see on the part, or pick a sample photo.";
    emit(); return false;
  }
  ST.q = ""; ST.dec = null; ST.res = []; ST.fix = []; ST.busy = "AI is reading the markings on your photo…"; emit();
  try {
    const r = await aiPhoto(await shrink(f));
    ST.busy = ""; ST.photo = r.seen || "no clear markings";
    const q = r.canonical || r.seen;
    if (!q) { ST.note = "The AI could not read a code on this photo. Try a closer, sharper shot of the markings or nameplate."; emit(); return true; }
    E.input = q;
    const d = fromAI({ ...r, canonical: r.canonical || r.seen }, "vision + rules");
    ST.note = r.reason ? "AI: " + r.reason : "";
    search(q, d || null);
  } catch (err) { ST.busy = ""; ST.note = aiErr(err); emit(); }
  return true;
}

/* ---------- Live dealer phone ---------- */
function roomEmit(t, d) { try { E.ROOM?.emit(t, d); } catch (e) { /* the other window may be gone */ } }
function sendPing() {
  const pg = E.ST.ping;
  if (!pg || !pg.live) return;
  const f = S(pg.ids[0]), o = E.ST.res.find((r) => r.s.id === f.id);
  roomEmit("ping", { pid: pg.pid, seller: f.name, km: f.km, part: E.ST.dec ? E.ST.dec.label : E.ST.q, raw: o ? o.l.raw : "", at: pg.t0 });
}
function sendState() {
  const pg = E.ST.ping;
  if (!pg || !pg.live) return;
  roomEmit("state", { pid: pg.pid, st: pg.st[pg.ids[0]], code: pg.code || "", win: pg.win ? S(pg.win).name : "" });
}
export function dealerAnswer(a) {
  const c = E.CUR;
  if (!c || c.st !== "waiting") return;
  c.st = "sent"; c.mine = a === "yes" ? "YES, on the shelf" : "NO"; emit();
  roomEmit("answer", { pid: c.pid, a });
}

/* ---------- Ping-to-Confirm ---------- */
let tick = null;
function stopPing() { if (E.ST.ping) E.ST.ping.auto.forEach(clearTimeout); clearInterval(tick); }
export function startPing() {
  const ST = E.ST;
  const c = ST.res.filter((o) => o.s.kind !== "repair" && !(ST.ping && ST.ping.done && ST.ping.done.includes(o.s.id))).slice(0, 3);
  if (!c.length) { noLuck(); return; }
  const prevDone = ST.ping ? ST.ping.done : [];
  const pg = (ST.ping = { pid: "p" + Date.now().toString(36), ids: c.map((o) => o.s.id), st: {}, t0: Date.now(), win: null, done: prevDone.concat(c.map((o) => o.s.id)), log: {}, auto: [], live: !!(E.ROOM && E.DEALERS) });
  ST.box = null;
  c.forEach((o, i) => {
    pg.st[o.s.id] = "waiting";
    if (i === 0 && pg.live) return;
    const delay = i === 0 ? 30 : Math.round(5 + (1 - o.s.rel) * 45), ans = o.p >= 0.7 ? "yes" : "no";
    pg.auto.push(setTimeout(() => answer(o.s.id, ans), delay * 1000));
  });
  pg.sent = c.length;
  clearInterval(tick); tick = setInterval(onTick, 500);
  sendPing(); emit();
}
function onTick() {
  const pg = E.ST.ping;
  if (!pg) { clearInterval(tick); return; }
  const left = Math.max(0, 180 - Math.round((Date.now() - pg.t0) / 1000));
  if (!pg.win && left === 0) {
    pg.auto.forEach(clearTimeout);
    pg.ids.forEach((x) => { if (pg.st[x] === "waiting") pg.st[x] = "no"; });
    sendState(); save("pings", { sent: pg.sent, yes: 0 }); retry(); return;
  }
  emit();
}
export const pingLeft = (pg) => Math.max(0, 180 - Math.round((Date.now() - pg.t0) / 1000));
export function answer(id, a) {
  const ST = E.ST, pg = ST.ping;
  if (!pg || pg.win || pg.st[id] !== "waiting") return;
  pg.st[id] = a; pg.log[id] = Math.round((Date.now() - pg.t0) / 1000);
  if (a === "yes") {
    pg.win = id; pg.auto.forEach(clearTimeout);
    pg.ids.forEach((x) => { if (pg.st[x] === "waiting") pg.st[x] = "released"; });
    const o = ST.res.find((r) => r.s.id === id);
    pg.code = "LR-" + String(4100 + E.live.orders.length * 37 + Math.round(o.s.km * 10));
    clearInterval(tick); save("pings", { sent: pg.sent, yes: 1 });
  } else {
    const o = ST.res.find((r) => r.s.id === id);
    if (o) { o.l.qty = 0; GONE.add(o.l.sid + "|" + o.l.raw); }
    if (pg.ids.every((x) => pg.st[x] !== "waiting")) { save("pings", { sent: pg.sent, yes: 0 }); setTimeout(retry, 900); }
  }
  sendState(); emit();
}
function retry() {
  const ST = E.ST, keep = ST.ping;
  if (ST.radius < 15) { E.radius = 15; search(ST.q, ST.dec); ST.ping = keep; }
  const left = ST.res.filter((o) => o.s.kind !== "repair" && !keep.done.includes(o.s.id));
  if (left.length) startPing(); else noLuck();
}
function noLuck() {
  const ST = E.ST;
  clearInterval(tick); save("misses", { q: ST.q.slice(0, 120), km: ST.radius });
  ST.fix = E.SELLERS.filter((s) => s.kind === "repair" && s.km <= ST.radius);
  ST.box = { type: "noluck" }; emit();
}
export function setMode(m) { E.mode = m; emit(); }
export const handoverOf = () => {
  const o = E.ST.res.find((r) => r.s.id === E.ST.ping.win);
  return { o, fee: Math.round(40 + o.s.km * 12), pool: o.s.mode === "Pool" || o.l.mode === "Pool" };
};
export function closeOrder() {
  const ST = E.ST, pg = ST.ping, o = ST.res.find((r) => r.s.id === pg.win), eta = E.mode === "pick" ? o.pick : o.cour;
  const tth = Math.max(1, Math.round(pg.log[pg.win] / 60 + eta));
  const part = ST.dec ? ST.dec.label : ST.q;
  o.l.qty = Math.max(0, o.l.qty - 1);
  ST.box = { type: "done", tth, seller: o.s.name };
  ST.ping = null; save("orders", { part: part.slice(0, 80), seller: o.s.name, tth }); emit();
}

/* ---------- Cluster ---------- */
export function cluster() {
  const { live } = E;
  const ord = [...SAMPLEORD, ...[...live.orders].sort((a, b) => (a.at || 0) - (b.at || 0))];
  const ts = ord.map((o) => +o.tth || 0).sort((a, b) => a - b), med = ts.length ? ts[Math.floor((ts.length - 1) / 2)] : 0;
  const base = +E.base || 24, saved = ord.reduce((a, o) => a + Math.max(0, base * 60 - (+o.tth || 0)), 0) / 60;
  const sent = 9 + live.pings.reduce((a, p) => a + (+p.sent || 0), 0), yes = 6 + live.pings.reduce((a, p) => a + (+p.yes || 0), 0);
  const misses = [
    ...[...live.misses].sort((a, b) => (b.at || 0) - (a.at || 0)).map((m) => ({ q: m.q, km: m.km, when: new Date(+m.at || Date.now()).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })),
    ...SAMPLEMISS,
  ].slice(0, 30);
  return {
    ord, med, saved, sent, yes, misses, mx: Math.max(60, ...ts),
    counts: { dealer: E.SELLERS.filter((s) => s.kind === "dealer").length, factory: E.SELLERS.filter((s) => s.kind === "factory").length, repair: E.SELLERS.filter((s) => s.kind === "repair").length, listings: E.LIST.length },
    rel: E.SELLERS.filter((s) => s.kind !== "repair").sort((a, b) => b.rel - a.rel),
  };
}
export function setBase(v) { E.base = v; emit(); }
export async function wipe() {
  E.wipeMsg = "Clearing…"; emit();
  try {
    for (const c of ["orders", "misses", "sellers", "pings"]) { const s = await E.DB.collection(c).get(); for (const d of s.docs) await E.DB.collection(c).doc(d.id).delete(); }
    GONE.clear();
    E.wipeMsg = "Cleared. The dashboard shows only the sample history now.";
  } catch (e) { E.wipeMsg = "Could not clear everything. Reload the page and try again."; }
  emit();
}

/* ---------- Stock import ---------- */
function guess(rows) {
  const h = rows[0].map((x) => String(x ?? "")), body = rows.slice(1).filter((r) => r.some((c) => String(c ?? "").trim()));
  let part = 0, bestHits = -1;
  h.forEach((_, c) => {
    const hits = body.filter((r) => decode(r[c])).length + body.filter((r) => /[a-z]{3}/i.test(String(r[c] ?? ""))).length * 0.1;
    if (hits > bestHits) { bestHits = hits; part = c; }
  });
  let qty = h.findIndex((x) => /qty|quantity|stock|bal|nos/i.test(x));
  if (qty < 0) qty = h.findIndex((x, c) => c !== part && !/sr|s\.?no|serial/i.test(x) && body.every((r) => r[c] === "" || r[c] == null || !isNaN(+r[c])));
  const make = h.findIndex((x) => /make|brand|mfg|company/i.test(x));
  return { h, body, part, qty, make, ai: {} };
}
export function runImport(rows) { E.IMP = guess(rows); E.impErr = ""; E.impAiMsg = ""; E.pubMsg = ""; emit(); }
export const loadSampleSheet = () => runImport(SAMPLESHEET.map((r) => r.slice()));
export function impRows() {
  const g = E.IMP;
  return g.body.map((r) => {
    const full = [r[g.part], g.make >= 0 ? r[g.make] : ""].filter(Boolean).join(" "), a = g.ai[full];
    let dec = decode(full);
    if (!dec && a && a.canonical) { const d = decode(a.canonical); if (d) dec = { ...d, method: "AI normaliser", ai: true, conf: a.conf }; }
    return { raw: String(r[g.part] ?? ""), full, qty: g.qty >= 0 ? +r[g.qty] || 0 : 1, dec, canonical: dec && dec.ai ? a.canonical : "" };
  });
}
export function setImpCol(which, v) { E.IMP[which] = +v; emit(); }
export function setField(k, v) { E[k] = v; emit(); }
export async function impAI() {
  const rows = impRows();
  const todo = rows.filter((r) => !r.dec && !(r.full in E.IMP.ai)).map((r) => r.full).slice(0, 40);
  E.impAiBusy = true; E.impAiMsg = ""; emit();
  try { const out = await aiBatch(todo); todo.forEach((t, i) => { E.IMP.ai[t] = out[i] || { canonical: "", conf: 0 }; }); }
  catch (e) { E.impAiMsg = aiErr(e); }
  E.impAiBusy = false; emit();
}
export async function publish() {
  const id = E.who, md = E.lmode;
  const items = impRows().filter((r) => r.dec && r.qty > 0).map((r) => [r.full.slice(0, 120), r.qty, md, r.canonical || ""]);
  E.pubBusy = true; emit();
  if (id === "new") {
    const name = E.nsn.trim() || "New shop";
    await save("sellers", { name: name.slice(0, 60), km: Math.min(15, Math.max(0.2, +E.nsk || 2)), deg: Math.round(Math.random() * 360), items });
    E.pubMsg = `Published ${items.length} listings for ${name}. They show up in Breakdown search now.`;
  } else {
    const s = S(id);
    await save("sellers", { base: id, name: s.name, items });
    E.pubMsg = `Published ${items.length} listings for ${s.name}. They show up in Breakdown search now.`;
  }
  E.pubBusy = false;
  if (E.ST.q && !E.ST.ping) search(E.ST.q, E.ST.dec); else emit();
}
function parseCSV(t) {
  return t.split(/\r?\n/).filter(Boolean).map((l) => {
    const o = []; let c = "", q = false;
    for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { o.push(c); c = ""; } else c += ch; }
    o.push(c); return o.map((x) => x.trim());
  });
}
export async function sheetFile(f) {
  try {
    if (/\.csv$/i.test(f.name)) { runImport(parseCSV(await f.text())); return; }
    if (!/\.xlsx$/i.test(f.name)) { E.impErr = "That file type isn't supported. Save the sheet as .xlsx or .csv and try again."; emit(); return; }
    const { readSheet } = await import("read-excel-file/universal-single-thread");
    const rows = (await readSheet(f)).map((r) => r.map((c) => (c == null ? "" : c instanceof Date ? c.toLocaleDateString() : c)));
    const hi = rows.findIndex((r) => r.filter((c) => String(c).trim()).length >= 2);
    if (hi < 0) { E.impErr = "That sheet looks empty. Check it has a header row and at least one part."; emit(); return; }
    runImport(rows.slice(hi));
  } catch (err) { E.impErr = `Couldn't read that file: ${err.message}. Try saving it again as .xlsx or .csv.`; emit(); }
}

/* ---------- Accuracy test ---------- */
export function loadSet(txt, src) {
  E.TSET = txt.split(/\r?\n/).map((l) => { const i = l.lastIndexOf(","); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : null; }).filter((x) => x && x[0] && x[1]).slice(0, 300);
  E.TAI = {}; E.TSRC = src; E.accMsg = ""; emit();
}
export function resetSet() { E.tsetText = TSAMPLE; loadSet(TSAMPLE, "sample"); }
export function accRows() {
  const ran = Object.keys(E.TAI).length > 0;
  const rows = E.TSET.map(([raw, exp]) => {
    const r = canon(decode(raw)), a = E.TAI[raw], ai = r ? r : a ? canon(a.canonical ? decode(a.canonical) : null) : "";
    return { raw, exp, r, ok1: norm(r) === norm(exp), ai, ok2: norm(ai) === norm(exp), asked: !r && !!a };
  });
  const n = rows.length;
  return { rows, n, k1: rows.filter((x) => x.ok1).length, k2: rows.filter((x) => x.ok2).length, ran, todo: rows.some((x) => !x.r && !(x.raw in E.TAI)) };
}
export async function accAI() {
  const todo = E.TSET.map((x) => x[0]).filter((raw) => !canon(decode(raw)) && !(raw in E.TAI));
  if (!todo.length) return;
  E.accBusy = true; E.accMsg = `AI is reading ${todo.length} lines…`; emit();
  try {
    for (let i = 0; i < todo.length; i += 40) { const part = todo.slice(i, i + 40), out = await aiBatch(part); part.forEach((t, j) => { E.TAI[t] = out[j] || { canonical: "", conf: 0 }; }); }
    E.accMsg = "Done. Lines the AI got wrong are the ones to add rules for next.";
  } catch (e) { E.accMsg = aiErr(e); }
  E.accBusy = false; emit();
}
export function accSummary() {
  const a = accRows();
  return `Part DNA accuracy on ${a.n} ${E.TSRC === "sample" ? "sample" : "real"} messy strings: rules only ${Math.round((a.k1 / Math.max(1, a.n)) * 100)}% (${a.k1}/${a.n})` + (a.ran ? `, rules + AI fallback ${Math.round((a.k2 / Math.max(1, a.n)) * 100)}% (${a.k2}/${a.n})` : "") + ".";
}

/* ---------- Views ---------- */
export function show(v) {
  if (!VIEWS.includes(v)) v = "breakdown";
  E.view = v;
  if (location.hash.slice(1) !== v) history.replaceState(null, "", "#" + v);
  if (E.ROOM) { E.ROOM.presence({ role: v === "dealer" ? "dealer" : "engineer" }); if (v === "dealer") roomEmit("hello", {}); }
  emit();
}

/* ---------- Voice ---------- */
export function toggleMic() {
  const d = E.mic;
  if (!d) return;
  if (E.micOn) { d.stop(); return; }
  micBase = "";
  try { d.start(); } catch (e) { E.mic = null; emit(); }
}
let micBase = "";

/* ---------- Start ---------- */
let started = false;
export function start() {
  if (started) return;
  started = true;
  const caps = connect();
  rebuild();
  E.tsetText = TSAMPLE; loadSet(TSAMPLE, "sample");
  E.input = "6205-2RS"; search("6205-2RS");
  const h0 = location.hash.slice(1);
  if (VIEWS.includes(h0)) E.view = h0;
  addEventListener("hashchange", () => { const h = location.hash.slice(1); if (VIEWS.includes(h) && h !== E.view) show(h); });

  caps.ai.then((ai) => {
    E.AI = ai; E.AIimg = !!ai?.images;
    E.caps.aiOn = !!ai; E.caps.ai = ai ? (E.AIimg ? "AI reading: photos and text" : "AI reading: text only") : "AI reading: off";
    if (!ai) E.AIoff = "AI is not set up on this site, so only the rules score shows.";
    emit();
  });

  const d = caps.dictation;
  if (d) {
    E.mic = d;
    d.onPartial(({ text }) => { E.input = (micBase + " " + text).trim(); emit(); });
    d.onFinal(({ text }) => { micBase = (micBase + " " + text).trim(); E.input = micBase; emit(); });
    d.onState(({ state }) => {
      E.micOn = state === "listening";
      if (!E.micOn && micBase) { const q = micBase; micBase = ""; E.ST.photo = ""; clearImg(); E.ST.note = "From a voice note."; E.input = q; search(q); }
      emit();
    });
  }

  const r = caps.room;
  E.ROOM = r; E.ROOMOK = r ? true : null;
  if (!r) { E.caps.room = "Live phone: off"; }
  else {
    E.caps.roomOn = true; E.caps.room = "Live phone: ready";
    r.onPeers((c) => {
      E.DEALERS = c.peers.filter((p) => !p.sameTab && p.presence && p.presence.role === "dealer").length;
      E.caps.room = E.DEALERS ? `Live phone: ${E.DEALERS} connected` : "Live phone: ready"; emit();
    });
    r.presence({ role: E.view === "dealer" ? "dealer" : "engineer" });
    r.on("ping", (m) => {
      if (E.view !== "dealer") return;
      const d = m.data || {};
      if (typeof d.pid !== "string") return;
      E.CUR = { pid: d.pid.slice(0, 40), seller: String(d.seller || "").slice(0, 60), km: +d.km || 0, part: String(d.part || "").slice(0, 80), raw: String(d.raw || "").slice(0, 120), at: +d.at || Date.now(), st: "waiting" };
      try { navigator.vibrate?.([300, 120, 300]); } catch (e) { /* not on every device */ }
      emit();
    });
    r.on("state", (m) => {
      const c = E.CUR, d = m.data || {};
      if (!c || d.pid !== c.pid || !["yes", "no", "released", "waiting"].includes(d.st)) return;
      c.st = d.st; c.code = String(d.code || "").slice(0, 20); c.win = String(d.win || "").slice(0, 60); emit();
    });
    r.on("answer", (m) => {
      const d = m.data || {}, pg = E.ST.ping;
      if (!pg || d.pid !== pg.pid || !["yes", "no"].includes(d.a)) return;
      answer(pg.ids[0], d.a);
    });
    r.on("hello", () => { const pg = E.ST.ping; if (pg && pg.live && !pg.win) sendPing(); });
    if (E.view === "dealer") roomEmit("hello", {});
  }

  const db = caps.db;
  E.DB = db; E.caps.dbOn = true; E.caps.db = "Saved data: this browser";
  ["orders", "misses", "sellers", "pings"].forEach((c) => db.collection(c).onSnapshot((s) => {
    E.live[c] = s.docs.map((x) => ({ ...x.data(), id: x.id }));
    rebuild();
    if (c === "sellers" && E.ST.q && !E.ST.ping && !E.ST.busy) search(E.ST.q, E.ST.dec);
  }));
  emit();
}
