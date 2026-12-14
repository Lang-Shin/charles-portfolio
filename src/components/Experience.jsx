import { useCallback, useEffect, useId, useRef, useState } from "react";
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
 *   3. <Banner>       cursor tilt and light, active slide only, off while the details are open
 *  Each banner carries its own details overlay (problem, solution, stack), opened by a click or
 *  tap and closed with the X or Escape. Switching project closes it. With one engagement there is
 *  no carousel chrome at all.
 * ------------------------------------------------------------------ */

// Damping ratio = damping / (2 * sqrt(stiffness * mass)). Both are just above 1: no overshoot.
const SLIDE_SPRING = { type: "spring", stiffness: 170, damping: 26, mass: 0.9 }; // ratio 1.05
const TILT_SPRING = { stiffness: 150, damping: 22, mass: 0.7 }; // ratio 1.07
const SWIPE_PX = 48;

// Project details overlay timing (seconds). See <Details> for the full sequence.
const SLIDE_EASE = [0.22, 1, 0.36, 1]; // opening slide: cubic-bezier(0.22, 1, 0.36, 1), a long settle without overshoot
const CLOSE_EASE = [0.65, 0, 0.35, 1]; // closing slide: eases out of rest and into the bottom edge
const SLIDE_IN_S = 1.4; // panel translateY 100% -> 0
const SLIDE_OUT_S = 1.1; // and back down
const BANNER_IN_S = 1.4; // banner dims, softens and scales 1 -> 1.035, in step with the slide
const BANNER_OUT_S = 1.1;
// When each content group starts, measured from the start of the slide.
const AT = { title: 0.2, meta: 0.3, problem: 0.4, solution: 0.46, problemArt: 0.58, solutionArt: 0.64, stack: 0.7 };
const GROUP_IN_S = 0.8; // each group: opacity 0 -> 1, translateY 20px -> 0 (the last one lands at 1.5 s)
const GROUP_RISE_PX = 20;
const CONTENT_OUT_S = 0.5; // closing: content fades while the panel slides away
const CAPTION_S = 0.6; // the banner's own caption fades out and back in
const OPEN_SCALE = 1.035;
const OPEN_FILTER = "blur(8px) brightness(0.55) saturate(0.9)";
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

// Overlay palette. The overlay is a lit dark surface, a few steps above the page, so it reads clearly
// against the dimmed banner while staying inside the dark theme.
const C = {
  overlay: "#141820",
  problem: "#25232E",
  solution: "#192E30",
  tech: "#171D28",
  tile: "#242C39",
  lavender: "#C9BCE5",
  mint: "#83D5C7",
};

// Content groups rise and fade in; `custom` is the group's start time (see AT).
const RISE = {
  hidden: { opacity: 0, y: GROUP_RISE_PX },
  show: (delay = 0) => ({ opacity: 1, y: 0, transition: { duration: GROUP_IN_S, ease: SLIDE_EASE, delay } }),
  exit: { opacity: 0, transition: { duration: CONTENT_OUT_S, ease: CLOSE_EASE } },
};
// Illustrations pop in slightly after their panel.
const POP = {
  hidden: { opacity: 0, y: 10, scale: 0.86 },
  show: (delay = 0) => ({ opacity: 1, y: 0, scale: 1, transition: { duration: GROUP_IN_S, ease: SLIDE_EASE, delay } }),
  exit: { opacity: 0, transition: { duration: CONTENT_OUT_S, ease: CLOSE_EASE } },
};
// Reduced motion: short fades only, no movement.
const FADE = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

// Small uppercase label used across the overlay.
const Eyebrow = ({ as: Tag = "p", className = "", children }) => (
  <Tag className={`text-[0.625rem] font-semibold uppercase leading-none tracking-[0.2em] @[56rem]:text-[0.6875rem] ${className}`}>{children}</Tag>
);

