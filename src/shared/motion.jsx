/* Motion building blocks shared by the landing page and the app. Durations and easing follow the tokens in tokens.css. */
import { Children, Fragment, useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";

export const EASE_SOFT = [0.16, 1, 0.3, 1];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* Fades in with a small lift, once. Adds the "in" class too, for CSS that animates children. */
export function Reveal({ as = "div", delay = 0, y = 8, className = "", amount = 0.18, children, ...rest }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount, margin: "0px 0px -6% 0px" });
  const M = motion[as];
  return (
    <M ref={ref} className={`${className}${inView ? " in" : ""}`.trim()}
      initial={{ opacity: 0, y }} animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.5, ease: EASE_SOFT, delay }} {...rest}>
      {children}
    </M>
  );
}

/* Text reveal: each word slides up from behind a mask, one after another.
   Plays when scrolled into view, or on mount with mount. Screen readers get the plain text. */
export function TextReveal({ as = "h2", children, mount = false, delay = 0, gap = 0.045, amount = 0.6, ...rest }) {
  const text = Children.toArray(children).join("");
  const words = text.split(/\s+/).filter(Boolean);
  const M = motion[as];
  const play = mount ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount } };
  return (
    <M initial="hidden" {...play} variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }} {...rest}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="tr-mask" aria-hidden="true">
            <motion.span className="tr-word" variants={{ hidden: { y: "110%" }, show: { y: "0%", transition: { duration: 0.65, ease: EASE_SOFT } } }}>{w}</motion.span>
          </span>{i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </M>
  );
}

/* Runs an async loop while the element is on screen; the loop gets an "alive" check. */
export function useLoopWhileVisible(ref, run, { amount = 0.25, once = false } = {}) {
  const inView = useInView(ref, { amount, once });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const f = () => setShown(!document.hidden);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  useEffect(() => {
    if (!inView || reduce || !shown) return;
    let alive = true;
    run(() => alive);
    return () => { alive = false; };
  }, [inView, reduce, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  return { inView, reduce };
}

/* Thin bar that fills as the page is read. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}

/* Moves an element a little slower or faster than the page while it crosses the screen. */
export function useParallax(ref, distance = 40) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  return reduce ? undefined : y;
}

/* Which section is under the nav right now. */
export function useScrollSpy(ids) {
  const [active, setActive] = useState(null);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    els.forEach((el) => io.observe(el));
    const onTop = () => { if (scrollY < 200) setActive(null); };
    addEventListener("scroll", onTop, { passive: true });
    return () => { io.disconnect(); removeEventListener("scroll", onTop); };
  }, [ids.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

/* Variants for lists that arrive one item after another when scrolled into view. */
export const stagger = (gap = 0.08) => ({ hidden: {}, show: { transition: { staggerChildren: gap } } });
export const rise = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_SOFT } } };
export const fade = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.4, ease: EASE_SOFT } } };
