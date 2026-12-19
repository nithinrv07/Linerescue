/* LineRescue landing page. Section markup mirrors the original static page; motion comes from ./motion.jsx. */
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, MotionConfig } from "motion/react";
import Logo from "../shared/Logo.jsx";
import { Reveal, SplitWords, CountUp, useTilt, useLoopWhileVisible, wait } from "./motion.jsx";

/* Hero story beats, in ms before each class: s1 decode, s2 radar, s3 ping, s4 YES, s5 route, s6 gate pass. */
const STORY = [500, 1500, 1700, 1500, 900, 1900];
const TYPED = "pacchis baavan bearing seal wala";

export default function Landing() {
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">
        <Hero />
        <Strip />
        <Figures />
        <How />
        <Features />
        <DealerPhone />
        <Proof />
        <CtaBand />
      </main>
      <Footer />
    </MotionConfig>
  );
}

function Nav() {
  const [scrolled, setScrolled] = useState(false), [open, setOpen] = useState(false);
  const links = useRef(null), menuBtn = useRef(null);
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 8);
    onScroll(); addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    links.current?.querySelector("a")?.focus();
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); menuBtn.current?.focus(); } };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className={`nav${scrolled ? " scrolled" : ""}`} id="nav">
     <div className="container nav-in">
      <a className="brand" href="/" aria-label="LineRescue home">
       <Logo />
       <span>LineRescue</span>
      </a>
      <nav aria-label="Main" className={`nav-links${open ? " open" : ""}`} id="navlinks" ref={links} onClick={(e) => { if (e.target.closest("a")) setOpen(false); }}>
       <a href="#how">How it works</a>
       <a href="#features">Features</a>
       <a href="#dealer">Dealer phone</a>
       <a href="#proof">What's real</a>
      </nav>
      <div className="nav-cta">
       <a className="btn btn-primary btn-sm" href="/app/">Open the app</a>
       <button className="menu" id="menu" ref={menuBtn} aria-expanded={open} aria-controls="navlinks" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
      </div>
     </div>
    </header>
  );
}