// Four-point sparkle, centred on (x, y) with radius r.
const sparkle = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

/** Problem illustration: a stack of loose sheets, a lined notebook and a pencil mid-note. */
function NotebookArt() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 128 96" className="h-auto w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={`nb-${uid}`}>
          <stop offset="0" stopColor={C.lavender} stopOpacity="0.32" />
          <stop offset="1" stopColor={C.lavender} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="64" cy="52" rx="54" ry="40" fill={`url(#nb-${uid})`} />
      <g className="doodle-float">
        {/* loose sheets behind the notebook */}
        <rect x="28" y="22" width="52" height="62" rx="7" fill="#3A354D" transform="rotate(-12 54 53)" />
        <rect x="32" y="19" width="52" height="63" rx="7" fill="#4A4462" transform="rotate(-5 58 50)" />
        {/* notebook */}
        <g transform="rotate(3 65 49)">
          <rect x="38" y="16" width="54" height="66" rx="8" fill="#E3DBF2" />
          <path d="M50 22v54" stroke="#EFA9F4" strokeOpacity="0.7" strokeWidth="1.4" />
          {[32, 41, 50, 59, 68].map((y, i) => (
            <path key={y} d={`M55 ${y}h${[28, 22, 26, 16, 24][i]}`} stroke="#A99BCB" strokeWidth="2.4" strokeLinecap="round" />
          ))}
          {/* crossed-out tally on the third line: the records are getting hard to follow */}
          <path d="M81 46.5l6 7M87 46.5l-6 7" stroke="#EFA9F4" strokeWidth="2" strokeLinecap="round" />
          {[46, 56, 66, 76].map((x) => (
            <rect key={x} x={x - 1.6} y="11" width="3.2" height="9" rx="1.6" fill="#8E82AD" />
          ))}
        </g>
        {/* pencil, tip resting on the notebook */}
        <g transform="translate(99 17) rotate(38)">
          <rect x="-5" y="0" width="10" height="44" rx="2" fill={C.lavender} />
          <rect x="-5" y="0" width="3.4" height="44" fill="#B2A4D5" />
          <rect x="-5" y="-8" width="10" height="8" rx="2.5" fill="#EFA9F4" />
          <rect x="-5" y="-1.6" width="10" height="3.2" fill="#8E82AD" />
          <path d="M-5 44L0 56L5 44Z" fill="#EBD7BC" />
          <path d="M-1.8 50.5L0 56L1.8 50.5Z" fill="#3A354D" />
        </g>
      </g>
      <path className="doodle-twinkle" d={sparkle(16, 24, 6)} fill={C.lavender} />
      <path className="doodle-twinkle" style={{ animationDelay: "-1.2s" }} d={sparkle(116, 76, 4.5)} fill="#61D9E9" />
      <circle className="doodle-twinkle" style={{ animationDelay: "-0.6s" }} cx="18" cy="70" r="2" fill="#EFA9F4" />
    </svg>
  );
}

