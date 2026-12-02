import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

/* ------------------------------------------------------------------ *
 *  <ScrollFade>      opacity (and, for containers, a small lift) for ONE content group, driven by
 *                    its viewport position. With `stages` it also coordinates its inner content.
 *  <Stage n>         one piece of inner content (image, title, text, tags...) inside a staged group
 *  <SectionHeader>   eyebrow and heading as two independent groups
 *  <ScrollReveal>    section shell (ambient light + header)
 *
 * How it works
 *  1. The group's layout position is measured once (offset chain, so it is never affected by a
 *     transform) and re-measured when the page or the group changes size.
 *  2. On every scroll the raw scrollY gives a TARGET opacity: a pure function of where the group
 *     sits in the viewport. 0 -> 1 as its top edge rises through the bottom fade zone, 1 -> 0 as
 *     its bottom edge sinks through the top fade zone, 1 in between (the reading area).
 *     Scrolling back therefore retraces the same curve, with no state and no one-time flag.
 *  3. The rendered opacity is a spring that follows the target (useSpring). All smoothing happens
 *     here and only here; scrollY itself is never smoothed or animated.
 *  4. Containers (`lift`) also get a translateY from 24px to 0 that is tied to the same entry
 *     progress. The spring smooths that progress, and the translation is derived from it.
 *  5. Inner content (`stages`): the group measures where each <Stage n> sits inside it and gives
 *     every stage its own entry progress from that position, started a few px of scroll later
 *     than the previous stage (n * step). So content materializes top to bottom, in order,
 *     tied to scrolling and never to a timer. Each stage fades and rises 10px with one shared
 *     spring, so a carousel full of identical cards needs only a handful of springs.
 *
 * Opacity does not compound: the container's ramp is short (it is fully opaque early), stages
 * start later than the container, and only the container ever fades out. No scale, blur or filter.
 * ------------------------------------------------------------------ */

