import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { experience, techLogos } from "../data/portfolioData";

/* ------------------------------------------------------------------ *
 *  Client engagements (the Experience tab of Selected Work): a coverflow of project banners.
 *
 *  Layers, outermost first, each with one job so their transforms never fight:
 *   1. Work.jsx       scroll-linked opacity and lift (<ScrollFade>, header and content as one
 *                     group) and the tab switch fade
 *   2. slide wrapper  coverflow position: x, scale, rotateY, opacity, brightness
 *   3. <Banner>       cursor tilt and light, active slide only, off while the case study is open
 *  Each banner carries its own details overlay (problem, solution, stack), opened by a click or
 *  tap and closed with the X or Escape. Switching project closes it. With one engagement there is
 *  no carousel chrome at all.
 * ------------------------------------------------------------------ */

// Damping ratio = damping / (2 * sqrt(stiffness * mass)). Both are just above 1: no overshoot.
const SLIDE_SPRING = { type: "spring", stiffness: 170, damping: 26, mass: 0.9 }; // ratio 1.05
const TILT_SPRING = { stiffness: 150, damping: 22, mass: 0.7 }; // ratio 1.07
const SWIPE_PX = 48;

// Case study overlay timing (seconds). See <Details> for the full sequence.
const SLIDE_EASE = [0.25, 0.65, 0.25, 1]; // opening slide: a long, even glide that settles without overshoot
const CLOSE_EASE = [0.65, 0, 0.35, 1]; // closing slide: eases out of rest and into the bottom edge
const SLIDE_IN_S = 1.4; // panel translateY 100% -> 0
const SLIDE_OUT_S = 1.1; // and back down
const BANNER_IN_S = 1.4; // banner darkens, blurs and scales 1 -> 1.035, in step with the slide
const BANNER_OUT_S = 1.1;
const GROUP_FIRST_S = 0.2; // first content group starts while the panel is still low...
const GROUP_STAGGER_S = 0.1; // ...each next one this much later (5 groups)
const GROUP_IN_S = 0.9; // each group: opacity 0 -> 1, translateY 20px -> 0
const GROUP_RISE_PX = 20;
const CONTENT_OUT_S = 0.5; // closing: content fades while the panel slides away
const CAPTION_S = 0.6; // the banner's own caption fades out and back in
const OPEN_SCALE = 1.035;
const OPEN_FILTER = "blur(12px) brightness(0.42) saturate(0.85)";
const REST_FILTER = "blur(0px) brightness(1) saturate(1)";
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

// Touch screens have no hover cursor, so they get a visible "View project" pill instead.
function TouchHint() {
  return (
    <span
      aria-hidden="true"
      className="hidden items-center gap-1.5 rounded-full border border-accent/35 bg-canvas/60 px-3 py-1 text-xs font-medium text-accent backdrop-blur-md [@media(hover:none)]:inline-flex"
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
      View project
    </span>
  );
}

// Small uppercase label used across the case study.
const Eyebrow = ({ as: Tag = "p", className = "", children }) => (
  <Tag className={`text-[0.625rem] font-semibold uppercase leading-none tracking-[0.2em] @[44rem]:text-[0.6875rem] ${className}`}>{children}</Tag>
);

// One technology tile: logo and name on a small, square-cornered tile. Every tile has the same height and
// the same 16px logo slot, so the row lines up whether or not the technology has a local logo
// (shadcn/ui has none; it gets a small accent mark in the same slot).
function TechTile({ name }) {
  const logo = LOGOS.get(name);
  return (
    <li className="inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 text-[0.75rem] leading-none text-ink/80 transition-[background-color,border-color,color,filter] duration-300 ease-out hover:border-white/[0.16] hover:bg-white/[0.07] hover:text-ink hover:brightness-110 motion-reduce:transition-none">
      <span className="grid h-4 w-4 shrink-0 place-items-center" aria-hidden="true">
        {logo ? (
          <img
            src={logo.src}
            alt=""
            width={logo.width}
            height={logo.height}
            loading="lazy"
            decoding="async"
            className={`h-4 w-4 object-contain ${logo.invert ? "invert" : ""}`}
            style={logo.scale ? { scale: String(logo.scale) } : undefined}
          />
        ) : (
          <span className="h-1.5 w-1.5 rounded-full bg-accent/80" />
        )}
      </span>
      {name}
    </li>
  );
}

