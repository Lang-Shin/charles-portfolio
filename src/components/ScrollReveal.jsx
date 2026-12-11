import { createContext, useContext, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

/* ------------------------------------------------------------------ *
 *  <ScrollFade>      one content group. When it enters the viewport it waits REVEAL.delay, then
 *                    fades from 0 to 1 over REVEAL.duration (with an optional small lift).
 *  <Stage n>         one piece of inner content in a staged group, revealed a beat after the group
 *  <SectionHeader>   eyebrow and heading as two independent groups
 *  <ScrollReveal>    section shell (ambient light + header)
 *
 * Each group reveals ONCE and then stays. There is no scroll-linked fading and no exit fade.
 *
 * Safety: content is only ever hidden by this component's own initial state. It is revealed when it
 * enters the viewport, when it receives keyboard focus, immediately if IntersectionObserver is
 * missing, and always under prefers-reduced-motion (then no hidden state is rendered at all).
 * ------------------------------------------------------------------ */

// ---- tuning -----------------------------------------------------------------
export const REVEAL = {
  delay: 1, // s between entering the viewport and the start of the fade
  duration: 1.2, // s of the fade
  ease: [0.22, 1, 0.36, 1], // cubic-bezier(0.22, 1, 0.36, 1)
  lift: 10, // px of upward travel for groups with `lift`
  innerLift: 8, // px for Stage content
  staggerPerUnit: 2.2, // ms of stagger per unit of a group's `delay` prop (a legacy px value)
  maxStagger: 300, // ms cap, so related groups never pile up a long wait
  stageStep: 0.12, // s between one Stage number and the next
  margin: "0px 0px -8% 0px", // a group counts as entered once it is 8% of the viewport above the bottom
};

const StageCtx = createContext(null);
const hasIO = () => typeof IntersectionObserver !== "undefined";

/**
 * @param delay   stagger hint for related groups, in the old unit (px). Converted to ms and capped.
 * @param lift    also rise a few px while fading in (true or a number; always REVEAL.lift)
 * @param stages  the group contains <Stage n> content that follows the group
 * `exit` and `step` are accepted for compatibility with existing call sites and ignored.
 *
 * Do not nest ScrollFade inside ScrollFade: opacities would multiply. Use <Stage> for inner content.
 */
export function ScrollFade({
  as = "div",
  className = "",
  children,
  delay = 0,
  lift = false,
  stages = false,
  exit, // eslint-disable-line no-unused-vars
  step, // eslint-disable-line no-unused-vars
  style,
  onFocus,
  ...rest
}) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: REVEAL.margin });
  const [forced, setForced] = useState(false); // keyboard focus inside: show it now
  const shown = reduce || seen || forced || !hasIO();
  const base = REVEAL.delay + Math.min(delay * REVEAL.staggerPerUnit, REVEAL.maxStagger) / 1000;
  const Tag = motion[as];

  const ctx = useMemo(() => ({ shown, base }), [shown, base]);

  if (reduce) {
    return (
      <Tag ref={ref} data-scroll-fade="" className={className} style={style} onFocus={onFocus} {...rest}>
        {children}
      </Tag>
    );
  }

  const y = lift ? REVEAL.lift : 0;
  return (
    <Tag
      ref={ref}
      data-scroll-fade=""
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: REVEAL.duration, ease: REVEAL.ease, delay: shown ? base : 0 }}
      onFocus={(e) => {
        setForced(true);
        onFocus?.(e);
      }}
      {...rest}
    >
      {stages ? <StageCtx.Provider value={ctx}>{children}</StageCtx.Provider> : children}
    </Tag>
  );
}

/**
 * One piece of inner content of a staged <ScrollFade>: 1 image, 2 title, 3 text and metadata,
 * 4 tags and actions. It fades in a beat after the group, in number order. Outside a staged group,
 * or with reduced motion, it is a plain element.
 * Put it on a wrapper (list, row, block), not on an element that has its own transform (hover lift).
 */
export function Stage({ as = "div", n = 1, className = "", children, style, ...rest }) {
  const ctx = useContext(StageCtx);
  const Tag = motion[as];
  if (!ctx) {
    return (
      <Tag data-stage={n} className={className} style={style} {...rest}>
        {children}
      </Tag>
    );
  }
  return (
    <Tag
      data-stage={n}
      className={className}
      style={style}
      initial={{ opacity: 0, y: REVEAL.innerLift }}
      animate={ctx.shown ? { opacity: 1, y: 0 } : { opacity: 0, y: REVEAL.innerLift }}
      transition={{ duration: REVEAL.duration, ease: REVEAL.ease, delay: ctx.shown ? ctx.base + n * REVEAL.stageStep : 0 }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

// ---- section pieces ---------------------------------------------------------
// One restrained light per section; the lighting reads as depth, not colour.
const TONES = {
  about: "radial-gradient(46rem 30rem at 100% 8%, rgba(97,217,233,0.04), transparent 62%)",
  skills: "radial-gradient(40rem 26rem at 0% 40%, rgba(244,244,245,0.025), transparent 65%)",
  projects: "radial-gradient(44rem 30rem at 0% 12%, rgba(97,217,233,0.035), transparent 62%)",
  experience: "radial-gradient(46rem 32rem at 0% 55%, rgba(244,244,245,0.025), transparent 62%)",
  credentials: "radial-gradient(60rem 30rem at 50% 40%, rgba(97,217,233,0.03), transparent 64%)",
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
          <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
          {eyebrow}
        </ScrollFade>
      )}
      {title && (
        <ScrollFade
          as="h2"
          delay={36}
          className="text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.025em] pb-[0.12em] text-ink sm:text-5xl"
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
    <section id={id} className={`relative isolate px-5 py-24 sm:px-10 md:py-32 lg:px-16 ${className}`}>
      <Ambient tone={tone ?? id} />
      <div className="mx-auto max-w-[88rem]">
        <SectionHeader eyebrow={eyebrow} title={title} />
        {children}
      </div>
    </section>
  );
}
