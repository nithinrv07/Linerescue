/* Motion building blocks for the landing page. Durations and easing follow the tokens in tokens.css. */
import { Children, isValidElement, useEffect, useRef, useState } from "react";
import { motion, useInView, useMotionValue, useSpring, useReducedMotion, animate } from "motion/react";

export const EASE_SOFT = [0.16, 1, 0.3, 1];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* Fades and lifts into view once. Adds the "in" class too, for CSS that animates children. */
export function Reveal({ as = "div", delay = 0, y = 18, className = "", amount = 0.18, children, ...rest }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount, margin: "0px 0px -6% 0px" });
  const M = motion[as];
  return (
    <M ref={ref} className={`${className}${inView ? " in" : ""}`.trim()}
      initial={{ opacity: 0, y }} animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.9, ease: EASE_SOFT, delay }} {...rest}>
      {children}
    </M>
  );
}

/* Word-by-word blur reveal. Plain strings are split into words; elements such as <em> keep their tag. */
export function SplitWords({ as = "h1", className, children }) {
  const words = [];
  const push = (text, Wrap) => text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) words.push(" ");
    else words.push({ text: part, Wrap });
  });
  Children.forEach(children, (c) => {
    if (typeof c === "string") push(c, null);
    else if (isValidElement(c)) push(String(c.props.children), c.type);
  });
  const M = motion[as];
  return (
    <M className={className} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } } }}>
      {words.map((w, k) => {
        if (w === " ") return " ";
        const span = (
          <motion.span key={k} className="w" style={{ display: "inline-block" }}
            variants={{ hidden: { opacity: 0, y: "0.4em", filter: "blur(10px)" }, show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE_SOFT } } }}>
            {w.text}
          </motion.span>
        );
        return w.Wrap ? <w.Wrap key={"w" + k}>{span}</w.Wrap> : span;
      })}
    </M>
  );
}

/* Counts up from 0 when scrolled into view. */
export function CountUp({ to }) {
  const ref = useRef(null), inView = useInView(ref, { once: true, amount: 0.6 }), reduce = useReducedMotion();
  const [v, setV] = useState(to);
  useEffect(() => {
    if (!inView || reduce) return;
    setV(0);
    const c = animate(0, to, { duration: 1.2, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return <span ref={ref} className="num">{v}</span>;
}

/* Tilt toward the pointer (fine pointers only): spread handlers on the wrapper, style on the child. */
export function useTilt() {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 150, damping: 20 }), rotateY = useSpring(ry, { stiffness: 150, damping: 20 });
  const fine = typeof matchMedia !== "undefined" && matchMedia("(pointer: fine)").matches;
  const handlers = !reduce && fine ? {
    onPointerMove: (e) => { const r = e.currentTarget.getBoundingClientRect(); rx.set(-((e.clientY - r.top) / r.height - 0.5) * 6); ry.set(((e.clientX - r.left) / r.width - 0.5) * 8); },
    onPointerLeave: () => { rx.set(0); ry.set(0); },
  } : {};
  return { handlers, style: { rotateX, rotateY } };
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
