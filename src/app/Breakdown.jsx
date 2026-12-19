import { useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PH } from "./data.js";
import {
  E, kindT, freshT, submitSearch, setRadius, setInput, samplePhoto, photoFile, toggleMic,
  canPing, startPing, answer, setMode, handoverOf, closeOrder, pingLeft, show,
} from "./engine.js";

const ease = [0.16, 1, 0.3, 1];
const R = (k) => Math.sqrt(Math.min(k, 15) / 15) * 185;
const xy = (s) => { const r = R(s.km), a = (s.deg * Math.PI) / 180; return [210 + r * Math.sin(a), 210 - r * Math.cos(a)]; };
const relTag = (rel) => (rel === "exact" ? "t-exact" : "t-verify");
const ST_TXT = { waiting: "pinged, waiting", yes: "confirmed YES", no: "said NO", released: "released" };
const stColor = (st) => (st === "yes" ? "var(--blue)" : st === "no" ? "var(--red)" : "var(--mute)");

export default function Breakdown() {
  const photoInput = useRef(null), qInput = useRef(null);
  const ST = E.ST;
  return (
    <section className="view band" id="v-breakdown" aria-labelledby="breakdown-title">
      <div className="wrap">
        <header className="breakdown-heading">
          <div>
            <h2 id="breakdown-title">Find a spare part</h2>
            <p>Check nearby stock and request a pickup hold.</p>
          </div>
          <span className="cluster-label">Hingna MIDC <span aria-hidden="true">&middot;</span> Sample inventory</span>
        </header>
        <div className="breakdown-grid">
          <div className="search-work">
            <form className="ask" onSubmit={(e) => { e.preventDefault(); submitSearch(); }}>
              <div className="search-field">
                <label htmlFor="part-query">Part number or description</label>
                <input id="part-query" ref={qInput} placeholder="e.g. SKF 6205-2RSH" autoComplete="off"
                  value={E.input} onChange={(e) => setInput(e.target.value)} />
              </div>
              <div className="search-field search-radius">
                <label htmlFor="search-radius">Radius</label>
                <select id="search-radius" value={String(E.radius)} onChange={(e) => setRadius(e.target.value)}>
                  <option value="5">5 km</option><option value="10">10 km</option><option value="15">15 km</option>
                </select>
              </div>
              <button className="alt" type="submit">Search</button>
            </form>
            <details className="search-methods">
              <summary>Search by photo{E.mic ? " or voice" : ""}</summary>
              <div className="upl">
                {E.mic && <button type="button" className="mic" aria-pressed={E.micOn} onClick={toggleMic}>{E.micOn ? "Stop listening" : "Speak part number"}</button>}
                <label>Upload part photo<input ref={photoInput} type="file" accept="image/*" onChange={async (e) => {
                  const f = e.target.files[0]; e.target.value = "";
                  if (f && !(await photoFile(f))) qInput.current?.focus();
                }} /></label>
                <span className="small">{E.AIimg ? "AI reads the markings on your photo." : "Live photo reading needs AI. You can still try the samples below."}</span>
              </div>
              <div className="photos" aria-label="Sample part images">
                {PH.map((p) => (
                  <button type="button" key={p.t} aria-label={`Use photo: ${p.n}`} onClick={() => samplePhoto(p)}>
                    <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: p.svg }} /><span>{p.n}</span>
                  </button>
                ))}
              </div>
            </details>
            <Decoded />
            <LiveBox />
            <PingBox />
          </div>
          <div className="result-work">
            <div className="results-heading">
              <h3>Nearby stock</h3>
              <p className="small" role="status">
                {ST.busy ? "Reading the part description…" : `${ST.res.length} ${ST.res.length === 1 ? "seller" : "sellers"} within ${ST.radius} km`}
              </p>
            </div>
            <Results />
            {ST.fix.length > 0 && (
              <div className="fix">
                <h3>Repair options</h3>
                {ST.fix.map((s) => <p key={s.id}><b>{s.name}</b> ? {s.km} km ? {s.fix}</p>)}
              </div>
            )}
            <details className="stock-map">
              <summary>View stock map</summary>
              <Radar />
              <div className="legend">
                <span className="key-exact">Exact match</span><span className="key-verify">Verify first</span><span>Repair shop</span>
              </div>
              <p className="small">The plant is at the centre. Rings show distance to sample sellers.</p>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}

