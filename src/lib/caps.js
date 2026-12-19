/* What the app can use on a plain website:
   ai        -> /api/ai (Claude, prompts kept on the server)
   db        -> localStorage, shared across tabs of this browser
   room      -> BroadcastChannel, links two windows of this browser (engineer + dealer phone)
   dictation -> the browser's speech recognition (Chrome, Edge, Safari) */

const noop = () => {};

/* ---- AI ---- */
export const imagePart = (blob) =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok({
      media_type: ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(blob.type) ? blob.type : "image/jpeg",
      data: String(r.result).split(",")[1] || "",
    });
    r.onerror = no;
    r.readAsDataURL(blob);
  });

function connectAI() {
  return fetch("/api/ai", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => j && j.ai ? {
      async ask(body) {
        let r;
        try {
          r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        } catch (e) { const x = new Error("offline"); x.code = "network"; throw x; }
        const res = await r.json().catch(() => ({}));
        if (!r.ok) { const x = new Error(res.error || "AI error"); x.code = res.code || "upstream"; throw x; }
        return res.result;
      },
      images: !!j.images,
    } : null)
    .catch(() => null);
}

/* ---- saved data ---- */
function makeDB() {
  const KEY = (c) => "lr:" + c, subs = {};
  const read = (c) => {
    const saved = JSON.parse(localStorage.getItem(KEY(c)) || "[]");
    if (!Array.isArray(saved)) throw new Error("Saved demo data is unreadable.");
    return saved;
  };
  const snap = (c) => {
    let rows;
    try { rows = read(c); } catch { rows = []; }
    return { docs: rows.map((o) => ({ id: o.id, data: () => { const { id, ...rest } = o; return rest; } })) };
  };
  const fire = (c) => (subs[c] || []).forEach((f) => { try { f(snap(c)); } catch (e) { console.error(e); } });
  const write = (c, a) => {
    try { localStorage.setItem(KEY(c), JSON.stringify(a)); } catch (e) { const x = new Error("full"); x.code = "quota_exceeded"; throw x; }
    fire(c);
  };
  addEventListener("storage", (e) => { if (e.key && e.key.startsWith("lr:")) fire(e.key.slice(3)); });
  return {
    collection: (c) => ({
      async add(o) { const a = read(c), id = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); a.push({ ...o, id }); write(c, a); return { id }; },
      async get() { return snap(c); },
      onSnapshot(cb) { (subs[c] = subs[c] || []).push(cb); setTimeout(() => cb(snap(c)), 0); return () => { subs[c] = subs[c].filter((f) => f !== cb); }; },
      doc: (id) => ({ async delete() { write(c, read(c).filter((o) => o.id !== id)); } }),
    }),
  };
}

/* ---- live link between windows ---- */
function makeRoom() {
  if (!("BroadcastChannel" in window)) return null;
  const ch = new BroadcastChannel("linerescue"), me = Math.random().toString(36).slice(2), peers = {}, on = {}, peerCbs = [];
  let mine = {};
  const tell = () => {
    const list = Object.values(peers).filter((p) => Date.now() - p.t < 6000).map((p) => ({ presence: p.presence, sameTab: false }));
    peerCbs.forEach((f) => { try { f({ peers: list }); } catch (e) { console.error(e); } });
  };
  const beat = () => ch.postMessage({ k: "beat", from: me, presence: mine });
  ch.onmessage = (e) => {
    const m = e.data || {};
    if (m.from === me) return;
    if (m.k === "beat" || m.k === "hi") {
      const was = JSON.stringify(peers[m.from]?.presence);
      peers[m.from] = { presence: m.presence || {}, t: Date.now() };
      if (m.k === "hi") beat();
      if (was !== JSON.stringify(m.presence || {})) tell();
    } else if (m.k === "bye") { delete peers[m.from]; tell(); }
    else if (m.k === "msg") (on[m.topic] || []).forEach((f) => { try { f({ data: m.data, sameTab: false }); } catch (e) { console.error(e); } });
  };
  setInterval(() => {
    beat();
    const n = Object.keys(peers).length;
    for (const k in peers) if (Date.now() - peers[k].t > 6000) delete peers[k];
    if (n !== Object.keys(peers).length) tell();
  }, 2000);
  addEventListener("pagehide", () => ch.postMessage({ k: "bye", from: me }));
  ch.postMessage({ k: "hi", from: me, presence: mine });
  return {
    emit(topic, data) { ch.postMessage({ k: "msg", from: me, topic, data }); },
    on(topic, cb) { (on[topic] = on[topic] || []).push(cb); },
    presence(p) { mine = p || {}; beat(); },
    onPeers(cb) { peerCbs.push(cb); setTimeout(tell, 0); },
  };
}

/* ---- voice ---- */
function makeDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const cb = { p: noop, f: noop, s: noop };
  let rec = null;
  return {
    onPartial(f) { cb.p = f; }, onFinal(f) { cb.f = f; }, onState(f) { cb.s = f; },
    start() {
      rec = new SR(); rec.lang = "en-IN"; rec.interimResults = true; rec.continuous = false;
      rec.onstart = () => cb.s({ state: "listening" });
      rec.onresult = (e) => {
        let fin = "", part = "";
        for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else part += t; }
        if (part) cb.p({ text: part });
        if (fin) cb.f({ text: fin });
      };
      rec.onerror = noop;
      rec.onend = () => { cb.s({ state: "idle" }); rec = null; };
      rec.start();
    },
    stop() { if (rec) rec.stop(); },
  };
}

export const connect = () => ({ ai: connectAI(), db: makeDB(), room: makeRoom(), dictation: makeDictation() });
