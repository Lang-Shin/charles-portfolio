import { useCallback, useLayoutEffect, useRef } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";

const NAV_INSET = 72; // px covered by the fixed navbar; the top fade ends here, not at the raw viewport edge
const SHIFT_IN = 14; // px of upward travel while entering
const SHIFT_OUT = 10; // px of upward travel while leaving

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (v) => clamp(v, 0, 1);
const ease = (t) => t * t * (3 - 2 * t);

/**
 * Fade distance for an element: a base of ~18% of the viewport height (110-180px),
 * widened for taller elements (up to 1.6x, max 220px) so that a large card fades over a
 * meaningful part of its own height instead of only its last few pixels.
 */
function fadeBand(vh, h) {
  const base = clamp(vh * 0.18, 110, 180);
  return clamp(h * 0.5, base, Math.min(base * 1.6, 220));
}

/**
 * Scroll-linked, fully reversible fade for one content group.
 *
 * Opacity is a pure function of how much of the element is on screen:
 *   enter = (px of the element that have risen above the viewport bottom) / band
 *   keep  = (px of the element still below the navbar)                     / band
 *   opacity = enter * keep
 * So it is 0 when the element is off-screen, 1 while it sits in the reading area, and
 * ramps linearly across `band` pixels of scroll at each edge. It depends only on scroll
 * position, so scrolling back reverses it exactly. Geometry is measured on mount/resize;
 * a scroll frame is plain arithmetic written to MotionValues (no React renders, no layout reads).
 *
 * Do not nest ScrollFade inside ScrollFade (opacities would multiply).
 */
export function ScrollFade({ as = "div", className = "", children, style, ...rest }) {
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
    const band = fadeBand(vh, g.height);

    // Entry: scroll range from "top touches viewport bottom" to "band px revealed".
    // Clamped to the maximum scroll so content at the very end of the page still reaches 1.
    const s0 = g.top - vh;
    const s1 = Math.min(s0 + band, g.maxScroll);
    const enter = s1 > s0 ? clamp01((sy - s0) / (s1 - s0)) : sy >= s0 ? 1 : 0;

    // Exit: px of the element still visible below the navbar, relative to the band.
    const keep = clamp01((g.top + g.height - sy - NAV_INSET) / band);

    opacity.set(enter * keep);
    y.set((1 - ease(enter)) * SHIFT_IN - (1 - ease(keep)) * SHIFT_OUT);
  }, [opacity, y, scrollY]);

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
