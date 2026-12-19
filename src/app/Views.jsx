import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Reveal, TextReveal } from "../shared/motion.jsx";
import {
  E, dealerAnswer, setField, setImpCol, impRows, impAI, publish, sheetFile, loadSampleSheet,
  cluster, setBase, wipe, accRows, accAI, accSummary, loadSet, resetSet, kindT,
} from "./engine.js";

const ease = [0.16, 1, 0.3, 1];
const H2 = ({ children, ...p }) => <TextReveal as="h2" mount style={{ fontSize: "clamp(26px,3vw,34px)" }} {...p}>{children}</TextReveal>;
const H3 = ({ children, style }) => <TextReveal as="h3" amount={1} style={{ fontSize: 20, ...style }}>{children}</TextReveal>;

/* ---------- Dealer phone ---------- */
export function Dealer() {
  const c = E.CUR;
  const t = c ? new Date(+c.at || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  const stat = !E.ROOM ? "The live link isn't available in this browser. Open the page in Chrome, Edge or Safari." : "Connected. Waiting for an urgent ping from the engineer’s window.";
  return (
    <section className="view band" id="v-dealer">
      <div className="wrap dl">
        <div>
          <H2>The dealer's phone</H2>
          <p>Open this view in a second browser window during the demo. When the engineer requests shelf confirmation, your YES or NO goes straight back to their screen.</p>
          <ol className="steps">
            <li>Open this page in a second window of the same browser and pick <b>Dealer phone</b>. Put the two windows side by side.</li>
            <li>On the main screen, search a part and tap <b>Request shelf confirmation</b>.</li>
            <li>This phone rings as the top-ranked seller. Tap YES and the main screen issues a demo pickup pass.</li>
          </ol>
          <p className="small" aria-live="polite">{stat}</p>
        </div>
        <div className={`phone${c && c.st === "waiting" ? " ringing" : ""}`} key={c?.pid || "idle"}>
          <div className="bar"><span>{c ? c.seller || "Dealer" : "Dealer"}</span><span>Teammate demo</span></div>
          <div className="chat" aria-live="polite">
            {!c && <div className="msg">No pings yet. Keep this screen open.</div>}
            {c && <div className="msg"><b>LineRescue</b> · {t}<br />Urgent: {c.part} needed {c.km} km away (Hingna MIDC). Your sheet: “{c.raw}”. Tap YES if it's on your shelf now.</div>}
            {c?.st === "waiting" && <div className="btns"><button className="alt" id="dyes" onClick={() => dealerAnswer("yes")}>YES, on the shelf</button><button onClick={() => dealerAnswer("no")}>NO</button></div>}
            {c?.st === "yes" && <><div className="msg me">YES, on the shelf</div><div className="msg">Demo hold for 20 minutes. Pickup pass <b>{c.code}</b>.</div></>}
            {c?.st === "no" && <><div className="msg me">NO</div><div className="msg">This demo listing has been marked out of stock.</div></>}
            {c?.st === "collected" && <div className="msg">Demo pickup completed.</div>}
            {c?.st === "released" && <div className="msg">This demo request is closed.</div>}
            {c?.st === "sent" && <><div className="msg me">{c.mine}</div><div className="msg small">Sending…</div></>}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Stock import ---------- */
export function Stock() {
  const sellers = E.SELLERS.filter((s) => s.kind !== "repair");
  return (
    <section className="view band" id="v-stock">
      <div className="wrap stk">
        <div>
          <H2>Drop in the sheet you already keep</H2>
          <p className="small">Any Excel or CSV, any column names, any spelling. LineRescue finds the part column and decodes each row; AI cleans up the rows rules can't read.</p>
          <label>Seller
            <select value={E.who} onChange={(e) => setField("who", e.target.value)}>
              <option value="new">New shop</option>
              {sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          {E.who === "new" && <div>
            <label>Shop name <input value={E.nsn} onChange={(e) => setField("nsn", e.target.value)} /></label>
            <label>Road distance from the estate gate (km) <input type="number" min="0.2" max="15" step="0.1" value={E.nsk} onChange={(e) => setField("nsk", e.target.value)} /></label>
          </div>}
          <label>Each listing is <select value={E.lmode} onChange={(e) => setField("lmode", e.target.value)}><option value="Sell">Sell</option><option value="Pool">Lend via Pool</option><option value="Hidden">Hidden</option></select></label>
          <label>Stock sheet (.xlsx or .csv) <input type="file" accept=".xlsx,.csv" style={{ border: 0, padding: "4px 0" }} onChange={(e) => { const f = e.target.files[0]; if (f) sheetFile(f); e.target.value = ""; }} /></label>
          <div className="row" style={{ marginTop: 12 }}><button onClick={loadSampleSheet}>Use a sample messy sheet</button></div>
        </div>
        <div>{E.impErr ? <p className="err" role="alert">{E.impErr}</p> : E.IMP ? <Import /> : <p className="small" style={{ marginTop: 8 }}>Load a sheet to see it turned into clean listings.</p>}</div>
      </div>
    </section>
  );
}

function Import() {
  const g = E.IMP, rows = impRows();
  const opt = g.h.map((x, i) => <option key={i} value={i}>{x || "Column " + (i + 1)}</option>);
  const n1 = rows.filter((r) => r.dec && r.dec.method === "code rules").length, n2 = rows.filter((r) => r.dec && r.dec.method === "size lookup").length;
  const n4 = rows.filter((r) => r.dec && r.dec.ai).length, n3 = rows.length - n1 - n2 - n4;
  const miss = rows.filter((r) => !r.dec && !(r.full in g.ai)).length, pub = g.qty < 0 || g.qty === g.part ? 0 : rows.filter((r) => r.dec && r.qty !== null).length;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
      <div className="row">
        <label style={{ margin: 0 }}>Part column <select value={g.part} onChange={(e) => setImpCol("part", e.target.value)}>{opt}</select></label>
        <label style={{ margin: 0 }}>Quantity column <select value={g.qty} onChange={(e) => setImpCol("qty", e.target.value)}><option value="-1">Choose a quantity column</option>{opt}</select></label>
      </div>
      <div className="sum">
        <div><b>{n1}</b><span className="small">decoded by code rules</span></div>
        <div><b>{n2}</b><span className="small">matched by size</span></div>
        <div><b>{n4}</b><span className="small">read by AI</span></div>
        <div><b style={{ color: "var(--red)" }}>{n3}</b><span className="small">need review</span></div>
      </div>
      {E.AI && miss > 0 && <div className="row" style={{ marginBottom: 12 }}>
        <button onClick={impAI} disabled={E.impAiBusy}>{E.impAiBusy ? "AI is reading the rows…" : E.impAiMsg ? "Try the AI again" : `Ask AI to read the ${miss} rows rules missed`}</button>
        <span className="small">{E.impAiMsg || "AI matches are shown with their confidence; the seller approves before publishing."}</span>
      </div>}
      <Reveal amount={0.05} className="scroll"><table className="stack">
        <thead><tr><th>Sheet says</th><th>Becomes</th><th>How</th><th>Qty</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i}>
            <td data-l="Sheet says">{r.full}</td>
            <td data-l="Becomes">{r.dec ? <><b>{r.dec.label}</b><br /><span className="small">{r.dec.spec}</span></> : <span className="small">Not a part we can decode yet</span>}</td>
            <td data-l="How">{r.dec ? <span className={`tag ${r.dec.ai ? "t-ai" : "t-exact"}`}>{r.dec.method}{r.dec.ai ? " · " + Math.round(r.dec.conf * 100) + "%" : ""}</span> : <span className="tag t-verify">review</span>}</td>
            <td data-l="Qty">{r.qty ?? "Review"}</td>
          </tr>
        ))}</tbody>
      </table></Reveal>
      <div className="row" style={{ marginTop: 14 }}>
        <button className="go" onClick={publish} disabled={E.pubBusy || !pub}>Update stock from {pub} rows</button>
        <span className="small" aria-live="polite">{E.pubMsg || "Choose a quantity column. Blank or invalid quantities stay out of search."}</span>
      </div>
    </motion.div>
  );
}