function Hero() {
  const scene = useRef(null), courier = useRef(null), tilt = useTilt();
  const [step, setStep] = useState(0);
  const { reduce } = useLoopWhileVisible(scene, async (alive) => {
    while (alive()) {
      setStep(0);
      await wait(700);
      for (let i = 0; i < STORY.length && alive(); i++) {
        await wait(STORY[i]);
        if (!alive()) break;
        setStep(i + 1);
        if (i === 4) try { courier.current?.beginElement(); } catch (e) { /* SMIL not supported */ }
      }
      await wait(4200);
    }
  });
  const shown = reduce ? STORY.length : step;
  const sceneClass = ["scene", ...STORY.slice(0, shown).map((_, i) => "s" + (i + 1))].join(" ");
  return (
    <section className="hero">
     <div className="hero-bg" aria-hidden="true"></div>
     <div className="container hero-in">
      <div className="hero-copy">
       <Reveal as="p" className="status"><span className="dot"></span>Line 2 stopped · Hingna MIDC · 09:42</Reveal>
       <SplitWords as="h1" className="hero-h">Your line is down. The part is <em>2 km away.</em></SplitWords>
       <Reveal as="p" delay={0.5} className="lede">LineRescue finds the exact spare on a nearby shelf, confirms it on WhatsApp and gets it into your engineer's hands in minutes. Built for the SME plants of Hingna, Butibori and MIHAN in Nagpur.</Reveal>
       <Reveal as="div" delay={0.65} className="cta-row">
        <a className="btn btn-primary" href="/app/">Find a part now
         <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></a>
        <a className="btn btn-ghost" href="/app/#dealer">Try the dealer phone</a>
       </Reveal>
       <Reveal as="ul" delay={0.8} className="clusters" aria-label="Clusters served">
        <li>Hingna MIDC</li><li>Butibori MIDC</li><li>MIHAN</li>
       </Reveal>
      </div>

  
      <Reveal as="div" className="scene-wrap" delay={0.3} {...tilt.handlers}>
       <motion.div className={sceneClass} id="scene" ref={scene} style={tilt.style} role="img" aria-label="Animation: a bearing code is decoded, nearby dealers light up on a radar, the closest one replies YES on WhatsApp and a courier route draws to the plant, ending in a gate pass.">
        <svg className="scene-svg" viewBox="0 0 640 560" aria-hidden="true">
         <defs>
          <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" fill="rgb(255 255 255 / .07)" /></pattern>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ff6a2b" stopOpacity=".22" /><stop offset="1" stopColor="#ff6a2b" stopOpacity="0" /></radialGradient>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ff6a2b" stopOpacity="0" /><stop offset="1" stopColor="#ff6a2b" stopOpacity=".28" /></linearGradient>
          <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a313c" /><stop offset="1" stopColor="#1c2129" /></linearGradient>
         </defs>
         <rect width="640" height="560" fill="url(#dots)" />
     
         <g className="roads" fill="none" stroke="rgb(255 255 255 / .07)" strokeWidth="10" strokeLinecap="round">
          <path d="M-20 420 C 140 380, 240 330, 330 300 S 560 210, 660 120" />
          <path d="M120 -20 C 180 120, 250 220, 320 300 S 420 470, 470 600" />
         </g>
         <circle cx="320" cy="300" r="230" fill="url(#glow)" />
         <g className="rings" fill="none" stroke="rgb(255 255 255 / .12)">
          <circle cx="320" cy="300" r="75" strokeDasharray="3 5" />
          <circle cx="320" cy="300" r="150" strokeDasharray="3 5" />
          <circle cx="320" cy="300" r="225" strokeDasharray="3 5" />
         </g>
         <g className="ring-labels" fontFamily="Inter, sans-serif" fontSize="11" fill="#6b7380">
          <text x="326" y="238">2 km</text><text x="326" y="163">5 km</text><text x="326" y="88">10 km</text>
         </g>
         <g className="sweep"><path d="M320 300 L320 75 A225 225 0 0 1 479 141 Z" fill="url(#sweep)" /><line x1="320" y1="300" x2="479" y2="141" stroke="#ff6a2b" strokeOpacity=".55" strokeWidth="1.5" /></g>
         <circle className="ping-ring" cx="320" cy="300" r="20" fill="none" stroke="#ff6a2b" strokeWidth="2" />

     
         <g fill="#6b7380" opacity=".5"><circle cx="210" cy="400" r="3.5" /><circle cx="420" cy="250" r="3.5" /><circle cx="80" cy="360" r="3.5" /><circle cx="590" cy="200" r="3.5" /><circle cx="360" cy="190" r="3.5" /></g>

     
         <path id="route" className="route" d="M458 168 C 446 222, 392 238, 338 284" pathLength="1" fill="none" stroke="#3ddc97" strokeWidth="3" strokeLinecap="round" strokeDasharray="1" strokeDashoffset="1" />
         {!reduce && <circle className="courier" r="6" fill="#3ddc97" stroke="#04170e" strokeWidth="2" cx="0" cy="0">
          <animateMotion ref={courier} id="courierGo" dur="1.8s" begin="indefinite" fill="freeze" keyTimes="0;1" keySplines=".65 0 .35 1" calcMode="spline"><mpath href="#route" /></animateMotion>
         </circle>}

     
         <g className="pin p1" transform="translate(458 158)"><circle className="halo" r="16" /><circle className="core" r="9" /><text className="rank" y="4">1</text></g>
         <g className="pin p2" transform="translate(122 262)"><circle className="halo" r="16" /><circle className="core" r="9" /><text className="rank" y="4">2</text></g>
         <g className="pin p3" transform="translate(548 318)"><circle className="halo" r="16" /><circle className="core" r="9" /><text className="rank" y="4">3</text></g>
         <g className="pin-label l1" fontFamily="Inter, sans-serif"><text x="478" y="154" fontSize="13" fontWeight="600" fill="#eef1f5">Shree Bearing House</text><text x="478" y="171" fontSize="11.5" fill="#9aa3b0">2.1 km · 6 on shelf</text></g>
         <g className="pin-label l2" fontFamily="Inter, sans-serif"><text x="142" y="258" fontSize="13" fontWeight="600" fill="#eef1f5">Hingna Electricals</text><text x="142" y="275" fontSize="11.5" fill="#9aa3b0">1.6 km · 3 on shelf</text></g>
         <g className="pin-label l3" fontFamily="Inter, sans-serif" textAnchor="end"><text x="528" y="314" fontSize="13" fontWeight="600" fill="#eef1f5">Deccan Forge</text><text x="528" y="331" fontSize="11.5" fill="#9aa3b0">3.0 km · lends via Pool</text></g>

     
         <g className="plant" transform="translate(320 300)">
          <path d="M-34 6 L0 -12 L34 6 L0 24 Z" fill="url(#roof)" stroke="rgb(255 255 255 / .2)" />
          <path d="M-34 6 L-34 30 L0 48 L0 24 Z" fill="#161a20" stroke="rgb(255 255 255 / .14)" />
          <path d="M34 6 L34 30 L0 48 L0 24 Z" fill="#20262f" stroke="rgb(255 255 255 / .14)" />
          <path d="M-22 0 L-22 -26 L-12 -31 L-12 -5" fill="#20262f" stroke="rgb(255 255 255 / .16)" />
          <g className="gear"><circle r="7" cx="14" cy="22" fill="none" stroke="#9aa3b0" strokeWidth="2" strokeDasharray="3 2.5" /></g>
          <circle className="beacon-ring" cx="0" cy="-22" r="7" fill="none" stroke="#ff6a2b" strokeWidth="2" />
          <circle className="beacon" cx="0" cy="-22" r="5" />
          <text x="-44" y="14" textAnchor="end" fontFamily="Inter, sans-serif" fontSize="12" fontWeight="600" fill="#eef1f5">Your plant · Line 2</text>
         </g>
        </svg>

    
        <div className="card card-dna" aria-hidden="true">
         <div className="card-top"><span className="pill pill-accent">Part DNA</span><span className="muted xs">typed: “brg 25x52 sealed”</span></div>
         <b className="code">6205-2RS</b>
         <span className="muted sm">Deep-groove ball bearing · 25 × 52 × 15 mm · rubber-sealed</span>
         <div className="meter"><i style={{ "--w": ".97" }}></i></div><span className="xs muted">confidence 97%</span>
        </div>
        <div className="card card-chat" aria-hidden="true">
         <div className="chat-head"><span className="avatar">SB</span><div><b>Shree Bearing House</b><span className="xs muted">WhatsApp · 2.1 km</span></div></div>
         <div className="bubble in">Urgent: <b>6205-2RS</b> needed 2.1 km away. On your shelf now?</div>
         <div className="bubble out">YES, on the shelf <span className="ticks">✓✓</span></div>
        </div>
        <div className="card card-pass" aria-hidden="true">
         <span className="xs muted">Gate pass</span>
         <b className="pass-code">LR-4121</b>
         <span className="sm"><span className="ok-dot"></span>Locked 20 min · line back in ~12 min</span>
        </div>
       </motion.div>
      </Reveal>
     </div>
    </section>
  );
}