/**
 * Problem or solution panel. A large, faint number sits in the top-right corner; the label, heading
 * and text read top to bottom. The solution panel carries a faint cyan wash and border.
 */
function StoryPanel({ n, label, title, children, accent = false }) {
  return (
    <div
      data-panel=""
      className={`relative overflow-hidden rounded-lg border p-3.5 @[44rem]:p-4 @[48rem]:p-5 @[54rem]:p-6 ${
        accent
          ? "border-accent/20 bg-[linear-gradient(140deg,rgba(97,217,233,0.085),rgba(97,217,233,0.015)_55%,rgba(255,255,255,0.01))]"
          : "border-white/[0.08] bg-white/[0.025]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-3 top-1 select-none text-[2.75rem] font-semibold leading-none tracking-[-0.04em] @[54rem]:right-4 @[54rem]:text-[3.5rem] ${
          accent ? "text-accent/[0.13]" : "text-white/[0.06]"
        }`}
      >
        {n}
      </span>
      <Eyebrow className={accent ? "text-accent/80" : "text-ink/50"}>{label}</Eyebrow>
      <h4 className="mt-2 pr-12 text-[0.9375rem] font-semibold leading-tight tracking-[-0.01em] text-ink @[54rem]:mt-2.5 @[54rem]:text-[1.125rem]">{title}</h4>
      <p className="mt-2 text-[0.8125rem] leading-[1.55] text-ink/75 @[48rem]:mt-2.5 @[48rem]:text-[0.875rem] @[48rem]:leading-[1.6] @[54rem]:mt-3 @[54rem]:text-[0.9rem] @[54rem]:leading-[1.65]">{children}</p>
    </div>
  );
}

/**
 * The case study overlay: a dark glass panel that slides up from below the banner's bottom edge,
 * clipped by the card's rounded corners, while the banner behind it darkens, blurs and scales
 * (the image animation lives in <Banner>, on the same clock).
 *
 * Opening:
 *   0.00 s  panel translateY 100% -> 0 over 1.4 s, cubic-bezier(0.25, 0.65, 0.25, 1)
 *           banner 1 -> 1.035, blur 0 -> 12px, brightness 1 -> 0.42, same 1.4 s and curve
 *   0.20 s  label and title       0.30 s  client and status     0.40 s  problem
 *   0.50 s  solution              0.60 s  technology stack
 *           each group: opacity 0 -> 1 and translateY 20px -> 0 over 0.9 s, so the last one lands at 1.5 s
 * Closing (1.1 s): the content fades out in 0.5 s while the panel slides back down and the banner
 * returns, both 1.1 s with an ease-in-out curve. AnimatePresence keeps the panel mounted until it is
 * gone; a closing panel no longer catches clicks, so a quick re-open simply reverses it from where it is.
 *
 * Sizing follows the card width (container queries), so the case study fits inside the banner on
 * desktop. Narrow cards (phones, 1280x720 screens) scroll inside the panel; the close button stays put.
 */
