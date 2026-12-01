import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";

/* ------------------------------------------------------------------ *
 * Scroll-driven reveal system
 *
 *  <SmoothScrollProvider>   one lightly-damped copy of scrollY for the whole page
 *  <ScrollFade>             opacity + translateY + scale for ONE content group
 *  <SectionHeader>          eyebrow and heading as two independent groups
 *  <ScrollReveal>           section shell (ambient light + header)
 *
 * Every value is a pure function of (element geometry, scroll position), so scrolling back
 * reverses it exactly. Nothing is stored in React state while scrolling.
 * ------------------------------------------------------------------ */

// ---- tuning -----------------------------------------------------------------
export const SCROLL_MOTION = {
  navInset: 72, // px covered by the fixed navbar. The exit fade finishes here.
  enterBand: [180, 280], // px of scroll over which an element fades/slides in (min, max)
  exitBand: [180, 240], // px of remaining visible height over which it fades out
  enterY: [32, 42], // px of upward travel on entry (small phones, desktop)
  exitY: 15, // px of upward drift on exit
  enterScale: 0.96,
  exitScale: 0.97,
  // Light damping on scrollY so stepped mouse-wheel input still looks continuous.
  spring: { type: "spring", stiffness: 1000, damping: 63, mass: 1, restDelta: 0.4, restSpeed: 0.4 },
};

// Minimum scroll distance left for an entry that would otherwise start at the very end of the page.
const MIN_END_RANGE = 120;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (v) => clamp(v, 0, 1);
const ease = (t) => t * t * (3 - 2 * t);

// ---- shared smoothed scroll -------------------------------------------------
const SmoothCtx = createContext(null);

export function SmoothScrollProvider({ children }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  // Starts at 0 and syncs after the first commit. Reading window.scrollY during render forces a
  // layout while React is still mounting a short document, which makes the browser abandon
  // restoring the saved scroll position on reload.
  const smooth = useMotionValue(0);
  const ctl = useRef(null);

  useLayoutEffect(() => {
    smooth.set(window.scrollY);
  }, [smooth]);

  useMotionValueEvent(scrollY, "change", (v) => {
    ctl.current?.stop();
    // Large jumps (anchor links, scroll restoration, reloads) snap, so nothing flashes through
    // intermediate states. Normal scrolling is followed by a short critically-damped spring.
    if (reduce || Math.abs(v - smooth.get()) > window.innerHeight * 1.25) {
      smooth.set(v);
      return;
    }
    ctl.current = animate(smooth, v, SCROLL_MOTION.spring);
  });

  useEffect(() => () => ctl.current?.stop(), []);
  return <SmoothCtx.Provider value={smooth}>{children}</SmoothCtx.Provider>;
}

// ---- one animated content group ---------------------------------------------
/**
 * @param delay  extra px of scroll before this element starts entering. Gives grouped items a
 *               spatial stagger that stays reversible (unlike a timed delay).
 * @param exit   set false for content at the very end of the page (footer). It still reveals on
 *               the way in but never fades out, so it stays visible when the page cannot scroll further.
 *
 * Do not nest ScrollFade inside ScrollFade: opacities would multiply.
 */
export function ScrollFade({ as = "div", className = "", children, delay = 0, exit = true, style, ...rest }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const geo = useRef({ top: 0, height: 0, maxScroll: 0, ready: false });
  const focused = useRef(false);
  const opacity = useMotionValue(1);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const smooth = useContext(SmoothCtx);
  const { scrollY } = useScroll();
  const source = smooth ?? scrollY;
  const Tag = motion[as];

  const apply = useCallback(() => {
    const g = geo.current;
    if (!g.ready) return;
    if (focused.current) {
      opacity.set(1);
      y.set(0);
      scale.set(1);
      return;
    }
    const M = SCROLL_MOTION;
    const vh = window.innerHeight;
    let sy = source.get();
    if (g.maxScroll - sy < 2) sy = g.maxScroll; // the damped value stops a hair short of the true bottom
    // Short viewports (landscape phones) get proportionally shorter bands so the reading area
    // between the two fade zones never disappears.
    const f = clamp(vh / 700, 0.55, 1);
    const enterBand = clamp(vh * 0.28, M.enterBand[0] * f, M.enterBand[1]);
    const exitBand = clamp(vh * 0.24, M.exitBand[0] * f, M.exitBand[1]);
    const enterY = vh < 700 ? M.enterY[0] : M.enterY[1];

    // ENTER: starts the moment the element's top edge reaches the viewport bottom (+delay).
    // Content near the end of the page cannot scroll any higher, so its start is pulled back
    // to leave at least MIN_END_RANGE px of scroll to finish in. It always ends at 1.
    const s0 = Math.min(g.top - vh + delay, g.maxScroll - MIN_END_RANGE);
    const s1 = Math.min(s0 + enterBand, g.maxScroll);
    const enter = clamp01((sy - s0) / Math.max(1, s1 - s0));

    // EXIT: how much of the element is still visible below the navbar, relative to the band.
    // 1 while the element sits in the reading area, 0 once it is behind the navbar.
    const keep = exit ? clamp01((g.top + g.height - sy - M.navInset) / exitBand) : 1;

    const e = ease(enter);
    const k = ease(keep);
    opacity.set(e * k);
    y.set((1 - e) * enterY - (1 - k) * M.exitY);
    scale.set((M.enterScale + (1 - M.enterScale) * e) * (M.exitScale + (1 - M.exitScale) * k));
  }, [source, delay, exit, opacity, y, scale]);

  useMotionValueEvent(source, "change", apply);

  useLayoutEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;

    // Layout position via the offsetParent chain: unaffected by our own transform.
    const measure = () => {
      let top = 0;
      for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
      geo.current = {
        top,
        height: el.offsetHeight,
        maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
        ready: true,
      };
      apply();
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
      data-scroll-fade=""
      className={className}
      style={reduce ? style : { ...style, opacity, y, scale }}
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