function Strip() {
  return (
    <section className="strip" aria-labelledby="strip-h">
     <div className="container"><Reveal as="h2" id="strip-h" className="strip-h">Engineers write a part a hundred ways. <span>Part DNA reads them all.</span></Reveal></div>
     <div className="marquee" aria-hidden="true">
      <div className="track">
       <span className="m-item">brg 6205 2rs nbc <i>→</i> <b>6205-2RS</b></span><span className="m-item">Bearing 25x52x15 sealed <i>→</i> <b>6205-2RS</b></span><span className="m-item">बेयरिंग 6205 2RS <i>→</i> <b>6205-2RS</b></span><span className="m-item">bearing chhota 6204 wala <i>→</i> <b>6204</b></span><span className="m-item">BRG.6206 Z Z <i>→</i> <b>6206-ZZ</b></span><span className="m-item">bearing 30 x 72 <i>→</i> <b>6306</b></span><span className="m-item">6305ZZC3 <i>→</i> <b>6305-ZZ</b></span>
      </div><div className="track" aria-hidden="true">
       <span className="m-item">brg 6205 2rs nbc <i>→</i> <b>6205-2RS</b></span><span className="m-item">Bearing 25x52x15 sealed <i>→</i> <b>6205-2RS</b></span><span className="m-item">बेयरिंग 6205 2RS <i>→</i> <b>6205-2RS</b></span><span className="m-item">bearing chhota 6204 wala <i>→</i> <b>6204</b></span><span className="m-item">BRG.6206 Z Z <i>→</i> <b>6206-ZZ</b></span><span className="m-item">bearing 30 x 72 <i>→</i> <b>6306</b></span><span className="m-item">6305ZZC3 <i>→</i> <b>6305-ZZ</b></span>
      </div>
     </div>
     <div className="marquee rev" aria-hidden="true">
      <div className="track">
       <span className="m-item">belt for blower B fifty two <i>→</i> <b>B-52</b></span><span className="m-item">Schneider LC1D32 contactor <i>→</i> <b>Contactor 32 A</b></span><span className="m-item">seal 40*62*8 oil <i>→</i> <b>Oil seal 40×62×8</b></span><span className="m-item">motor 2.2 kw 1440 <i>→</i> <b>Motor 3 HP</b></span><span className="m-item">fan belt A-36 dunlop <i>→</i> <b>A-36</b></span><span className="m-item">pulley belt b 60 no. <i>→</i> <b>B-60</b></span><span className="m-item">5hp 4 pole motor <i>→</i> <b>Motor 5 HP</b></span>
      </div><div className="track" aria-hidden="true">
       <span className="m-item">belt for blower B fifty two <i>→</i> <b>B-52</b></span><span className="m-item">Schneider LC1D32 contactor <i>→</i> <b>Contactor 32 A</b></span><span className="m-item">seal 40*62*8 oil <i>→</i> <b>Oil seal 40×62×8</b></span><span className="m-item">motor 2.2 kw 1440 <i>→</i> <b>Motor 3 HP</b></span><span className="m-item">fan belt A-36 dunlop <i>→</i> <b>A-36</b></span><span className="m-item">pulley belt b 60 no. <i>→</i> <b>B-60</b></span><span className="m-item">5hp 4 pole motor <i>→</i> <b>Motor 5 HP</b></span>
      </div>
     </div>
    </section>
  );
}