function Details({ item, number, id, closeRef, onClose }) {
  const reduce = useReducedMotion();
  const present = useIsPresent();
  const [scrolled, setScrolled] = useState(false);

  const panel = reduce
    ? {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { duration: 0.25, when: "beforeChildren" } },
        exit: { opacity: 0, transition: { duration: 0.2 } },
      }
    : {
        hidden: { y: "100%" },
        show: {
          y: "0%",
          transition: { duration: SLIDE_IN_S, ease: SLIDE_EASE, delayChildren: GROUP_FIRST_S, staggerChildren: GROUP_STAGGER_S },
        },
        exit: { y: "100%", transition: { duration: SLIDE_OUT_S, ease: CLOSE_EASE } },
      };
  const group = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.15 } } }
    : {
        hidden: { opacity: 0, y: GROUP_RISE_PX },
        show: { opacity: 1, y: 0, transition: { duration: GROUP_IN_S, ease: SLIDE_EASE } },
        exit: { opacity: 0, transition: { duration: CONTENT_OUT_S, ease: CLOSE_EASE } },
      };

  const caseNo = String(number).padStart(3, "0");
  // Split the name so the final period can carry the accent ("Halili PMS.").
  const name = item.name.replace(/\.$/, "");

  return (
    <motion.div
      id={id}
      data-details=""
      role="region"
      aria-label={`${item.name} case study`}
      variants={panel}
      initial="hidden"
      animate="show"
      exit="exit"
      // While it slides away it lets clicks through to the banner underneath.
      style={{ pointerEvents: present ? "auto" : "none" }}
      className="@container absolute inset-0 z-20 bg-[rgba(5,6,9,0.8)] [border-radius:inherit] will-change-transform"
    >
      {/* Leading edge of the sliding panel: a hairline that catches a little cyan in the middle. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(244,244,245,0.16)_20%,rgba(97,217,233,0.45)_50%,rgba(244,244,245,0.16)_80%,transparent)]"
      />
      {/* Close button: on the non-scrolling layer, level with the title block, in reach while the content scrolls.
          Its hit area is 44px; the visible circle is 36px. */}
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close case study"
        data-cursor="Close"
        className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/[0.14] bg-canvas/80 text-ink/85 transition-colors duration-300 before:absolute before:-inset-1 before:content-[''] hover:border-accent/50 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent @[44rem]:right-4 @[44rem]:top-4 @[54rem]:right-6 @[54rem]:top-6"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {/* Once scrolled (narrow cards), the top edge fades so text passes softly under the close button. */}
      <div
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
        className={`h-full overflow-y-auto overscroll-contain [border-radius:inherit] [scrollbar-width:thin] ${scrolled ? "[mask-image:linear-gradient(to_bottom,transparent_0.5rem,#000_4rem)]" : ""}`}
      >
        <div className="flex flex-col gap-3 p-4 @[44rem]:gap-3.5 @[44rem]:p-5 @[48rem]:gap-4 @[54rem]:gap-5 @[54rem]:p-7">
          {/* 1. Label and title */}
          <motion.div data-g="" variants={group} className="pr-12">
            <Eyebrow className="text-ink/50">
              Case study <span className="text-accent/80">/ {caseNo}</span>
            </Eyebrow>
            <p data-title="" className="mt-2 text-[1.5rem] font-bold leading-none tracking-[-0.035em] text-ink @[44rem]:text-[1.75rem] @[48rem]:text-[2rem] @[54rem]:mt-3 @[54rem]:text-[2.375rem]">
              {name}
              <span className="text-accent">.</span>
            </p>
          </motion.div>

          {/* 2. Client, year and status */}
          <motion.div data-g="" variants={group} className="-mt-0.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[0.75rem] @[54rem]:text-[0.8125rem]">
            <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">Client</dt>
                <dd className="font-medium text-ink">{item.client}</dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">Year</dt>
                <dd className="font-medium tabular-nums text-ink">{item.year}</dd>
              </div>
            </dl>
            <p className="inline-flex items-center gap-2 font-medium text-accent">
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="absolute inset-0 rounded-full bg-accent/50 blur-[3px]" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              {item.status}
            </p>
          </motion.div>

          {/* 3 and 4. Problem and solution: equal panels side by side once the card is wide enough */}
          <div className="grid gap-2.5 @[36rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @[44rem]:gap-3 @[54rem]:gap-4">
            <motion.div data-g="" variants={group} className="grid">
              <StoryPanel n="01" label="The challenge" title={item.problemTitle}>
                {item.problem}
              </StoryPanel>
            </motion.div>
            <motion.div data-g="" variants={group} className="grid">
              <StoryPanel n="02" label="The solution" title={item.solutionTitle} accent>
                {item.solution}
              </StoryPanel>
            </motion.div>
          </div>

          {/* 5. Technology stack */}
          <motion.div data-g="" variants={group} className="border-t border-white/[0.07] pt-3 @[54rem]:pt-4">
            <Eyebrow as="h4" className="text-ink/50">
              Technology stack
            </Eyebrow>
            <ul className="mt-2.5 flex flex-wrap gap-1.5 @[54rem]:mt-3 @[54rem]:gap-2">
              {item.stack.map((t) => (
                <TechTile key={t} name={t} />
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * The banner card. The whole card is one button that opens the details. While it is the selected
 * slide, closed, and the pointer is a mouse, it leans up to 4 degrees toward the cursor and a soft
 * light follows the cursor. The cursor shows "View".
 */
function Banner({ item, number, active, eager, open, onOpen, onClose }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const rx = useSpring(0, TILT_SPRING);
  const ry = useSpring(0, TILT_SPRING);
  const mx = useMotionValue(50);
  const my = useMotionValue(30);
  const glow = useSpring(0, TILT_SPRING);
  const sheen = useMotionTemplate`radial-gradient(36rem circle at ${mx}% ${my}%, rgba(255,255,255,0.09), transparent 60%)`;
  const tilt = active && !reduce && !open;
  const detailsId = `${item.id}-details`;

  const rest = useCallback(() => {
    rx.set(0);
    ry.set(0);
    glow.set(0);
  }, [rx, ry, glow]);

  // Back to rest when the slide stops being the selected one or the details open.
  useEffect(() => {
    if (!tilt) rest();
  }, [tilt, rest]);

  // Opening moves focus to the close button (no scroll jump).
  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Closing returns focus to the banner, but only if focus was inside the details.
  const close = useCallback(() => {
    const inside = document.activeElement?.closest?.("[data-details]");
    onClose();
    if (inside) triggerRef.current?.focus({ preventScroll: true });
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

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
  const onLeave = rest;

  // Closing: the caption waits until the case-study text has faded, so the two never overlap.
  const fade = reduce
    ? { duration: 0.2 }
    : open
      ? { duration: CAPTION_S, ease: SLIDE_EASE }
      : { duration: CAPTION_S - 0.1, delay: CONTENT_OUT_S + 0.05, ease: CLOSE_EASE };
  // Open scales 1 -> 1.035 (it also keeps the blurred edges inside the card). Hover tilts but does not zoom,
  // so the opening zoom always starts from 1.
  const zoom = reduce ? 1 : open ? OPEN_SCALE : 1;
  const imageTransition = { duration: reduce ? 0.2 : open ? BANNER_IN_S : BANNER_OUT_S, ease: open ? SLIDE_EASE : CLOSE_EASE };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 1400 }}
    >
      <figure className="relative overflow-hidden rounded-[1.25rem] border border-ink/10 bg-panel shadow-[0_40px_80px_-40px_rgba(0,0,0,0.95),0_30px_70px_-50px_rgba(97,217,233,0.35)] sm:rounded-[1.75rem]">
        <div className="relative overflow-hidden" style={{ aspectRatio: `${item.banner.width} / ${item.banner.height}` }}>
          {/* Open: the image dims and blurs; the slight zoom keeps the blurred edges inside the card. */}
          <motion.img
            src={item.banner.src}
            alt={item.banner.alt}
            width={item.banner.width}
            height={item.banner.height}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            draggable="false"
            initial={false}
            animate={{
              scale: zoom,
              filter: open ? OPEN_FILTER : REST_FILTER,
            }}
            transition={imageTransition}
            className="absolute inset-0 h-full w-full object-contain"
          />
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: sheen, opacity: glow }} />
        </div>

        {/* Default state: title, subtitle, role, year and type. Fades out while the details are open. */}
        <motion.div initial={false} animate={{ opacity: open ? 0 : 1 }} transition={fade} aria-hidden={open || undefined}>
          {/* Year and type sit in the top-right corner, over the plant and away from the logo and screens.
              On phones that corner overlaps the banner's own title, so they move into the caption. */}
          <div className="absolute right-5 top-5 hidden gap-2 sm:flex">
            <Chip>{item.year}</Chip>
            <Chip>{item.type}</Chip>
          </div>
          {/* Bottom gradient for the title. On phones the banner is too small to carry text, so the title moves below it. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[36%] bg-[linear-gradient(to_top,rgba(5,6,9,0.94)_0%,rgba(5,6,9,0.78)_42%,rgba(5,6,9,0.32)_74%,transparent)] sm:block" />
          <div className="flex flex-col gap-1 px-4 py-3.5 sm:absolute sm:inset-x-0 sm:bottom-0 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:px-7 sm:pb-6">
            <div>
              <h3 className="text-xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-2xl lg:text-[1.75rem]">{item.name}</h3>
              <p className="mt-0.5 text-sm text-ink/70">{item.fullName}</p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <p className="text-sm font-medium text-accent sm:text-right">{item.role}</p>
              <div className="hidden sm:block">
                <TouchHint />
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 sm:hidden">
              <div className="flex gap-1.5">
                <Chip>{item.year}</Chip>
                <Chip>{item.type}</Chip>
              </div>
              <TouchHint />
            </div>
          </div>
        </motion.div>

        {/* The whole card opens the details. Only the selected slide's card is focusable and clickable;
            a neighbour's click goes to its slide wrapper, which selects it. */}
        <button
          ref={triggerRef}
          type="button"
          onClick={onOpen}
          tabIndex={active && !open ? 0 : -1}
          aria-expanded={open}
          aria-controls={open ? detailsId : undefined}
          aria-label={`View project details: ${item.name}`}
          data-cursor="View"
          className={`absolute inset-0 z-10 [border-radius:inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${active && !open ? "" : "pointer-events-none"}`}
        />

        <AnimatePresence>
          {open && <Details key="details" item={item} number={number} id={detailsId} closeRef={closeRef} onClose={close} />}
        </AnimatePresence>
      </figure>
    </motion.div>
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

/** Counter and, with more than one engagement, previous and next buttons. Shown in the Selected Work header. */
export function ExperienceControls({ index, go }) {
  const count = experience.length;
  const multi = count > 1;
  if (!count) return null;
  return (
    <div className="flex items-center gap-4">
      <p className="text-sm font-medium tabular-nums tracking-[0.08em] text-ink/70" aria-live={multi ? "polite" : undefined}>
        <span className="text-ink">{pad(index + 1)}</span> / {pad(count)}
      </p>
      {multi && (
        <div className="flex gap-2">
          <Arrow dir={-1} onClick={() => go(index - 1)} disabled={index === 0} />
          <Arrow dir={1} onClick={() => go(index + 1)} disabled={index === count - 1} />
        </div>
      )}
    </div>
  );
}

export const experienceCount = experience.length;

/**
 * The coverflow of client engagements (Experience tab). `index` and `go` come from Selected Work, so
 * the header controls, the keyboard, swipes and clicks on a neighbour all drive the same selection.
 */
export default function ExperienceShowcase({ index, go }) {
  const reduce = useReducedMotion();
  const items = experience;
  const count = items.length;
  const multi = count > 1;
  // One details overlay at a time. It belongs to the slide that was selected when it opened, so any
  // change of selection closes it without an effect.
  const [open, setOpen] = useState(null); // { id, index }
  const openId = open && open.index === index ? open.id : null;
  const closeDetails = useCallback(() => setOpen(null), []);
  const swipe = useRef(null);

  const onKeyDown = (e) => {
    if (e.target.closest?.("[data-details]")) return; // keys inside the details belong to the details
    if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(count - 1);
    else return;
    e.preventDefault();
  };

  // Touch and pen swipe. A mouse tilts the banner instead; a swipe inside the details scrolls them.
  const onPointerDown = (e) => {
    swipe.current = e.pointerType !== "mouse" && !e.target.closest?.("[data-details]") ? { x: e.clientX, y: e.clientY } : null;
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
            <Banner
              item={item}
              number={i + 1}
              active={isActive}
              eager={Math.abs(offset) <= 1}
              open={openId === item.id}
              onOpen={() => setOpen({ id: item.id, index: i })}
              onClose={closeDetails}
            />
          </motion.div>
        );
      })}
    </div>
  );
}