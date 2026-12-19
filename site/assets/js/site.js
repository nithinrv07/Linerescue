/* LineRescue landing: reveals, hero story timeline, count-ups, typing demo, tilt, phone sequence. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* Nav: background once scrolled, mobile menu */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const menu = $("#menu"), links = $("#navlinks");
  const closeMenu = () => { links.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); menu.setAttribute("aria-label", "Open menu"); };
  menu.addEventListener("click", () => {
    const open = !links.classList.contains("open");
    links.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) links.querySelector("a").focus();
  });
  links.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && links.classList.contains("open")) { closeMenu(); menu.focus(); } });

  /* Headline: word-by-word blur reveal */
  $$("[data-split]").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const s = document.createElement("span"); s.className = "w"; s.style.setProperty("--i", i++); s.textContent = part; frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* Reveal on scroll */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal, [data-split], .tile").forEach((el) => io.observe(el));

  /* Count-up */
  const counters = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; counters.unobserve(e.target);
    const el = e.target, to = +el.dataset.count; if (reduce) return;
    const t0 = performance.now(), dur = 1200;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), v = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * v); if (k < 1) requestAnimationFrame(step); };
    el.textContent = "0"; requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach((el) => counters.observe(el));

  /* Marquee: duplicate the track so the loop is seamless */
  $$(".marquee").forEach((m) => { const t = m.querySelector(".track"); m.append(t.cloneNode(true)); });

  /* Hero story timeline, runs only while the scene is on screen */
  const scene = $("#scene");
  const courier = $("#courierGo");
  const STEPS = [["s1", 500], ["s2", 1500], ["s3", 1700], ["s4", 1500], ["s5", 900], ["s6", 1900]];
  let visible = false, running = false;
  const all = () => STEPS.forEach(([c]) => scene.classList.add(c));
  async function story() {
    if (running) return; running = true;
    while (visible && !document.hidden) {
      scene.classList.remove(...STEPS.map(([c]) => c));
      await wait(700);
      for (const [c, ms] of STEPS) {
        if (!visible) break;
        await wait(ms); scene.classList.add(c);
        if (c === "s5" && courier && courier.beginElement) try { courier.beginElement(); } catch (e) {}
      }
      await wait(4200);
    }
    running = false;
  }
  if (reduce) { all(); scene.querySelector(".courier")?.remove(); }
  else {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) story(); }, { threshold: 0.25 }).observe(scene);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) story(); });
  }

  /* Tilt toward the pointer (fine pointers only) */
  if (!reduce && matchMedia("(pointer: fine)").matches) {
    $$("[data-tilt]").forEach((wrap) => {
      const el = wrap.firstElementChild; let raf = 0;
      wrap.addEventListener("pointermove", (e) => {
        const r = wrap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { el.style.transform = `rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`; });
      });
      wrap.addEventListener("pointerleave", () => { cancelAnimationFrame(raf); el.style.transform = ""; });
    });
  }

  /* Typing demo in the Part DNA tile */
  const typer = $(".typer"), typed = $(".typed");
  if (typer) {
    const text = typed.dataset.text;
    const run = async () => {
      while (true) {
        typer.classList.remove("done"); typed.textContent = "";
        for (const ch of text) { typed.textContent += ch; await wait(55 + Math.random() * 45); }
        await wait(450); typer.classList.add("done"); await wait(3800);
      }
    };
    if (reduce) { typed.textContent = text; typer.classList.add("done"); }
    else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); run(); } }, { threshold: 0.5 }).observe(typer);
  }

  /* Fix-or-Fetch toggle flips now and then */
  const tg = $(".toggle-demo");
  if (tg && !reduce) setInterval(() => tg.classList.toggle("flip"), 2600);

  /* Phone: message sequence when it scrolls into view */
  const phone = $("#phone");
  if (phone) {
    const seq = async () => {
      while (true) {
        phone.classList.remove("p1", "p2", "p3", "p4");
        await wait(500); phone.classList.add("ring"); await wait(300); phone.classList.add("p1");
        await wait(900); phone.classList.add("p2"); phone.classList.remove("ring");
        await wait(1500); phone.classList.add("p3"); await wait(1100); phone.classList.add("p4");
        await wait(5200);
      }
    };
    if (reduce) phone.classList.add("p1", "p2", "p3", "p4");
    else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); seq(); } }, { threshold: 0.4 }).observe(phone);
  }

  /* How-it-works progress line follows the scroll */
  const steps = $("#steps"), bar = $("#progress");
  if (steps && bar) {
    let raf = 0;
    const upd = () => { raf = 0; const r = steps.getBoundingClientRect(), mid = innerHeight * 0.6; const p = Math.max(0, Math.min(1, (mid - r.top) / r.height)); bar.style.setProperty("--p", p.toFixed(3)); };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true }); upd();
  }
})();