function Figures() {
  return (
    <section className="figures container" aria-label="Prototype figures">
     <Reveal as="div" className="fig"><b><CountUp to={12} /> min</b><span>to part in hand from the top-ranked dealer in the demo</span></Reveal>
     <Reveal as="div" delay={0.08} className="fig"><b><CountUp to={3} /> at once</b><span>dealers pinged on WhatsApp, the first YES locks the part</span></Reveal>
     <Reveal as="div" delay={0.16} className="fig"><b><CountUp to={88} />%</b><span>of 40 messy lines decoded by rules alone, before any AI</span></Reveal>
     <Reveal as="div" delay={0.24} className="fig"><b><CountUp to={11} /> sellers</b><span>in the sample cluster: dealers, factories and repair shops</span></Reveal>
     <p className="fig-note">Figures from the prototype's sample data, not field results.</p>
    </section>
  );
}

function How() {
  const steps = useRef(null);
  const { scrollYProgress: progress } = useScroll({ target: steps, offset: ["start 0.6", "end 0.6"] });
  return (
    <section className="how" id="how" aria-labelledby="how-h">
     <div className="container how-in">
      <div className="how-head">
       <p className="eyebrow">How it works</p>
       <h2 id="how-h" className="h2">From a stopped line to a part in hand, in four steps.</h2>
       <p className="muted">Every step is in the working prototype. Open the app and run it yourself.</p>
       <a className="btn btn-ghost" href="/app/">Run it in the app</a>
      </div>
      <ol className="steps" id="steps" ref={steps}>
       <li className="progress" aria-hidden="true"><motion.i id="progress" style={{ scaleY: progress }} /></li>
       <Reveal as="li" className="step">
        <div className="step-art" aria-hidden="true">
         <svg viewBox="0 0 160 120"><rect x="20" y="14" width="120" height="92" rx="12" fill="var(--surface-3)" /><path d="M34 30v-8h10M126 30v-8h-10M34 90v8h10M126 90v8h-10" stroke="var(--accent)" strokeWidth="3" fill="none" strokeLinecap="round" /><g className="spin-slow" style={{ transformOrigin: "80px 60px" }}><circle cx="80" cy="60" r="24" fill="none" stroke="var(--muted)" strokeWidth="6" /><circle cx="80" cy="60" r="11" fill="none" stroke="var(--muted)" strokeWidth="4" /><g fill="var(--muted)"><circle cx="80" cy="42.5" r="3" /><circle cx="97.5" cy="60" r="3" /><circle cx="80" cy="77.5" r="3" /><circle cx="62.5" cy="60" r="3" /></g></g><rect className="scanline" x="30" y="58" width="100" height="3" rx="1.5" fill="var(--accent)" /></svg>
        </div>
        <div><span className="step-n">01</span><h3>Say it, type it or snap it</h3><p>Part DNA turns codes, sizes, Hindi or Marathi shorthand and nameplate photos into one exact part, with a confidence score. Anything it can't be sure of is marked <em>verify</em>.</p></div>
       </Reveal>
       <Reveal as="li" className="step">
        <div className="step-art" aria-hidden="true">
         <svg viewBox="0 0 160 120"><rect x="20" y="14" width="120" height="92" rx="12" fill="var(--surface-3)" /><g fill="none" stroke="rgb(255 255 255 / .14)" strokeDasharray="2 4"><circle cx="80" cy="60" r="16" /><circle cx="80" cy="60" r="32" /><circle cx="80" cy="60" r="44" /></g><g className="radar-turn" style={{ transformOrigin: "80px 60px" }}><path d="M80 60 L80 16 A44 44 0 0 1 111 29 Z" fill="var(--accent)" opacity=".22" /></g><rect x="75" y="55" width="10" height="10" rx="2" fill="var(--accent)" /><g fontFamily="Inter" fontSize="10" fontWeight="700"><circle cx="106" cy="40" r="7" fill="var(--ok)" /><text x="106" y="43.5" textAnchor="middle" fill="var(--ok-fg)">1</text><circle cx="52" cy="46" r="7" fill="var(--ok)" /><text x="52" y="49.5" textAnchor="middle" fill="var(--ok-fg)">2</text><circle cx="104" cy="86" r="7" fill="none" stroke="var(--warn)" strokeWidth="2" /><text x="104" y="89.5" textAnchor="middle" fill="var(--warn)">3</text></g></svg>
        </div>
        <div><span className="step-n">02</span><h3>Rank by time-to-hand, not distance</h3><p>Each holder is scored on distance, how fresh their stock list is, how often they say YES, and pickup versus courier time. Repair shops show up too, when fixing beats fetching.</p></div>
       </Reveal>
       <Reveal as="li" className="step">
        <div className="step-art" aria-hidden="true">
         <svg viewBox="0 0 160 120"><rect x="20" y="14" width="120" height="92" rx="12" fill="var(--surface-3)" /><g className="bub b1"><rect x="32" y="26" width="72" height="18" rx="9" fill="var(--surface)" /><rect x="40" y="33" width="44" height="4" rx="2" fill="var(--muted)" /></g><g className="bub b2"><rect x="32" y="51" width="72" height="18" rx="9" fill="var(--surface)" /><rect x="40" y="58" width="36" height="4" rx="2" fill="var(--muted)" /></g><g className="bub b3"><rect x="56" y="76" width="72" height="18" rx="9" fill="var(--ok)" /><path d="M106 85l4 4 8-8" stroke="var(--ok-fg)" strokeWidth="2.4" fill="none" strokeLinecap="round" /><rect x="64" y="83" width="30" height="4" rx="2" fill="var(--ok-fg)" opacity=".6" /></g></svg>
        </div>
        <div><span className="step-n">03</span><h3>Ping the top three on WhatsApp</h3><p>One tap sends an urgent YES/NO to the three best holders. The dealer doesn't install anything. The first YES locks the part on their shelf for 20 minutes.</p></div>
       </Reveal>
       <Reveal as="li" className="step">
        <div className="step-art" aria-hidden="true">
         <svg viewBox="0 0 160 120"><rect x="20" y="14" width="120" height="92" rx="12" fill="var(--surface-3)" /><rect x="36" y="28" width="88" height="42" rx="8" fill="var(--ok-soft)" stroke="var(--ok)" strokeWidth="1.5" /><text x="80" y="55" textAnchor="middle" fontFamily="Space Grotesk, Inter" fontSize="17" fontWeight="700" fill="var(--ok)">LR-4121</text><g className="belt"><rect x="30" y="84" width="100" height="10" rx="5" fill="var(--surface)" /><g className="belt-stripes" fill="var(--muted)" opacity=".5"><rect x="28" y="86" width="6" height="6" rx="1" /><rect x="44" y="86" width="6" height="6" rx="1" /><rect x="60" y="86" width="6" height="6" rx="1" /><rect x="76" y="86" width="6" height="6" rx="1" /><rect x="92" y="86" width="6" height="6" rx="1" /><rect x="108" y="86" width="6" height="6" rx="1" /><rect x="124" y="86" width="6" height="6" rx="1" /></g></g></svg>
        </div>
        <div><span className="step-n">04</span><h3>Gate pass, pickup, line back</h3><p>The engineer shows a gate pass code at the counter and pays by UPI. If a neighbouring factory lends the part through the Cluster Spares Pool, a replacement order is raised for them.</p></div>
       </Reveal>
      </ol>
     </div>
    </section>
  );
}