function Decoded() {
  const ST = E.ST, d = ST.dec;
  const img = ST.img ? <img src={ST.img} alt="Your photo" /> : null;
  let body;
  if (ST.busy) body = <p style={{ margin: 0 }} className="busy"><span className="spinner" aria-hidden="true" /><b>{ST.busy}</b></p>;
  else if (!ST.q) body = <p className="small" style={{ margin: 0 }}>{ST.note || "Nothing searched yet."}</p>;
  else {
    const ph = ST.photo ? <p className="small" style={{ margin: "0 0 6px" }}>Read from photo: “{ST.photo}”.</p> : null;
    const nt = ST.note ? <p className="small" style={{ margin: "0 0 6px" }}>{ST.note}</p> : null;
    if (!d) body = <>{ph}{nt}<span className="tag t-verify">Not decoded</span><h3>“{ST.q}”</h3><p className="small" style={{ margin: 0 }}>No rule matched{E.AI ? " and the AI normaliser found no stocked part family" : ""}. Results below are text matches only and are marked verify.</p></>;
    else {
      const holders = ST.res.filter(canPing).length;
      body = <>
        {ph}{nt}
        <div className="row"><span className={`tag ${d.ai ? "t-ai" : "t-exact"}`}>Part DNA · {d.method}</span><span className="small">confidence {Math.round(d.conf * 100)}%{d.ai && d.conf < 0.8 ? " · below 80%, every match is marked verify" : ""}</span></div>
        <h3>{d.label}</h3>
        <p style={{ margin: 0 }}>{d.spec}{d.brand ? ` · requested brand: ${d.brand}` : ""}</p>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="go" disabled={!holders || Boolean(ST.ping)} onClick={() => startPing()}>Request shelf confirmation</button>
          <span className="small">{holders ? "Ask about a matching listing and issue a demo pickup pass." : "Listings marked verify need an engineer to check the full part number."}</span>
        </div>
      </>;
    }
  }
  return (
    <motion.div className="dec" aria-live="polite" key={ST.q + "|" + (d?.key || "") + "|" + !!ST.busy} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }}>
      {img}{body}
    </motion.div>
  );
}

function LiveBox() {
  if (!E.ROOM) return <div className="live"><b>Dealer replies are simulated here.</b> <span className="small">You can play the dealer from this screen.</span></div>;
  return E.DEALERS
    ? <div className="live on"><b>Live dealer phone connected.</b> <span className="small">Your teammate confirms one listing at a time from the dealer tab.</span></div>
    : <div className="live"><b>No live dealer phone yet.</b> <span className="small">Open this page in a second window of this browser and pick Dealer phone, so a teammate can tap YES. Until then replies are simulated.</span></div>;
}

