import { useCallback, useLayoutEffect, useRef } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";

// Fraction of the viewport height used for each fade band (bottom entry, top exit).
const EDGE = 0.2;
const SHIFT_IN = 12; // px of upward travel while entering
const SHIFT_OUT = 8; // px of upward travel while leaving

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t) => t * t * (3 - 2 * t);

/**
 * Scroll-linked, fully reversible fade for one content group.
 *
 * Opacity is a pure function of the element's position relative to the viewport:
 *   - fades 0 -> 1 while its top travels through the bottom band,
 *   - stays 1 through the main reading area,
 *   - fades 1 -> 0 while its bottom travels through the top band.
 * Because it depends only on scroll position (not direction), scrolling back up
 * reverses it exactly. Geometry is measured only on mount/resize, so each scroll
 * frame is plain arithmetic written to MotionValues (no React renders, no layout reads).
 *
 * Do not nest ScrollFade inside ScrollFade (opacities would multiply).
 */
export function ScrollFade({ as = "div", className = "", children, edge = EDGE, style, ...rest }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const geo = useRef({ top: 0, height: 0, maxScroll: 0, ready: false });
  const focused = useRef(false);
  const opacity = useMotionValue(1);
  const y = useMotionValue(0);
  const { scrollY } = useScroll();
  const Tag = motion[as];

  const apply = useCallback(() => {
    const g = geo.current;
    if (!g.ready) return;
    if (focused.current) {
      opacity.set(1);
      y.set(0);
      return;
    }
    const vh = window.innerHeight;
    const sy = scrollY.get();

    // Entry: starts when the top reaches the viewport bottom, ends `edge` higher.
    // Clamped to the max scroll so content at the end of the page still becomes fully visible.
    const s0 = g.top - vh;
    const s1 = Math.min(g.top - vh * (1 - edge), g.maxScroll);
    const enter = s1 > s0 ? clamp01((sy - s0) / (s1 - s0)) : sy >= s0 ? 1 : 0;

    // Exit: starts when the bottom is `edge` below the viewport top, ends at the top.
    const bottom = g.top + g.height;
    const e0 = bottom - vh * edge;
    const exit = clamp01((sy - e0) / (bottom - e0));

    const e = smooth(enter);
    const x = smooth(exit);
    opacity.set(e * (1 - x));
    y.set((1 - e) * SHIFT_IN - x * SHIFT_OUT);
  }, [edge, opacity, y, scrollY]);

  useMotionValueEvent(scrollY, "change", apply);

  useLayoutEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      geo.current = {
        top: r.top + window.scrollY - y.get(), // remove our own translate from the measurement
        height: r.height,
        maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
        ready: true,
      };
      apply();
    };

    measure();
    window.addEventListener("resize", measure);
    let ro;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(measure);
      ro.observe(el);
      ro.observe(document.documentElement); // page height changes shift everything below
    }
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [reduce, apply, y]);

  // Content that has keyboard focus must stay fully visible.
  const onFocus = () => {
    focused.current = true;
    apply();
  };
  const onBlur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    focused.current = false;
    apply();
  };

  return (
    <Tag
      ref={ref}
      className={className}
      style={reduce ? style : { ...style, opacity, y }}
      onFocus={onFocus}
      onBlur={onBlur}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function SectionHeader({ eyebrow, title }) {
  if (!eyebrow && !title) return null;
  return (
    <ScrollFade as="header" className="mb-10 md:mb-14">
      {eyebrow && (
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-forest/80">
          <span className="h-1.5 w-1.5 rounded-full bg-tomato" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      {title && <h2 className="text-balance text-3xl font-bold tracking-tight text-forest sm:text-5xl">{title}</h2>}
    </ScrollFade>
  );
}

// Section shell. Children should wrap their own content groups in <ScrollFade>.
export default function ScrollReveal({ id, eyebrow, title, children, className = "" }) {
  return (
    <section id={id} className={`px-5 py-20 sm:px-8 md:py-28 ${className}`}>
      <div className="mx-auto max-w-6xl">
        <SectionHeader eyebrow={eyebrow} title={title} />
        {children}
      </div>
    </section>
  );
}