function Features() {
  const typer = useRef(null), [typed, setTyped] = useState(""), [typerDone, setTyperDone] = useState(false), [flip, setFlip] = useState(false);
  const { reduce } = useLoopWhileVisible(typer, async (alive) => {
    while (alive()) {
      setTyperDone(false); setTyped("");
      for (let i = 1; i <= TYPED.length && alive(); i++) { setTyped(TYPED.slice(0, i)); await wait(55 + Math.random() * 45); }
      await wait(450); if (!alive()) break;
      setTyperDone(true); await wait(3800);
    }
  }, { amount: 0.5 });
  useEffect(() => { if (reduce) { setTyped(TYPED); setTyperDone(true); return; } const t = setInterval(() => setFlip((f) => !f), 2600); return () => clearInterval(t); }, [reduce]);
  return (
    <section className="features container" id="features" aria-labelledby="feat-h">
     <p className="eyebrow">What's inside</p>
     <h2 id="feat-h" className="h2">Built for the 2 a.m. breakdown, not the catalogue browse.</h2>
     <div className="bento">
      <Reveal as="article" className="tile t-dna">
       <div className="tile-copy"><h3>Part DNA decoder</h3><p>Rules first, AI second. Codes, sizes, spoken numbers and photos all land on one canonical part.</p></div>
       <div className={`typer${typerDone ? " done" : ""}`} aria-hidden="true" ref={typer}>
        <div className="prompt"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg><span className="typed">{typed}</span><span className="caret"></span></div>
        <div className="result">
         <span className="pill pill-accent">AI normaliser</span>
         <b>6205-2RS</b>
         <span className="chips"><span>25 mm bore</span><span>52 mm OD</span><span>rubber-sealed</span></span>
        </div>
       </div>
      </Reveal>
      <Reveal as="article" delay={0.06} className="tile t-sub">
       <div className="tile-copy"><h3>Safe-substitute graph</h3><p>If the exact part isn't near, it shows what fits: a drop-in or a part to check first, never a guess.</p></div>
       <svg className="graph" viewBox="0 0 300 150" aria-hidden="true">
        <g fill="none" strokeWidth="2"><path className="edge" pathLength="1" d="M70 75 C 120 75, 130 35, 190 35" stroke="var(--ok)" /><path className="edge" pathLength="1" d="M70 75 C 120 75, 130 115, 190 115" stroke="var(--warn)" style={{ "--ed": ".3s" }} /></g>
        <g fontFamily="Inter" fontSize="12" fontWeight="600">
         <rect x="10" y="60" width="74" height="30" rx="15" fill="var(--accent)" /><text x="47" y="79" textAnchor="middle" fill="var(--accent-fg)">6205-2RS</text>
         <rect className="node" x="180" y="20" width="110" height="30" rx="15" fill="var(--ok-soft)" stroke="var(--ok)" /><text className="node" x="235" y="39" textAnchor="middle" fill="var(--ok)">6205-ZZ · drop-in</text>
         <rect className="node" style={{ "--ed": ".3s" }} x="180" y="100" width="110" height="30" rx="15" fill="var(--warn-soft)" stroke="var(--warn)" /><text className="node" style={{ "--ed": ".3s" }} x="235" y="119" textAnchor="middle" fill="var(--warn)">6205 · verify</text>
        </g>
       </svg>
      </Reveal>
      <Reveal as="article" delay={0.12} className="tile t-fix">
       <div className="tile-copy"><h3>Fix-or-Fetch</h3><p>A burnt motor might be back tomorrow from the rewinder down the road, sooner than a new one.</p></div>
       <div className={`toggle-demo${flip ? " flip" : ""}`} aria-hidden="true"><span className="opt">Fetch new · 2 days</span><span className="switch"><i></i></span><span className="opt on">Rewind · next day</span></div>
      </Reveal>
      <Reveal as="article" delay={0.06} className="tile t-pool">
       <div className="tile-copy"><h3>Cluster Spares Pool</h3><p>Factories lend each other idle spares, with a hold amount and an automatic replacement order.</p></div>
       <svg className="pool" viewBox="0 0 300 120" aria-hidden="true">
        <g fill="var(--surface-3)" stroke="var(--line-2)"><path d="M30 90V52l20-12v12l20-12v12l20-12v50z" /><path d="M210 90V52l20-12v12l20-12v12l20-12v50z" /></g>
        <path id="arc" d="M80 48 C 120 0, 180 0, 220 48" fill="none" stroke="var(--line-2)" strokeDasharray="4 5" />
        <circle r="7" fill="var(--accent)"><animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.6;1" calcMode="linear"><mpath href="#arc" /></animateMotion></circle>
        <g fontFamily="Inter" fontSize="11" fill="var(--muted)"><text x="60" y="108" textAnchor="middle">Deccan Forge</text><text x="240" y="108" textAnchor="middle">Your plant</text></g>
       </svg>
      </Reveal>
      <Reveal as="article" delay={0.12} className="tile t-miss">
       <div className="tile-copy"><h3>Miss map</h3><p>Every search nobody could fill is logged, so dealers can see what the cluster needs next.</p></div>
       <svg className="miss" viewBox="0 0 300 120" aria-hidden="true">
        <g fill="var(--accent)"><circle className="m" cx="60" cy="70" r="5" /><circle className="m" cx="120" cy="40" r="5" style={{ "--md": ".6s" }} /><circle className="m" cx="180" cy="78" r="5" style={{ "--md": "1.2s" }} /><circle className="m" cx="236" cy="46" r="5" style={{ "--md": "1.8s" }} /><circle className="m" cx="150" cy="96" r="5" style={{ "--md": ".9s" }} /></g>
        <g fontFamily="Inter" fontSize="11" fill="var(--muted)"><text x="70" y="74">Prox sensor M18</text><text x="190" y="82">Gear coupling 42</text></g>
       </svg>
      </Reveal>
      <Reveal as="article" delay={0.18} className="tile t-sheet">
       <div className="tile-copy"><h3>Messy stock sheets in, clean listings out</h3><p>Dealers upload the Excel they already keep. Rules and AI read each row; the doubtful ones wait for a human.</p></div>
       <div className="sheet" aria-hidden="true">
        <div className="row"><span>SKF 6205 ZZ</span><span className="chip ok">6205-ZZ</span></div>
        <div className="row"><span>Brg 25x52 sealed</span><span className="chip ok">6205-2RS</span></div>
        <div className="row"><span>LC1D32 contector</span><span className="chip ok">Contactor 32 A</span></div>
        <div className="row"><span>Grease gun</span><span className="chip warn">review</span></div>
       </div>
      </Reveal>
     </div>
    </section>
  );
}