/* ---------- Cluster dashboard ---------- */
function CountUp({ value, suffix = "" }) {
  const [v, setV] = useState(value), prev = useRef(0);
  useEffect(() => {
    if (typeof value !== "number" || matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(value); prev.current = value; return; }
    const from = prev.current, t0 = performance.now(), dur = 900;
    let raf;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); setV(Math.round(from + (value - from) * e)); if (k < 1) raf = requestAnimationFrame(step); else prev.current = value; };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{v}{suffix}</>;
}

export function Cluster() {
  const c = cluster(), [arm, setArm] = useState(false);
  useEffect(() => { if (!arm) return; const t = setTimeout(() => setArm(false), 5000); return () => clearTimeout(t); }, [arm]);
  return (
    <section className="view band" id="v-cluster">
      <div className="wrap">
        <H2>Hingna MIDC cluster</H2>
        <p className="small">{c.counts.dealer} dealers, {c.counts.factory} factories and {c.counts.repair} demo repair shops · {c.counts.listings} listings</p>
        <Reveal className="kpi">
          <div><b><CountUp value={c.closed} /></b><span className="small">demo pickups</span></div>
          <div><b><CountUp value={c.med} suffix=" min" /></b><span className="small">median demo time to pickup</span></div>
          <div><b><CountUp value={Math.round((c.yes / Math.max(1, c.sent)) * 100)} suffix="%" /></b><span className="small">demo pings answered YES</span></div>
          <div><b><CountUp value={Math.round(c.saved)} suffix=" h" /></b><span className="small">estimated sourcing hours saved</span></div>
        </Reveal>
        <div className="two">
          <div>
            <H3>Demo and sample pickup times (min)</H3>
            <Reveal y={0} amount={0.2} className="bars">{c.ord.map((o, i) => (
              <div key={o.id || "s" + i}><span>{o.part}{o.sample ? <> <span className="small">sample</span></> : null}</span><i style={{ "--i": i, width: `${Math.min(100, ((+o.tth || 0) / c.mx) * 100)}%` }} /><span>{o.tth} min</span></div>
            ))}</Reveal>
            <label className="small" style={{ display: "block", marginTop: 16 }}>Usual wait without LineRescue, in hours (your assumption, used for "hours saved")
              <input type="number" min="1" max="200" value={E.base} onChange={(e) => setBase(e.target.value)} style={{ display: "block", marginTop: 4, width: "8em" }} />
            </label>
          </div>
          <div>
            <H3>Miss map: searched nearby, not found</H3>
            <p className="small" style={{ margin: "2px 0 8px" }}>What local dealers should stock, and who to onboard next.</p>
            <Reveal amount={0.05} className="scroll"><table>
              <thead><tr><th>Searched for</th><th>When</th><th>Radius</th></tr></thead>
              <tbody>{c.misses.map((m, i) => <tr key={i}><td>{m.q}</td><td>{m.when}</td><td>{m.km} km</td></tr>)}</tbody>
            </table></Reveal>
            <H3 style={{ marginTop: 22 }}>Seller reliability</H3>
            <Reveal y={0} amount={0.2} className="bars">{c.rel.map((s, i) => (
              <div key={s.id} title={kindT(s)}><span>{s.name}</span><i className={s.rel < 0.75 ? "r" : ""} style={{ "--i": i, width: `${s.rel * 100}%` }} /><span>{Math.round(s.rel * 100)}%</span></div>
            ))}</Reveal>
          </div>
        </div>
        <p className="small" style={{ marginTop: 24 }}>Sample history appears in the charts. The totals summarize browser demo activity. Pickup time is measured in the demo and savings use the baseline above.</p>
        <div className="row">
          <button onClick={() => { if (!arm) { setArm(true); return; } setArm(false); wipe(); }}>{arm ? "Click again to clear every saved order, miss and listing" : "Clear saved demo data"}</button>
          <span className="small" aria-live="polite">{E.wipeMsg}</span>
        </div>
      </div>
    </section>
  );
}