// ---- tuning -----------------------------------------------------------------
export const SCROLL_FADE = {
  navInset: 72, // px covered by the fixed navbar. The exit fade finishes here.
  range: 0.28, // fade zone height as a share of the viewport height (top zone and bottom zone)
  minRange: 96, // px floor for the fade zone
  maxRangeShare: 0.34, // the two fade zones may use at most this share of the space below the navbar each
  minRamp: 60, // px floor for an entry ramp, whether `delay` or the end of the page shortened it
  lift: 24, // px of upward travel for containers (`lift`): starts 24px low, ends at 0
  // Critical damping is 2 * sqrt(stiffness * mass) = 15.49. The starting guess of 25 is
  // overdamped (ratio 1.6): opacity trailed the scroll by ~0.15 to 0.3 and took ~0.5 s to settle
  // after scrolling stopped. 15.5 follows wheel steps without overshoot and settles in ~0.1 s.
  spring: { stiffness: 100, damping: 15.5, mass: 0.6 },
  // Inner content of a staged group.
  stages: 4, // Stage numbers 1..4: image, title, text + metadata, tags + actions
  containerSpan: 0.6, // a staged container's ramp is this share of the fade zone, so it is opaque first
  inner: {
    lift: 10, // px of upward travel for inner content
    step: 14, // px of extra scroll before each following stage starts (stage n starts n * step later)
    endShare: 0.7, // every stage is fully opaque once its top is this share of the fade zone above the viewport bottom
  },
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (v) => clamp(v, 0, 1);

/** Height of the top and bottom fade zones. ~28% of the viewport; capped on short viewports. */
export function fadeZone(viewportH) {
  const C = SCROLL_FADE;
  return clamp(viewportH * C.range, C.minRange, Math.max(C.minRange / 2, (viewportH - C.navInset) * C.maxRangeShare));
}

/**
 * Target state of a group: `opacity` 0..1 and `enter` 0..1 (progress of the entry ramp only, which
 * drives the lift). All lengths are px. `top` is the group's document offset, `maxScroll` the last
 * reachable scrollY, `enterLen` how far the group's top edge must rise from the viewport bottom
 * before it is fully in (default: the fade zone).
 */
export function fadeState({ top, height, delay = 0, exit = true, scrollY, viewportH, maxScroll, enterLen }) {
  const C = SCROLL_FADE;
  const F = fadeZone(viewportH);

  // ENTER. Starts when the group's top edge has risen `delay` px above the viewport bottom and is
  // complete once it has risen `enterLen` px. `delay` only moves the start, so the end stays put
  // and the group is fully in before it reaches the reading area. A group near the end of the page
  // can't rise that far: its ramp then ends at the last reachable scroll position.
  let s1 = top - viewportH + (enterLen ?? F);
  if (s1 > maxScroll) s1 = maxScroll;
  const s0 = Math.min(top - viewportH + delay, s1 - C.minRamp);
  const enter = clamp01((scrollY - s0) / Math.max(1, s1 - s0));

  // EXIT. Starts when the group's bottom edge is F px below the navbar and finishes at the navbar,
  // so a group is always gone before its last pixel leaves the screen. It can never begin above
  // scrollY 0, so whatever is on screen at the top of the page is fully opaque. A group taller than
  // the reading area simply stays at 1 until its bottom edge reaches the top zone.
  let keep = 1;
  if (exit) {
    const x1 = top + height - C.navInset;
    const x0 = Math.max(0, x1 - F);
    keep = 1 - clamp01((scrollY - x0) / Math.max(1, x1 - x0));
  }

  return { opacity: enter * keep, enter };
}

// Entry progress of stage `k` (0-based): its own top edge, started (k + 1) * step later than the
// group, and finished at the same distance above the viewport bottom for every stage.
function stageProgress(k, { top, offsets, delay, step, scrollY, viewportH, maxScroll }) {
  const I = SCROLL_FADE.inner;
  const len = fadeZone(viewportH) * I.endShare;
  return fadeState({
    top: top + (offsets[k] ?? 0),
    height: 0,
    delay: delay + (k + 1) * step,
    exit: false,
    scrollY,
    viewportH,
    maxScroll,
    enterLen: len,
  }).enter;
}

// ---- shared stage values ------------------------------------------------------
const StageCtx = createContext(null);

// `count` is constant for the life of a component (0 or SCROLL_FADE.stages), so the hook order is stable.
function useStageValues(count) {
  const out = [];
  for (let k = 0; k < count; k++) {
    const target = useMotionValue(1);
    const opacity = useSpring(target, SCROLL_FADE.spring);
    const y = useTransform(opacity, (v) => SCROLL_FADE.inner.lift * (1 - clamp01(v)) * (1 - clamp01(v)));
    out.push({ target, opacity, y });
  }
  return useMemo(() => out, out.flatMap((s) => [s.target])); // stable identity: the motion values never change
}

// ---- one animated content group ---------------------------------------------
/**
 * @param delay   extra px of scroll before this group starts fading in. Gives grouped items a
 *                spatial stagger that stays reversible (unlike a timed delay).
 * @param exit    set false for content at the very end of the page (footer). It still fades in but
 *                never fades out, so it stays visible when the page cannot scroll any further.
 * @param lift    containers: also translate from below to 0 as the group enters (true = 24px, or a
 *                number of px). Same entry progress as the opacity, eased out so it lands with no
 *                speed. The exit is opacity only. Reversible, no scaling.
 * @param stages  the group contains <Stage n> content that is revealed in order after the group
 *                itself (see the header). The group's own ramp gets shorter so it is opaque first.
 * @param step    px of extra scroll between one stage and the next (default `inner.step`)
 *
 * Do not nest ScrollFade inside ScrollFade: opacities would multiply. Use <Stage> for inner content.
 */
export function ScrollFade({
  as = "div",
  className = "",
  children,
  delay = 0,
  exit = true,
  lift = false,
  stages = false,
  step = SCROLL_FADE.inner.step,
  style,
  ...rest
}) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const geo = useRef({ top: 0, height: 0, maxScroll: 0, offsets: [], ready: false });
  const focused = useRef(false);
  const lastY = useRef(0);
  const liftPx = lift === true ? SCROLL_FADE.lift : lift || 0;
  const target = useMotionValue(1);
  const opacity = useSpring(target, SCROLL_FADE.spring);
  const enterTarget = useMotionValue(1);
  const enter = useSpring(enterTarget, SCROLL_FADE.spring);
  const y = useTransform(enter, (v) => liftPx * (1 - clamp01(v)) * (1 - clamp01(v))); // ease-out: lands with zero speed
  const stageValues = useStageValues(stages ? SCROLL_FADE.stages : 0);
  const { scrollY } = useScroll();
  const Tag = motion[as];

  // `snap` skips the spring: used for the first measurement, resizes and large jumps (anchor
  // links, scroll restoration), so nothing flashes through intermediate opacities.
  const apply = useCallback(
    (snap) => {
      const g = geo.current;
      if (!g.ready) return;
      const vh = window.innerHeight;
      const sy = scrollY.get();
      const hard = snap === true || Math.abs(sy - lastY.current) > vh * 1.25;
      lastY.current = sy;
      const hold = focused.current; // keyboard focus inside: everything fully visible and in place

      const s = hold
        ? { opacity: 1, enter: 1 }
        : fadeState({
            top: g.top,
            height: g.height,
            delay,
            exit,
            scrollY: sy,
            viewportH: vh,
            maxScroll: g.maxScroll,
            enterLen: stages ? fadeZone(vh) * SCROLL_FADE.containerSpan : undefined,
          });
      target.set(s.opacity);
      enterTarget.set(s.enter);
      if (hard) {
        opacity.jump(s.opacity);
        enter.jump(s.enter);
      }

      stageValues.forEach((sv, k) => {
        const p = hold ? 1 : stageProgress(k, { top: g.top, offsets: g.offsets, delay, step, scrollY: sy, viewportH: vh, maxScroll: g.maxScroll });
        sv.target.set(p);
        if (hard) sv.opacity.jump(p);
      });
    },
    [scrollY, delay, exit, stages, step, target, opacity, enterTarget, enter, stageValues],
  );

  useMotionValueEvent(scrollY, "change", () => apply(false));

  useLayoutEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;

    // Layout position via the offsetParent chain: unaffected by any transform.
    const docTop = (n) => {
      let t = 0;
      for (; n; n = n.offsetParent) t += n.offsetTop;
      return t;
    };
    const measure = () => {
      const top = docTop(el);
      // Where the first <Stage n> sits inside the group. Identical cards (a carousel) share it.
      const offsets = stageValues.map((_, k) => {
        const s = el.querySelector(`[data-stage="${k + 1}"]`);
        return s ? docTop(s) - top : 0;
      });
      geo.current = {
        top,
        height: el.offsetHeight,
        maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
        offsets,
        ready: true,
      };
      apply(true);
    };

    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    window.addEventListener("load", measure);
    let ro;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(measure);
      ro.observe(el);
      ro.observe(document.documentElement); // any height change above shifts everything below
    }
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      window.removeEventListener("load", measure);
      ro?.disconnect();
    };
  }, [reduce, apply, stageValues]);

  // Content that has keyboard focus must stay fully visible.
  const onFocus = () => {
    focused.current = true;
    apply(false);
  };
  const onBlur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    focused.current = false;
    apply(false);
  };

  return (
    <Tag
      ref={ref}
      data-scroll-fade=""
      className={className}
      style={reduce ? style : liftPx ? { ...style, opacity, y } : { ...style, opacity }}
      onFocus={onFocus}
      onBlur={onBlur}
      {...rest}
    >
      {!reduce && stageValues.length ? <StageCtx.Provider value={stageValues}>{children}</StageCtx.Provider> : children}
    </Tag>
  );
}