function Radar() {
  const ST = E.ST, rank = {}, pg = ST.ping, fx = new Set(ST.fix.map((s) => s.id));
  ST.res.forEach((o, i) => { rank[o.s.id] = [i + 1, o.rel]; });
  return (
    <div className="radar-wrap">
      <svg className="radar" viewBox="0 0 420 420" role="img" aria-label="Distance map of nearby part holders">
        <motion.circle cx="210" cy="210" fill="var(--blueT)" initial={false} animate={{ r: R(ST.radius) }} transition={{ duration: 0.6, ease }} />
        {[2, 5, 10, 15].map((k) => (
          <g key={k}>
            <circle cx="210" cy="210" r={R(k)} fill="none" stroke="var(--line)" strokeDasharray={k === ST.radius ? "0" : "3 4"} />
            <text x="213" y={210 - R(k) + 13} fontSize="11" fill="var(--mute)">{k} km</text>
          </g>
        ))}
        {E.SELLERS.map((s) => {
          const [x, y] = xy(s), rk = rank[s.id];
          if (s.kind === "repair") return <path key={s.id} d={`M${x} ${y - 7}l7 7l-7 7l-7-7z`} fill={fx.has(s.id) ? "var(--ink)" : "none"} stroke="var(--mute)" />;
          if (!rk) return <circle key={s.id} cx={x} cy={y} r="3" fill="var(--mute)" opacity=".6" />;
          const col = rk[1] === "verify" ? "var(--red)" : "var(--blue)", win = pg && pg.win === s.id;
          return (
            <g key={s.id + ":" + rk[0]}>
              {pg && pg.ids.includes(s.id) && pg.st[s.id] === "waiting" && <circle cx={x} cy={y} r="9" fill="none" stroke="var(--red)" strokeWidth="2" className="pinging" />}
              <motion.circle cx={x} cy={y} fill={rk[1] === "exact" ? col : "var(--bg)"} stroke={col} strokeWidth={win ? 4 : 2.5}
                initial={{ r: 0 }} animate={{ r: win ? 11 : 8 }} transition={{ duration: 0.5, ease, delay: rk[0] * 0.06 }} />
              <motion.text x={x + 12} y={y + 5} fontSize="14" fontWeight="700" fill="var(--ink)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + rk[0] * 0.06 }}>{rk[0]}</motion.text>
            </g>
          );
        })}
        <rect x="201" y="201" width="18" height="18" fill="var(--red)" rx="3" />
        <text x="210" y="196" fontSize="12" textAnchor="middle" fill="var(--ink)" fontWeight="600">Your plant</text>
      </svg>
    </div>
  );
}

