import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { Ambient, ScrollFade } from "./ScrollReveal";
import { experience, techLogos } from "../data/portfolioData";

/* ------------------------------------------------------------------ *
 *  Client engagements: a coverflow of project banners.
 *
 *  Layers, outermost first, each with one job so their transforms never fight:
 *   1. <ScrollFade>   scroll-linked opacity and lift (shared with the rest of the site)
 *   2. slide wrapper  coverflow position: x, scale, rotateY, opacity, brightness
 *   3. <Banner>       cursor tilt and light, active slide only
 *  The details (problem, solution, stack) live outside the coverflow, so they stay still and
 *  readable while the banner tilts. With one engagement there is no carousel chrome at all.
 * ------------------------------------------------------------------ */

// Damping ratio = damping / (2 * sqrt(stiffness * mass)). Both are just above 1: no overshoot.
const SLIDE_SPRING = { type: "spring", stiffness: 170, damping: 26, mass: 0.9 }; // ratio 1.05
const TILT_SPRING = { stiffness: 150, damping: 22, mass: 0.7 }; // ratio 1.07
const SWIPE_PX = 48;

const LOGOS = new Map(techLogos.map((l) => [l.name, l]));
const pad = (n) => String(n).padStart(2, "0");

// Where a slide sits relative to the selected one. Only the neighbours are visible.
function pose(offset) {
  const d = Math.abs(offset);
  const s = Math.sign(offset);
  if (d === 0) return { x: "0%", scale: 1, rotateY: 0, opacity: 1, filter: "brightness(1)" };
  if (d === 1) return { x: `${s * 60}%`, scale: 0.78, rotateY: -s * 32, opacity: 0.6, filter: "brightness(0.45)" };
  return { x: `${s * 100}%`, scale: 0.6, rotateY: -s * 40, opacity: 0, filter: "brightness(0.3)" };
}

function Chip({ children }) {
  return (
    <span className="rounded-full border border-ink/15 bg-canvas/55 px-2.5 py-1 text-[0.7rem] font-medium tracking-wide text-ink/90 backdrop-blur-md sm:px-3 sm:text-xs">
      {children}
    </span>
  );
}

/**
 * The banner card. While it is the selected slide and the pointer is a mouse, it leans up to
 * 4 degrees toward the cursor and a soft light follows the cursor. It returns to rest on leave
 * or when another slide is selected.
 */
