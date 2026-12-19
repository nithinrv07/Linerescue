/* Motion building blocks for the landing page. Durations and easing follow the tokens in tokens.css. */
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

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