function DealerPhone() {
  const phone = useRef(null), tilt = useTilt(), [stage, setStage] = useState(0), [ring, setRing] = useState(false);
  const { reduce } = useLoopWhileVisible(phone, async (alive) => {
    while (alive()) {
      setStage(0); await wait(500); if (!alive()) break;
      setRing(true); await wait(300); setStage(1);
      await wait(900); setStage(2); setRing(false);
      await wait(1500); setStage(3); await wait(1100); setStage(4);
      await wait(5200);
    }
    setRing(false);
  }, { amount: 0.4 });
  const s = reduce ? 4 : stage;
  const phoneClass = ["phone", ring && "ring", ...[1, 2, 3, 4].filter((n) => n <= s).map((n) => "p" + n)].filter(Boolean).join(" ");
  return (
    <section className="dealer" id="dealer" aria-labelledby="dealer-h">
     <div className="container dealer-in">
      <Reveal as="div" className="dealer-copy">
       <p className="eyebrow">For the dealer</p>
       <h2 id="dealer-h" className="h2">The dealer just taps YES.</h2>
       <p className="muted">No app to install and no portal to log in to. A WhatsApp message arrives, the dealer checks the shelf and taps a button. The engineer's screen updates the same second.</p>
       <ol className="mini-steps">
        <li>Open the app in two windows side by side.</li>
        <li>In one, pick <b>Dealer phone</b>. In the other, search a part and tap <b>Urgent</b>.</li>
        <li>The phone rings. Tap YES and watch the gate pass appear.</li>
       </ol>
       <a className="btn btn-primary" href="/app/#dealer">Open the dealer phone</a>
      </Reveal>
      <Reveal as="div" className="phone-wrap" delay={0.15} {...tilt.handlers}>
       <motion.div className={phoneClass} id="phone" ref={phone} style={tilt.style} aria-hidden="true">
        <div className="notch"></div>
        <div className="phone-head"><span className="avatar">LR</span><div><b>LineRescue</b><span className="xs muted">online</span></div></div>
        <div className="thread">
         <div className="bubble in pb1">Urgent: <b>Ball bearing 6205-2RS</b> needed 2.1 km away (Hingna MIDC). Your sheet says “SKF 6205-2RSH”, qty 6. On the shelf now?</div>
         <div className="btn-pair pb2"><span className="yes">YES, on the shelf</span><span className="no">NO</span></div>
         <div className="bubble out pb3">YES, on the shelf <span className="ticks">✓✓</span></div>
         <div className="bubble in pb4">Locked for 20 min. The buyer will show gate pass <b>LR-4121</b> at your counter. Collect payment by UPI on pickup.</div>
        </div>
       </motion.div>
      </Reveal>
     </div>
    </section>
  );
}

