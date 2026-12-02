import { useCallback, useLayoutEffect, useRef } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";

/* ------------------------------------------------------------------ *
 *  <ScrollFade>      opacity (and, for containers, a small lift) for ONE content group, driven by\n *                    its viewport position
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
 *     progress and smoothed by its own spring with the same parameters. Nothing else animates:
 *     no scale, blur or filter. Transforms never move layout, and measurement ignores them.
 * ------------------------------------------------------------------ */

// ---- tuning -----------------------------------------------------------------
export const SCROLL_FADE = {
  navInset: 72, // px covered by the fixed navbar. The exit fade finishes here.
  range: 0.28, // fade zone height as a share of the viewport height (top zone and bottom zone)
  minRange: 96, // px floor for the fade zone
  maxRangeShare: 0.34, // the two fade zones may use at most this share of the space below the navbar each
  minEndRange: 120, // px of scroll an element near the end of the page keeps to finish fading in
  lift: 24, // px of upward travel for containers (`lift`): starts 24px low, ends at 0
  // Critical damping is 2 * sqrt(stiffness * mass) = 15.49. The starting guess of 25 is
  // overdamped (ratio 1.6): opacity trailed the scroll by ~0.15 to 0.3 and took ~0.5 s to settle
  // after scrolling stopped. 15.5 follows wheel steps without overshoot and settles in ~0.1 s.
  spring: { stiffness: 100, damping: 15.5, mass: 0.6 },
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (v) => clamp(v, 0, 1);

/**
 * Target state of a group: `opacity` 0..1 and `enter` 0..1 (progress of the entry ramp only, which
 * drives the lift). All lengths are px. `top` is the group's document offset, `maxScroll` the last
 * reachable scrollY.
 */
export function fadeState({ top, height, delay = 0, exit = true, scrollY, viewportH, maxScroll }) {
  const C = SCROLL_FADE;
  // Fade zone height: ~28% of the viewport, but short viewports (landscape phones) cap it so a
  // reading area always remains between the top and bottom zones.
  const F = clamp(viewportH * C.range, C.minRange, Math.max(C.minRange / 2, (viewportH - C.navInset) * C.maxRangeShare));

  // ENTER. Starts when the group's top edge reaches the bottom of the viewport (plus `delay`) and
  // is complete once that edge has risen F px. A group near the end of the page can't rise that
  // far, so its ramp ends at the last reachable scroll position and starts early enough to stay
  // visible as a ramp.
  const s1 = Math.min(top - viewportH + delay + F, maxScroll);
  const s0 = Math.min(top - viewportH + delay, s1 - C.minEndRange);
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

// ---- one animated content group ---------------------------------------------
/**
 * @param delay  extra px of scroll before this group starts fading in. Gives grouped items a
 *               spatial stagger that stays reversible (unlike a timed delay).
 * @param exit   set false for content at the very end of the page (footer). It still fades in but
 *               never fades out, so it stays visible when the page cannot scroll any further.
 *
 * @param lift   containers only: also translate from 24px below to 0 as the group enters. Progress
 *               is the same entry ramp as the opacity, eased out so it lands with no speed. The
 *               exit is opacity only. Reversible, no scaling.
 *
 * Do not nest ScrollFade inside ScrollFade: opacities would multiply.
 */
export function ScrollFade({ as = "div", className = "", children, delay = 0, exit = true, lift = false, style, ...rest }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const geo = useRef({ top: 0, height: 0, maxScroll: 0, ready: false });
  const focused = useRef(false);
  const lastY = useRef(0);
  const target = useMotionValue(1);
  const opacity = useSpring(target, SCROLL_FADE.spring);
  const yTarget = useMotionValue(0);
  const y = useSpring(yTarget, SCROLL_FADE.spring);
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
      const jumped = Math.abs(sy - lastY.current) > vh * 1.25;
      lastY.current = sy;
      const s = focused.current
        ? { opacity: 1, enter: 1 }
        : fadeState({ top: g.top, height: g.height, delay, exit, scrollY: sy, viewportH: vh, maxScroll: g.maxScroll });
      target.set(s.opacity);
      const hard = snap === true || jumped;
      if (hard) opacity.jump(s.opacity);
      if (lift) {
        const ny = SCROLL_FADE.lift * (1 - s.enter) * (1 - s.enter); // ease-out: lands with zero speed
        yTarget.set(ny);
        if (hard) y.jump(ny);
      }
    },
    [scrollY, delay, exit, lift, target, opacity, yTarget, y],
  );

  useMotionValueEvent(scrollY, "change", () => apply(false));

  useLayoutEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;

    // Layout position via the offsetParent chain: unaffected by any transform.
    const measure = () => {
      let top = 0;
      for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
      geo.current = {
        top,
        height: el.offsetHeight,
        maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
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
  }, [reduce, apply]);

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
      style={reduce ? style : lift ? { ...style, opacity, y } : { ...style, opacity }}
      onFocus={onFocus}
      onBlur={onBlur}
      {...rest}
    >
      {children}
    </Tag>
  );
}

// ---- section pieces ---------------------------------------------------------
const TONES = {
  about:
    "radial-gradient(48rem 30rem at 100% 8%, rgba(29,74,53,0.12), transparent 62%), radial-gradient(30rem 22rem at 0% 92%, rgba(242,70,46,0.05), transparent 65%)",
  projects:
    "radial-gradient(44rem 30rem at 0% 12%, rgba(29,74,53,0.11), transparent 62%), radial-gradient(40rem 28rem at 100% 85%, rgba(242,70,46,0.055), transparent 65%)",
  experience:
    "radial-gradient(46rem 32rem at 0% 55%, rgba(29,74,53,0.12), transparent 62%), radial-gradient(28rem 20rem at 100% 10%, rgba(242,70,46,0.045), transparent 65%)",
  certifications:
    "radial-gradient(60rem 30rem at 50% 40%, rgba(29,74,53,0.11), transparent 64%), radial-gradient(28rem 20rem at 92% 100%, rgba(242,70,46,0.05), transparent 65%)",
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
          className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-forest/80"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-tomato" aria-hidden="true" />
          {eyebrow}
        </ScrollFade>
      )}
      {title && (
        <ScrollFade
          as="h2"
          delay={36}
          className="text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.025em] text-forest sm:text-5xl"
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