/* ---------- Accuracy test ---------- */
export function Accuracy() {
  const a = accRows(), [copied, setCopied] = useState("");
  const pct = (k) => (a.n ? Math.round((k / a.n) * 100) : 0);
  const msg = copied || (!E.AI ? E.AIoff || "Checking whether AI is set up…" : E.accMsg);
  return (
    <section className="view band" id="v-accuracy">
      <div className="wrap">
        <H2>How often does Part DNA read a messy line right?</H2>
        <p className="small" style={{ maxWidth: "70ch" }}>Each line is decoded to one canonical part and compared with the answer. Rules run first; the AI fallback only sees the lines rules could not read. The built-in set is a sample written for this prototype. Paste your 200 real dealer strings below for the number that goes in the pitch.</p>
        <div className="acc">
          <div className="r"><span className="small">Rules only</span><b>{pct(a.k1)}%</b><span className="small">{a.k1} of {a.n} lines correct</span><i style={{ width: `${pct(a.k1)}%` }} /></div>
          <div><span className="small">Rules + AI fallback</span><b>{a.ran ? pct(a.k2) + "%" : "–"}</b><span className="small">{a.ran ? `${a.k2} of ${a.n} lines correct` : "Not run yet"}</span><i style={{ width: `${a.ran ? pct(a.k2) : 0}%` }} /></div>
          <div className="r"><span className="small">Test set</span><b>{a.n}</b><span className="small">{E.TSRC === "sample" ? "sample lines written for this prototype" : "your own lines"}</span></div>
        </div>
        <div className="row">
          <button className="alt" disabled={!E.AI || !a.todo || E.accBusy} onClick={accAI}>Run AI fallback on the lines rules missed</button>
          <button onClick={() => { const txt = accSummary(); navigator.clipboard.writeText(txt).then(() => setCopied("Copied: " + txt), () => setCopied(txt)); }}>Copy the result</button>
          <span className="small" aria-live="polite">{msg}</span>
        </div>
        <details style={{ margin: "18px 0" }}>
          <summary>Use your own test set</summary>
          <p className="small">One line per string: the raw text, a comma, the right answer. Answers look like <code>6205-2RS</code>, <code>6204-ZZ</code>, <code>6206</code>, <code>B-52</code>, <code>CTR 32A</code>, <code>SEAL 35x52x7</code>, <code>MOTOR 3HP</code>.</p>
          <textarea aria-label="Test set, one raw string and answer per line" value={E.tsetText} onChange={(e) => setField("tsetText", e.target.value)} />
          <div className="row" style={{ marginTop: 8 }}>
            <button onClick={() => { setCopied(""); loadSet(E.tsetText, "own"); }}>Score this set</button>
            <button onClick={() => { setCopied(""); resetSet(); }}>Back to the sample set</button>
          </div>
        </details>
        <Reveal amount={0.05} className="scroll"><table className="stack">
          <thead><tr><th>Messy line</th><th>Answer</th><th>Rules read</th><th>With AI</th></tr></thead>
          <tbody>{a.rows.map((x, i) => (
            <tr key={i}>
              <td data-l="Messy line">{x.raw}</td>
              <td data-l="Answer">{x.exp}</td>
              <td data-l="Rules read" className={x.ok1 ? "ok" : "bad"}>{x.r || "no rule"}{x.ok1 ? " ✓" : " ✗"}</td>
              <td data-l="With AI" className={x.ok2 ? "ok" : x.asked || a.ran ? "bad" : ""}>{x.r ? "(rules)" : x.asked ? (x.ai || "no answer") + (x.ok2 ? " ✓" : " ✗") : "–"}</td>
            </tr>
          ))}</tbody>
        </table></Reveal>
      </div>
    </section>
  );
}