function Proof() {
  return (
    <section className="proof container" id="proof" aria-labelledby="proof-h">
     <p className="eyebrow">For the judges</p>
     <h2 id="proof-h" className="h2">What the prototype does for real, and what it simulates.</h2>
     <div className="proof-grid">
      <Reveal as="div" className="proof-col">
       <h3><span className="ok-dot"></span>Real</h3>
       <ul>
        <li>Part DNA decoding of codes, sizes, shorthand and Hindi or Marathi text, in the browser</li>
        <li>Time-to-hand ranking, safe substitutes and Fix-or-Fetch over the sample cluster</li>
        <li>Claude reading messy text, stock sheets and part photos, when the site's AI key is set</li>
        <li>Ping, YES and gate pass between two live windows</li>
        <li>Stock sheet import (CSV or Excel), dashboard, miss log and a 40-line accuracy test</li>
       </ul>
      </Reveal>
      <Reveal as="div" delay={0.1} className="proof-col">
       <h3><span className="warn-dot"></span>Simulated</h3>
       <ul>
        <li>Dealers, factories and their stock are made-up sample data</li>
        <li>WhatsApp is shown as a phone view; no real messages are sent</li>
        <li>The two dealers other than the live phone answer on their own</li>
        <li>Pool hold amounts and replacement orders are mock</li>
        <li>Saved orders stay in the visitor's own browser</li>
       </ul>
      </Reveal>
     </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className="cta-band">
     <Reveal as="div" className="container cta-in">
      <h2 className="h2">Line down right now? Find the part.</h2>
      <a className="btn btn-primary" href="/app/">Open LineRescue
       <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></a>
     </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="foot">
     <div className="container foot-in">
      <a className="brand" href="/" aria-label="LineRescue home"><Logo pulse={false} /><span>LineRescue</span></a>
      <p className="muted sm">A prototype for Junction 2027 · Advantage Vidarbha. Sample sellers are made up.</p>
      <nav className="foot-links" aria-label="Footer"><a href="/app/">App</a><a href="/app/#accuracy">Accuracy test</a><a href="https://github.com/nithinrv07/Linerescue">Source on GitHub</a></nav>
     </div>
    </footer>
  );
}