/**
 * One piece of inner content of a staged <ScrollFade>: 1 image, 2 title, 3 text and metadata,
 * 4 tags and actions. It fades in and rises 10px with the group's shared spring for that number.
 * Outside a staged group, or with reduced motion, it is a plain element.
 * Put it on a wrapper (list, row, block), not on an element that has its own transform (hover lift).
 */
export function Stage({ as = "div", n = 1, className = "", children, style, ...rest }) {
  const ctx = useContext(StageCtx);
  const k = clamp(Math.round(n), 1, SCROLL_FADE.stages);
  const v = ctx?.[k - 1];
  const Tag = motion[as];
  return (
    <Tag data-stage={k} className={className} style={v ? { ...style, opacity: v.opacity, y: v.y } : style} {...rest}>
      {children}
    </Tag>
  );
}

// ---- section pieces ---------------------------------------------------------
const TONES = {
  about:
    "radial-gradient(48rem 30rem at 100% 8%, rgba(139,92,246,0.12), transparent 62%), radial-gradient(30rem 22rem at 0% 92%, rgba(34,211,238,0.05), transparent 65%)",
  projects:
    "radial-gradient(44rem 30rem at 0% 12%, rgba(139,92,246,0.12), transparent 62%), radial-gradient(40rem 28rem at 100% 85%, rgba(34,211,238,0.055), transparent 65%)",
  experience:
    "radial-gradient(46rem 32rem at 0% 55%, rgba(139,92,246,0.12), transparent 62%), radial-gradient(28rem 20rem at 100% 10%, rgba(34,211,238,0.045), transparent 65%)",
  certifications:
    "radial-gradient(60rem 30rem at 50% 40%, rgba(139,92,246,0.12), transparent 64%), radial-gradient(28rem 20rem at 92% 100%, rgba(34,211,238,0.05), transparent 65%)",
};

// Static ambient light that gives the glass surfaces something to refract. No animation.
export function Ambient({ tone }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
      style={{
        background: TONES[tone] ?? TONES.about,
        // Fade the light out toward the section edges so neighbouring sections blend with no seam.
        WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent)",
        maskImage: "linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent)",
      }}
    />
  );
}

// Eyebrow and heading are separate groups; the heading starts a few px of scroll later.
export function SectionHeader({ eyebrow, title }) {
  if (!eyebrow && !title) return null;
  return (
    <header className="mb-10 md:mb-14">
      {eyebrow && (
        <ScrollFade
          as="p"
          className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-ink/80"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_2px_rgba(34,211,238,0.8)]" aria-hidden="true" />
          {eyebrow}
        </ScrollFade>
      )}
      {title && (
        <ScrollFade
          as="h2"
          delay={36}
          className="text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.025em] bg-linear-to-r from-ink via-sky-200 to-violet-300 bg-clip-text pb-[0.12em] text-transparent sm:text-5xl"
        >
          {title}
        </ScrollFade>
      )}
    </header>
  );
}

// Section shell. Children wrap their own content groups in <ScrollFade>.
export default function ScrollReveal({ id, eyebrow, title, tone, children, className = "" }) {
  return (
    <section id={id} className={`relative isolate px-5 py-20 sm:px-8 md:py-28 ${className}`}>
      <Ambient tone={tone ?? id} />
      <div className="mx-auto max-w-6xl">
        <SectionHeader eyebrow={eyebrow} title={title} />
        {children}
      </div>
    </section>
  );
}