/** Solution illustration: a laptop showing the dashboard, with a "done" badge on its corner. */
function LaptopArt() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 128 96" className="h-auto w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={`lp-${uid}`}>
          <stop offset="0" stopColor={C.mint} stopOpacity="0.3" />
          <stop offset="1" stopColor={C.mint} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="64" cy="50" rx="56" ry="40" fill={`url(#lp-${uid})`} />
      <g className="doodle-float">
        {/* screen */}
        <rect x="24" y="14" width="80" height="54" rx="7" fill="#2C4B4D" />
        <rect x="29" y="19" width="70" height="44" rx="4" fill="#0F2224" />
        {/* sidebar */}
        <rect x="33" y="23" width="12" height="36" rx="2.5" fill="#1E3A3C" />
        <rect x="35.5" y="27" width="7" height="2.6" rx="1.3" fill="#61D9E9" />
        {[33, 39, 45].map((y) => (
          <rect key={y} x="35.5" y={y} width="7" height="2.6" rx="1.3" fill={C.mint} fillOpacity="0.45" />
        ))}
        {/* header and bar chart */}
        <rect x="49" y="23" width="24" height="4" rx="2" fill={C.mint} fillOpacity="0.55" />
        {[
          [50, 44],
          [56, 38],
          [62, 41],
          [68, 33],
        ].map(([x, y], i) => (
          <rect key={x} x={x} y={y} width="4" height={57 - y} rx="1.5" fill={i === 3 ? "#61D9E9" : C.mint} fillOpacity={i === 3 ? 1 : 0.75} />
        ))}
        {/* occupancy donut */}
        <circle cx="86" cy="44" r="7" fill="none" stroke="#1E3A3C" strokeWidth="4" />
        <circle cx="86" cy="44" r="7" fill="none" stroke="#61D9E9" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray="66 100" transform="rotate(-90 86 44)" />
        <rect x="79" y="23" width="14" height="5" rx="2" fill="#1E3A3C" />
        {/* base */}
        <path d="M14 69h100l-6 8H20z" fill="#3D6163" />
        <rect x="55" y="69" width="18" height="3" rx="1.5" fill="#2C4B4D" />
      </g>
      {/* done badge, floating a half-beat behind the laptop */}
      <g className="doodle-float" style={{ animationDelay: "-1.8s" }}>
        <circle cx="105" cy="16" r="9.5" fill={C.mint} />
        <path d="M100.5 16.4l3.1 3.1 6-6.3" fill="none" stroke="#12302F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path className="doodle-twinkle" d={sparkle(14, 26, 5.5)} fill="#61D9E9" />
      <path className="doodle-twinkle" style={{ animationDelay: "-1.4s" }} d={sparkle(118, 60, 4)} fill={C.lavender} />
      <circle className="doodle-twinkle" style={{ animationDelay: "-0.7s" }} cx="20" cy="64" r="1.8" fill={C.mint} />
    </svg>
  );
}

