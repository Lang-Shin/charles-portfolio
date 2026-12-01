import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

// Fades/slides in as it enters the viewport, dims as it leaves through the top.
export default function ScrollReveal({ id, title, eyebrow, children, className = "" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  const enter = useScroll({ target: ref, offset: ["start end", "start 0.6"] }).scrollYProgress;
  const exit = useScroll({ target: ref, offset: ["end 0.4", "end start"] }).scrollYProgress;

  const inOpacity = useTransform(enter, [0, 1], [0, 1]);
  const outOpacity = useTransform(exit, [0, 1], [1, 0.15]);
  const opacity = useTransform([inOpacity, outOpacity], ([a, b]) => a * b);
  const y = useTransform(enter, [0, 1], [30, 0]);

  return (
    <section id={id} ref={ref} className={`px-5 py-20 sm:px-8 md:py-28 ${className}`}>
      <motion.div
        style={reduce ? undefined : { opacity, y }}
        className="mx-auto max-w-5xl"
      >
        {(eyebrow || title) && (
          <header className="mb-10">
            {eyebrow && (
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-tomato">{eyebrow}</p>
            )}
            {title && (
              <h2 className="font-serif text-3xl font-bold tracking-tight text-forest sm:text-4xl">{title}</h2>
            )}
          </header>
        )}
        {children}
      </motion.div>
    </section>
  );
}