function Results() {
  const ST = E.ST, pg = ST.ping;
  if (!ST.res.length) return ST.busy ? null : <ul className="res"><li style={{ display: "block" }}>Try a wider radius or check the full part number.</li></ul>;
  return (
    <ul className="res">
      <AnimatePresence>
        {ST.res.map((o, i) => {
          const st = pg && pg.st[o.s.id];
          return (
            <motion.li key={o.s.id} layout className={pg && pg.win === o.s.id ? "win" : ""}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.45, ease, delay: Math.min(i, 6) * 0.04 }}>
              <span className="n" aria-hidden="true">{i + 1}</span>
              <div className="top">
                <b>{o.s.name}</b>
                <span className="eta">{o.pick} min <span>pickup estimate</span></span>
              </div>
              <div className="row small">
                <span className={`tag ${relTag(o.rel)}`}>{o.rel === "exact" ? "Exact match" : "Verify first"}</span>
                {kindT(o.s)}{o.l.mode === "Pool" && o.s.kind !== "factory" ? " · lends via Pool" : ""} · {o.s.km} km · {freshT(o.l.age)}
                {st && <> · <b style={{ fontSize: 14, color: stColor(st) }}>{ST_TXT[st]}</b></>}
              </div>
              <div className="listing-spec">
                <span className="listing-code">{o.l.raw}</span><span className="listing-qty">{o.l.qty} in sheet</span>
              </div>
              <div className="small listing-why">{o.why}</div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

function PingBox() {
  const ST = E.ST;
  if (ST.box?.type === "noluck") return <div className="dec" style={{ marginTop: 16 }}><b>No one confirmed.</b> Logged to the miss map; repair options are shown beside the results.</div>;
  if (ST.box?.type === "expired" || ST.box?.type === "unavailable") return <div className="dec" role="status">{ST.box.type === "expired" ? "Demo pickup pass expired." : "This stock count changed."} Request a fresh confirmation.</div>;
  if (ST.box?.type === "done") return (
    <div className="pass">
      <h3 style={{ fontSize: 24 }}>Pickup logged</h3>
      <p style={{ margin: "6px 0 0" }}>Recorded {ST.box.tth} min from first request to pickup in this demo. {ST.box.seller}?s listed stock dropped by one.</p>
      {ST.box.saved === false && <p className="small" role="status">Browser storage is unavailable. This pickup only lasts for the current tab session.</p>}
      <button style={{ marginTop: 10 }} onClick={() => show("cluster")}>Open the dashboard</button>
    </div>
  );
  const pg = ST.ping;
  if (!pg) return null;
  const o0 = ST.res.find((o) => o.s.id === pg.ids[0]), first = o0.s, left = pingLeft(pg), part = ST.q, s1 = pg.st[first.id];
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
      <div className="row" style={{ marginTop: 18, justifyContent: "space-between", alignItems: "flex-end" }}>
        <div><div className="small">{pg.win ? "Confirmed in" : "Waiting for a YES"}</div><div className="clock" aria-live="off">{pg.win ? pg.log[pg.win] + " s" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</div></div>
        <ul className="st" style={{ flex: "1 1 220px" }}>
          {pg.ids.map((x) => (
            <li key={x}><span>{ST.res.find((o) => o.s.id === x)?.s.name}</span><span style={{ color: stColor(pg.st[x]) }}>{{ waiting: "waiting…", yes: `YES in ${pg.log[x]} s`, no: `NO in ${pg.log[x]} s`, released: "released" }[pg.st[x]]}</span></li>
          ))}
        </ul>
      </div>
      <div className="phone">
        <div className="bar"><span>{first.name}'s phone{pg.live ? " · live on a teammate’s window" : ""}</span><span>{pg.live ? "Teammate demo" : "Simulation"}</span></div>
        <div className="chat">
          <div className="msg"><b>LineRescue</b><br />Urgent: {part} needed {first.km} km away (Hingna MIDC). Your sheet: “{o0 ? o0.l.raw : ""}”. Tap YES if it's on your shelf now.</div>
          {s1 === "yes" && <><div className="msg me">YES, on the shelf</div><div className="msg">Demo pickup pass issued for 20 minutes.</div></>}
          {s1 === "no" && <div className="msg me">NO</div>}
          {s1 === "released" && <div className="msg">Thanks, found elsewhere. No action needed.</div>}
          {s1 === "waiting" && !pg.live && <div className="btns"><button className="alt" onClick={() => answer(pg.ids[0], "yes")}>YES</button><button onClick={() => answer(pg.ids[0], "no")}>NO</button></div>}
        </div>
        <p className="small" style={{ margin: "8px 4px 0" }}>{pg.live ? "Waiting for your teammate to answer in the dealer tab." : "Play the dealer: tap YES or NO. Unanswered, this phone replies on its own after 30 s."}</p>
      </div>
      {pg.win && <Handover />}
    </motion.div>
  );
}

function Handover() {
  const { o, fee, pool } = handoverOf(), code = E.ST.ping.code;
  return (
    <div className="pass">
      <div className="small">{E.ST.ping.source === "teammate" ? "Demo hold ? confirmed by teammate" : "Simulated hold"}</div>
      <h3 style={{ fontSize: 22 }}>{o.s.name}</h3>
      <div className="choice">
        <button aria-pressed={E.mode === "pick"} onClick={() => setMode("pick")}><b>Self-pickup</b><span className="small">{o.pick} min · send your own rider</span></button>
        <button aria-pressed={E.mode === "cour"} onClick={() => setMode("cour")}><b>Courier dispatch</b><span className="small">{o.cour} min · about ₹{fee} (mock quote)</span></button>
      </div>
      <div className="row" style={{ marginTop: 14, justifyContent: "space-between" }}>
        <div><div className="small">Demo pickup pass ? {Math.ceil(Math.max(0, E.ST.ping.expires - Date.now()) / 60000)} min left</div><div className="code">{code}</div></div>
        <button className="go" onClick={closeOrder}>Part in hand</button>
      </div>
      {pool
        ? <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--line)" }}><b>Cluster Spares Pool borrow</b>
            <ul className="small" style={{ margin: "4px 0 0", paddingLeft: "1.2em" }}>
              <li>Refundable hold: about ₹{Math.round(900 + o.s.km * 40)} plus a ₹60 lending fee (mock amounts)</li>
              <li>Replacement ordered for {o.s.name} from Vidarbha Power Transmission, due tomorrow (mock)</li>
              <li>The hold is released when the replacement reaches the lender</li>
            </ul></div>
        : <p className="small" style={{ margin: "8px 0 0" }}>In a real pickup, the engineer would show the pass at the counter.</p>}
    </div>
  );
}