function Banner({ item, active, eager }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const rx = useSpring(0, TILT_SPRING);
  const ry = useSpring(0, TILT_SPRING);
  const mx = useMotionValue(50);
  const my = useMotionValue(30);
  const glow = useSpring(0, TILT_SPRING);
  const sheen = useMotionTemplate`radial-gradient(36rem circle at ${mx}% ${my}%, rgba(255,255,255,0.09), transparent 60%)`;
  const tilt = active && !reduce;

  const rest = useCallback(() => {
    rx.set(0);
    ry.set(0);
    glow.set(0);
  }, [rx, ry, glow]);

  useEffect(() => {
    if (!active) rest();
  }, [active, rest]);

  const onMove = (e) => {
    if (!tilt || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ry.set((x - 0.5) * 8);
    rx.set((0.5 - y) * 6);
    mx.set(x * 100);
    my.set(y * 100);
    glow.set(1);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={rest}
      style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 1400 }}
    >
      <figure className="relative overflow-hidden rounded-[1.25rem] border border-ink/10 bg-panel shadow-[0_40px_80px_-40px_rgba(0,0,0,0.95),0_30px_70px_-50px_rgba(97,217,233,0.35)] sm:rounded-[1.75rem]">
        <div className="relative" style={{ aspectRatio: `${item.banner.width} / ${item.banner.height}` }}>
          <img
            src={item.banner.src}
            alt={item.banner.alt}
            width={item.banner.width}
            height={item.banner.height}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            draggable="false"
            className="absolute inset-0 h-full w-full object-contain"
          />
          {/* Year and type sit in the top-right corner, over the plant and away from the logo and screens.\r
              On phones that corner overlaps the banner's own title, so they move into the caption. */}
          <div className="absolute right-5 top-5 hidden gap-2 sm:flex">
            <Chip>{item.year}</Chip>
            <Chip>{item.type}</Chip>
          </div>
          {/* Bottom gradient for the title. On phones the banner is too small to carry text, so the title moves below it. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[36%] bg-[linear-gradient(to_top,rgba(5,6,9,0.94)_0%,rgba(5,6,9,0.78)_42%,rgba(5,6,9,0.32)_74%,transparent)] sm:block" />
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: sheen, opacity: glow }} />
        </div>
        <figcaption className="flex flex-col gap-1 px-4 py-3.5 sm:absolute sm:inset-x-0 sm:bottom-0 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:px-7 sm:pb-6">
          <div>
            <h3 className="text-xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-2xl lg:text-[1.75rem]">{item.name}</h3>
            <p className="mt-0.5 text-sm text-ink/70">{item.fullName}</p>
          </div>
          <p className="text-sm font-medium text-accent sm:text-right">{item.role}</p>
          <div className="mt-2 flex gap-1.5 sm:hidden">
            <Chip>{item.year}</Chip>
            <Chip>{item.type}</Chip>
          </div>
        </figcaption>
      </figure>
    </motion.div>
  );
}

function Details({ item }) {
  return (
    <div className="rounded-[1.25rem] border border-ink/10 bg-ink/[0.025] p-5 backdrop-blur-md sm:rounded-[1.75rem] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-ink/10 pb-5">
        <p className="text-sm text-muted">
          Client <span className="ml-2 text-base font-medium text-ink">{item.client}</span>
        </p>
        <p className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.07] px-3 py-1 text-xs font-medium text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
          {item.status}
        </p>
      </div>

      <div className="grid gap-7 py-6 md:grid-cols-2 md:gap-10 md:py-7">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/60">
            <span className="text-accent">01</span> / Problem
          </h4>
          <p className="mt-3 max-w-[60ch] leading-[1.7] text-ink/80">{item.problem}</p>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/60">
            <span className="text-accent">02</span> / Solution
          </h4>
          <p className="mt-3 max-w-[60ch] leading-[1.7] text-ink/80">{item.solution}</p>
        </div>
      </div>

      <div className="border-t border-ink/10 pt-5">
        <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/60">Technology stack</h4>
        <ul className="mt-3.5 flex flex-wrap gap-2">
          {item.stack.map((name) => {
            const logo = LOGOS.get(name);
            return (
              <li
                key={name}
                className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-ink/[0.04] px-3 py-1.5 text-sm text-ink/85"
              >
                {logo ? (
                  <img
                    src={logo.src}
                    alt=""
                    width={logo.width}
                    height={logo.height}
                    loading="lazy"
                    decoding="async"
                    className={`h-4 w-4 object-contain ${logo.invert ? "invert" : ""}`}
                  />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-accent/70" aria-hidden="true" />
                )}
                {name}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Arrow({ dir, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? "Previous engagement" : "Next engagement"}
      className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 bg-ink/[0.03] text-ink/85 backdrop-blur-md transition-colors duration-300 hover:border-accent/50 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-30"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={dir < 0 ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
      </svg>
    </button>
  );
}

export default function Experience() {
  const reduce = useReducedMotion();
  const items = experience;
  const count = items.length;
  const multi = count > 1;
  const [index, setIndex] = useState(0);
  const swipe = useRef(null);
  const active = items[index];

  const go = useCallback((i) => setIndex(Math.max(0, Math.min(count - 1, i))), [count]);

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(count - 1);
    else return;
    e.preventDefault();
  };

  // Touch and pen swipe. A mouse tilts the banner instead.
  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(index + (dx < 0 ? 1 : -1));
  };

  if (!count) return null;

  return (
    <section id="experience" className="relative isolate overflow-x-clip px-5 py-24 sm:px-10 md:py-32 lg:px-16">
      <Ambient tone="experience" />
      <div className="mx-auto w-full max-w-[62rem] lg:w-[74%]">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-14">
          <div>
            <ScrollFade
              as="p"
              className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
              Experience
            </ScrollFade>
            <ScrollFade as="h2" delay={36} className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-6xl">
              Client engagements.
            </ScrollFade>
            <ScrollFade as="p" delay={60} className="mt-5 max-w-md leading-[1.7] text-muted">
              Real business challenges. Practical digital solutions.
            </ScrollFade>
          </div>
          <ScrollFade delay={72} className="flex items-center gap-4">
            <p className="text-sm font-medium tabular-nums tracking-[0.08em] text-ink/70" aria-live={multi ? "polite" : undefined}>
              <span className="text-ink">{pad(index + 1)}</span> / {pad(count)}
            </p>
            {multi && (
              <div className="flex gap-2">
                <Arrow dir={-1} onClick={() => go(index - 1)} disabled={index === 0} />
                <Arrow dir={1} onClick={() => go(index + 1)} disabled={index === count - 1} />
              </div>
            )}
          </ScrollFade>
        </header>

        <ScrollFade lift delay={24}>
          <div
            role={multi ? "region" : undefined}
            aria-roledescription={multi ? "carousel" : undefined}
            aria-label={multi ? "Client engagements" : undefined}
            tabIndex={multi ? 0 : undefined}
            onKeyDown={multi ? onKeyDown : undefined}
            onPointerDown={multi ? onPointerDown : undefined}
            onPointerUp={multi ? onPointerUp : undefined}
            onPointerCancel={() => (swipe.current = null)}
            className="relative rounded-[1.75rem] [perspective:1800px] [touch-action:pan-y] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            {items.map((item, i) => {
              const offset = i - index;
              const isActive = offset === 0;
              const near = Math.abs(offset) === 1;
              return (
                <motion.div
                  key={item.id}
                  initial={false}
                  animate={pose(offset)}
                  transition={reduce ? { duration: 0 } : SLIDE_SPRING}
                  aria-hidden={isActive ? undefined : true}
                  data-cursor={near ? (offset < 0 ? "Prev" : "Next") : undefined}
                  onClick={near ? () => go(i) : undefined}
                  className={isActive ? "relative" : `absolute inset-x-0 top-0 ${near ? "" : "pointer-events-none"}`}
                  style={{ zIndex: 30 - Math.abs(offset) * 10 }}
                >
                  <Banner item={item} active={isActive} eager={Math.abs(offset) <= 1} />
                </motion.div>
              );
            })}
          </div>
        </ScrollFade>

        <ScrollFade lift delay={48} className="mt-6 sm:mt-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.id}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <Details item={active} />
            </motion.div>
          </AnimatePresence>
        </ScrollFade>
      </div>
    </section>
  );
}