// One technology tile: logo and name on a small rounded tile. A technology without a local logo
// (shadcn/ui) shows its name only.
function TechTile({ name }) {
  const logo = LOGOS.get(name);
  return (
    <li
      className="group inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-lg border border-white/[0.07] px-2.5 text-[0.75rem] font-medium leading-none text-[#DCE2E8] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-[transform,border-color,background-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-accent/30 hover:text-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0 @[64rem]:h-9 @[64rem]:px-3 @[64rem]:text-[0.8125rem]"
      style={{ backgroundColor: C.tile }}
    >
      {logo && (
        <span className="grid h-4 w-4 shrink-0 place-items-center @[64rem]:h-[1.125rem] @[64rem]:w-[1.125rem]" aria-hidden="true">
          <img
            src={logo.src}
            alt=""
            width={logo.width}
            height={logo.height}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-contain transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 motion-reduce:transition-none ${logo.invert ? "invert" : ""}`}
            style={logo.scale ? { scale: String(logo.scale) } : undefined}
          />
        </span>
      )}
      {name}
    </li>
  );
}

const TONES = {
  problem: {
    accent: C.lavender,
    border: "rgba(201,188,229,0.14)",
    background: `radial-gradient(120% 90% at 100% 0%, rgba(201,188,229,0.16), transparent 60%), ${C.problem}`,
  },
  solution: {
    accent: C.mint,
    border: "rgba(131,213,199,0.16)",
    background: `radial-gradient(120% 90% at 100% 0%, rgba(97,217,233,0.13), transparent 55%), radial-gradient(90% 80% at 0% 100%, rgba(131,213,199,0.1), transparent 60%), ${C.solution}`,
  },
};

/** Problem or solution Bento panel: label and heading beside a small illustration, then the text. */
function StoryPanel({ n, label, title, tone, art, artAt, reduce, children }) {
  const t = TONES[tone];
  return (
    <div
      data-panel=""
      className="relative flex flex-col overflow-hidden rounded-2xl border p-4 @[56rem]:p-5 @[64rem]:p-6"
      style={{ background: t.background, borderColor: t.border }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 pt-1">
          <Eyebrow className="text-[#B4BEC9]">
            <span style={{ color: t.accent }}>{n}</span> / {label}
          </Eyebrow>
          <h4 className="mt-2.5 text-[1.0625rem] font-semibold leading-tight tracking-[-0.015em] text-ink @[56rem]:mt-3 @[56rem]:text-[1.375rem] @[64rem]:text-[1.5rem]">
            {title}
          </h4>
        </div>
        <motion.div variants={reduce ? FADE : POP} custom={artAt} data-art="" className="-mr-1 -mt-1 w-[4.5rem] shrink-0 @[48rem]:w-[6rem] @[56rem]:w-[8rem] @[64rem]:w-[9.5rem]">
          {art}
        </motion.div>
      </div>
      <p className="mt-2 text-[0.8125rem] leading-[1.6] text-[#B4BEC9] @[48rem]:mt-2.5 @[56rem]:mt-3 @[56rem]:text-[1rem] @[56rem]:leading-[1.7]">
        {children}
      </p>
    </div>
  );
}

/**
 * The project details overlay: a lit dark Bento panel that slides up from below the banner's bottom
 * edge, clipped by the card's rounded corners, while the banner behind it dims and softens (the image
 * animation lives in <Banner>, on the same clock).
 *
 * Opening:
 *   0.00 s  panel translateY 100% -> 0 over 1.4 s, cubic-bezier(0.22, 1, 0.36, 1)
 *           banner 1 -> 1.035, blur 0 -> 8px, brightness 1 -> 0.55, same 1.4 s and curve
 *   0.20 s  label and title       0.30 s  client, role, year, status
 *   0.40 s  problem panel         0.46 s  solution panel
 *   0.58 s  notebook              0.64 s  laptop        0.70 s  technology stack
 *           each group: opacity 0 -> 1 and translateY 20px -> 0 over 0.8 s; the illustrations also scale 0.86 -> 1
 * Closing (1.1 s): the content fades out in 0.5 s while the panel slides back down and the banner
 * returns, both 1.1 s with an ease-in-out curve. AnimatePresence keeps the panel mounted until it is
 * gone; a closing panel no longer catches clicks, so a quick re-open simply reverses it from where it is.
 *
 * Sizing follows the card width (container queries), so everything fits inside the banner on desktop.
 * Narrow cards (tablets, phones) scroll inside the panel; the close button stays put.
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
        show: { y: "0%", transition: { duration: SLIDE_IN_S, ease: SLIDE_EASE } },
        exit: { y: "100%", transition: { duration: SLIDE_OUT_S, ease: CLOSE_EASE } },
      };
  const group = reduce ? FADE : RISE;

  const projectNo = String(number).padStart(3, "0");
  // The final period carries the accent ("Halili PMS.").
  const name = item.name.replace(/\.$/, "");

  return (
    <motion.div
      id={id}
      data-details=""
      role="region"
      aria-label={`${item.name} project details`}
      variants={panel}
      initial="hidden"
      animate="show"
      exit="exit"
      // While it slides away it lets clicks through to the banner underneath.
      style={{
        pointerEvents: present ? "auto" : "none",
        background: `radial-gradient(80% 60% at 0% 0%, rgba(201,188,229,0.07), transparent 60%), radial-gradient(70% 60% at 100% 100%, rgba(97,217,233,0.06), transparent 60%), ${C.overlay}`,
      }}
      className="@container absolute inset-0 z-20 [border-radius:inherit] will-change-transform"
    >
      {/* Leading edge of the sliding panel: a hairline that catches a little cyan in the middle. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(244,244,245,0.18)_20%,rgba(97,217,233,0.5)_50%,rgba(244,244,245,0.18)_80%,transparent)]"
      />
      {/* Close button: on the non-scrolling layer, in reach while the content scrolls.
          Its hit area is 44px; the visible circle is 36px. */}
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close project details"
        data-cursor="Close"
        className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/[0.12] text-ink/85 transition-colors duration-300 before:absolute before:-inset-1 before:content-[''] hover:border-accent/50 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent @[48rem]:right-4 @[48rem]:top-4 @[56rem]:right-5 @[56rem]:top-5 @[64rem]:right-6 @[64rem]:top-6"
        style={{ backgroundColor: C.tile }}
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
        <div className="flex min-h-full flex-col gap-3 p-4 @[48rem]:p-5 @[56rem]:gap-3.5 @[56rem]:p-6 @[64rem]:gap-[1.125rem] @[64rem]:p-7">
          {/* Label and title */}
          <motion.div data-g="" variants={group} custom={AT.title} className="pr-12">
            <Eyebrow className="text-[#B4BEC9]">
              Client project <span className="text-accent">/ {projectNo}</span>
            </Eyebrow>
            <p data-title="" className="mt-2 text-[1.625rem] font-bold leading-none tracking-[-0.035em] text-ink @[48rem]:text-[2rem] @[64rem]:mt-3 @[64rem]:text-[2.75rem]">
              {name}
              <span className="text-accent">.</span>
            </p>
          </motion.div>

          {/* Client, role, year and status */}
          <motion.div data-g="" variants={group} custom={AT.meta} className="-mt-0.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.75rem] @[56rem]:text-[0.8125rem]">
            <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1.5">
              {[
                ["Client", item.client],
                ["Role", item.role],
                ["Year", item.year],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline gap-1.5">
                  <dt className="text-[#B4BEC9]">{k}</dt>
                  <dd className="font-medium tabular-nums text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <p
              className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-medium"
              style={{ color: C.mint, borderColor: "rgba(131,213,199,0.28)", backgroundColor: "rgba(131,213,199,0.09)" }}
            >
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="absolute inset-0 rounded-full blur-[3px]" style={{ backgroundColor: C.mint }} />
                <span className="relative h-1.5 w-1.5 rounded-full" style={{ backgroundColor: C.mint }} />
              </span>
              {item.status}
            </p>
          </motion.div>

          {/* Problem and solution: equal Bento panels side by side once the card is wide enough */}
          <div className="grid flex-1 gap-3 @[40rem]:auto-rows-fr @[40rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @[64rem]:gap-4">
            <motion.div data-g="" variants={group} custom={AT.problem} className="grid">
              <StoryPanel n="01" label="The problem" title={item.problemTitle} tone="problem" art={<NotebookArt />} artAt={AT.problemArt} reduce={reduce}>
                {item.problem}
              </StoryPanel>
            </motion.div>
            <motion.div data-g="" variants={group} custom={AT.solution} className="grid">
              <StoryPanel n="02" label="The solution" title={item.solutionTitle} tone="solution" art={<LaptopArt />} artAt={AT.solutionArt} reduce={reduce}>
                {item.solution}
              </StoryPanel>
            </motion.div>
          </div>

          {/* Technology stack: one full-width panel */}
          <motion.div
            data-g=""
            variants={group}
            custom={AT.stack}
            className="rounded-2xl border border-white/[0.06] p-3 @[56rem]:px-4 @[56rem]:py-3.5"
            style={{ backgroundColor: C.tech }}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
              <Eyebrow as="h4" className="shrink-0 text-[#B4BEC9]">
                Technology stack
              </Eyebrow>
              <ul className="flex flex-wrap gap-1.5 @[56rem]:gap-2">
                {item.stack.map((t) => (
                  <TechTile key={t} name={t} />
                ))}
              </ul>
            </div>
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

  // Closing: the caption waits until the overlay text has faded, so the two never overlap.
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