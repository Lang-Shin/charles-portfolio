import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Ambient, ScrollFade, Stage } from "./ScrollReveal";
import ExperienceShowcase, { ExperienceControls, experienceCount } from "./Experience";
import { experience } from "../data/portfolioData";

/* ------------------------------------------------------------------ *
 *  Selected Work: one section, two tabs (Experience, Projects).
 *
 *  Transform layers, outermost first, so scroll, tab and hover motion never share an element:
 *   1. <ScrollFade>/<Stage>  scroll-linked opacity and lift. Header and content are ONE group, so the
 *                            heading only fades out together with the banner, never before it.
 *   2. tab panel             fade and rise when the tab changes (both panels share one grid cell,
 *                            so the outgoing one never collapses the layout)
 *   3. inside the panel      coverflow position and banner tilt (Experience.jsx)
 *  The heading has its own pointer parallax and a floating 3D asterisk; see <WorkHeading>.
 * ------------------------------------------------------------------ */

const TABS = [
  {
    id: "experience",
    label: "Experience",
    lead: "Client",
    last: "engagements.",
    sub: "Real business challenges. Practical digital solutions.",
  },
  {
    id: "projects",
    label: "Projects",
    lead: "Personal",
    last: "projects.",
    sub: "Building, experimenting, and exploring new technologies.",
  },
];
const DEFAULT_TAB = "experience";
// Old section anchors still land here, on the matching tab.
const HASH_TO_TAB = { "#work": null, "#experience": "experience", "#projects": "projects" };

const EASE = [0.22, 1, 0.36, 1];
// Damping ratio = damping / (2 * sqrt(stiffness * mass)); all just above 1, so nothing overshoots.
const TAB_SPRING = { type: "spring", stiffness: 380, damping: 40, mass: 0.9 }; // ratio 1.08, active pill slide
const POINTER_SPRING = { stiffness: 120, damping: 22, mass: 0.9 }; // ratio 1.06, heading parallax and tilt
const PANEL_IN_S = 0.7;
const PANEL_OUT_S = 0.25;
const TEXT_IN_S = 0.4;
const TEXT_OUT_S = 0.22;

// The header follows the page grid (88rem, like Profile and the footer). The banner has its own centred
// column: at most 1080px, and never taller than the viewport minus about 250px (navbar and breathing room),
// so the whole banner fits in one desktop view once it is scrolled to.
// 1.777 is the Halili banner's 1672:941 ratio. The 20rem floor keeps it usable on short landscape phones.
const PAGE = "mx-auto w-full max-w-[88rem]";
const COLUMN = "mx-auto w-full max-w-[min(1080px,max(20rem,calc((100svh_-_250px)_*_1.777)))]";

const tabFromHash = () => {
  if (typeof window === "undefined") return null;
  return HASH_TO_TAB[window.location.hash] ?? null;
};

/* ---------- Tab switcher ---------- */

function WorkTabs({ tab, onChange }) {
  const reduce = useReducedMotion();
  const refs = useRef([]);

  // Roving focus (WAI-ARIA tabs): arrows, Home and End move between tabs and select them.
  const onKeyDown = (e, i) => {
    let j = i;
    if (e.key === "ArrowRight") j = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = TABS.length - 1;
    else return;
    e.preventDefault();
    onChange(TABS[j].id);
    refs.current[j]?.focus();
  };

  return (
    <LayoutGroup id="work-tabs">
      <div
        role="tablist"
        aria-label="Selected work"
        className="inline-flex rounded-full border border-ink/10 bg-ink/[0.035] p-1 shadow-[inset_0_1px_0_rgba(244,244,245,0.06),0_10px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md"
      >
        {TABS.map((t, i) => {
          const on = t.id === tab;
          return (
            <button
              key={t.id}
              ref={(el) => (refs.current[i] = el)}
              type="button"
              role="tab"
              id={`work-tab-${t.id}`}
              aria-selected={on}
              aria-controls={`work-panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              // The custom cursor's disc is larger than a tab and would hide it; use the native pointer here.
              data-native-cursor=""
              className={`group relative h-9 cursor-pointer rounded-full px-4 before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] text-sm font-medium [touch-action:manipulation] transition-colors duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-5 ${
                on ? "text-ink" : "text-ink/55 hover:text-ink/90"
              }`}
            >
              {/* Hover wash for the inactive tab: fades and grows in, and back out on leave. */}
              {!on && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 scale-90 rounded-full bg-ink/[0.07] opacity-0 transition-[opacity,transform] duration-300 ease-out group-hover:scale-100 group-hover:opacity-100 motion-reduce:transition-none"
                />
              )}
              {/* Active pill: one shared element that slides between tabs. */}
              {on && (
                <motion.span
                  layoutId="work-tab-pill"
                  aria-hidden="true"
                  transition={reduce ? { duration: 0 } : TAB_SPRING}
                  className="absolute inset-0 rounded-full border border-accent/40 bg-accent/[0.13] shadow-[0_0_20px_-6px_rgba(97,217,233,0.7),inset_0_1px_0_rgba(255,255,255,0.08)]"
                />
              )}
              <span className="relative flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full transition-[background-color,box-shadow,opacity] duration-300 ${
                    on ? "bg-accent opacity-100 shadow-[0_0_8px_1px_rgba(97,217,233,0.7)]" : "bg-ink/40 opacity-60"
                  }`}
                />
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

/* ---------- Heading ---------- */

/**
 * A six-armed asterisk built from three SVG layers stacked in depth (translateZ), so it reads as an
 * extruded 3D shape when it tilts. The front layer carries the cyan gradient and a soft glow.
 */
function Asterisk() {
  const uid = useId().replace(/:/g, "");
  const arms = [0, 60, 120];
  const shape = (fill) => (
    <g fill={fill}>
      {arms.map((a) => (
        <rect key={a} x="41" y="4" width="18" height="92" rx="9" transform={`rotate(${a} 50 50)`} />
      ))}
    </g>
  );
  const layer = "absolute inset-0 h-full w-full";
  return (
    <>
      <svg viewBox="0 0 100 100" className={layer} style={{ transform: "translateZ(-0.09em)" }} aria-hidden="true">
        {shape("#0c3f47")}
      </svg>
      <svg viewBox="0 0 100 100" className={layer} style={{ transform: "translateZ(-0.045em)" }} aria-hidden="true">
        {shape("#1b7d8b")}
      </svg>
      <svg viewBox="0 0 100 100" className={`${layer} drop-shadow-[0_0_0.12em_rgba(97,217,233,0.55)]`} aria-hidden="true">
        <defs>
          <linearGradient id={`ast-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#eafdff" />
            <stop offset="0.45" stopColor="#61d9e9" />
            <stop offset="1" stopColor="#1fa3b6" />
          </linearGradient>
        </defs>
        {shape(`url(#ast-${uid})`)}
      </svg>
    </>
  );
}

/**
 * Heading with a floating asterisk. Over the heading (mouse only) the asterisk turns a quarter,
 * tilts toward the cursor and drifts with it, while the words drift a few px the other way.
 * On leave every value springs back to 0. Changing tab swaps the words with a short fade and rise.
 */
function WorkHeading({ tab }) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0); // -0.5 .. 0.5 across the heading
  const py = useMotionValue(0);
  const over = useMotionValue(0); // 0 at rest, 1 while hovered
  const sx = useSpring(px, POINTER_SPRING);
  const sy = useSpring(py, POINTER_SPRING);
  const so = useSpring(over, POINTER_SPRING);
  const textX = useTransform(sx, (v) => v * -6);
  const textY = useTransform(sy, (v) => v * -3);
  const symX = useTransform(sx, (v) => v * 16);
  const symY = useTransform(sy, (v) => v * 10);
  const symTurn = useTransform(so, (v) => v * 90);
  const symTiltX = useTransform(sy, (v) => v * -50);
  const symTiltY = useTransform(sx, (v) => v * 50);

  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
    over.set(1);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
    over.set(0);
  };

  const t = TABS.find((x) => x.id === tab) ?? TABS[0];
  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.15 } }, exit: { opacity: 0, transition: { duration: 0.1 } } }
    : {
        initial: { opacity: 0, y: "0.4em" },
        animate: { opacity: 1, y: 0, transition: { duration: TEXT_IN_S, ease: EASE, delay: 0.06 } },
        exit: { opacity: 0, y: "-0.4em", transition: { duration: TEXT_OUT_S, ease: EASE } },
      };

  return (
    <h2
      id="work-heading"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="text-[clamp(1.75rem,calc((100vw_-_2.5rem)/9.8),2.25rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[clamp(3rem,calc((100vw_-_5rem)/9.8),3.75rem)]"
    >
      {/* Parallax layer for the words */}
      <motion.span className="inline-block align-top" style={reduce ? undefined : { x: textX, y: textY }}>
        {/* Both titles share one grid cell while they swap, so the line never collapses or jumps */}
        <span className="inline-grid">
          <AnimatePresence initial={false}>
            <motion.span key={t.id} {...swap} className="whitespace-nowrap [grid-area:1/1]">
              {t.lead} <span className="work-word">{t.last}</span>
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.span>
      {/* Asterisk: position (follows the end of the title when it changes length) > drift > turn and tilt > float */}
      <motion.span
        layout={reduce ? false : "position"}
        transition={{ duration: TEXT_IN_S, ease: EASE }}
        aria-hidden="true"
        className="relative ml-[0.22em] inline-block h-[0.56em] w-[0.56em] align-[0.34em]"
      >
        <motion.span className="absolute inset-0" style={reduce ? undefined : { x: symX, y: symY }}>
          <motion.span
            className="absolute inset-0 [transform-style:preserve-3d]"
            style={reduce ? undefined : { rotate: symTurn, rotateX: symTiltX, rotateY: symTiltY, transformPerspective: 420 }}
          >
            <span className="symbol-float absolute inset-0 [transform-style:preserve-3d]">
              <Asterisk />
            </span>
          </motion.span>
        </motion.span>
      </motion.span>
    </h2>
  );
}

function SwapText({ id, children, className = "" }) {
  const reduce = useReducedMotion();
  return (
    <span className={`grid ${className}`}>
      <AnimatePresence initial={false}>
        <motion.span
          key={id}
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0.15 : TEXT_IN_S, ease: EASE, delay: reduce ? 0 : 0.1 } }}
          exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: reduce ? 0.1 : TEXT_OUT_S, ease: EASE } }}
          className="[grid-area:1/1]"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ---------- Projects tab ---------- */

// Blank glass panel, the size of the Experience banner, waiting for personal and academic projects.
// On phones the Halili card is taller than its image (the caption sits below it), so the panel uses a
// squarer ratio there to keep the section height about the same when switching tabs.
const BANNER_RATIO = experience[0] ? `${experience[0].banner.width} / ${experience[0].banner.height}` : "16 / 9";

function ProjectsPanel() {
  return (
    <div
      className="relative aspect-[25/24] overflow-hidden rounded-[1.25rem] border border-ink/10 bg-ink/[0.025] shadow-[inset_0_1px_0_rgba(244,244,245,0.06),0_40px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur-[3px] sm:aspect-[var(--ratio)] sm:rounded-[1.75rem]"
      style={{ "--ratio": BANNER_RATIO }}
    >
      <p className="sr-only">No projects have been published here yet.</p>
    </div>
  );
}

/* ---------- Section ---------- */

export default function Work() {
  const reduce = useReducedMotion();
  const sectionRef = useRef(null);
  const [tab, setTab] = useState(() => tabFromHash() ?? DEFAULT_TAB);
  const [index, setIndex] = useState(0); // selected engagement, kept while the Projects tab is open

  const go = useCallback((i) => setIndex(Math.max(0, Math.min(experienceCount - 1, i))), []);

  // Switching tabs changes the content in place. The hash is updated without a history entry or a jump,
  // so the selected tab can be shared and survives a reload.
  const selectTab = useCallback((id) => {
    setTab(id);
    try {
      window.history.replaceState(null, "", `#${id}`);
    } catch {
      /* history unavailable: the tab still switches */
    }
  }, []);

  // #experience and #projects (the old section anchors) and #work open this section on the right tab.
  useEffect(() => {
    const reveal = (smooth) =>
      requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ behavior: smooth && !reduce ? "smooth" : "auto", block: "start" }));
    const onHash = () => {
      if (!(window.location.hash in HASH_TO_TAB)) return;
      const t = tabFromHash();
      if (t) setTab(t);
      reveal(true);
    };
    // On load the browser cannot find #experience or #projects (they no longer exist), so scroll here.
    if (window.location.hash === "#experience" || window.location.hash === "#projects") reveal(false);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [reduce]);

  const panelMotion = reduce
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: 0.15 } },
        exit: { opacity: 0, transition: { duration: 0.1 } },
      }
    : {
        // The incoming tab rises into place (a short upward reveal); the project details stay closed.
        initial: { opacity: 0, y: 28 },
        animate: { opacity: 1, y: 0, transition: { duration: PANEL_IN_S, ease: EASE, delay: 0.08 } },
        exit: { opacity: 0, y: -10, transition: { duration: PANEL_OUT_S, ease: EASE } },
      };
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];

  return (
    <section
      id="work"
      ref={sectionRef}
      aria-labelledby="work-heading"
      className="relative isolate overflow-x-clip px-5 py-24 sm:px-10 md:py-28 lg:px-16"
    >
      <Ambient tone="experience" />
      <ScrollFade lift stages className={PAGE}>
        <header className="mb-6 md:mb-8">
          <Stage as="p" n={1} className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
            Selected Work
          </Stage>
          <Stage n={2}>
            <WorkHeading tab={tab} />
          </Stage>
          <Stage as="p" n={3} className="mt-3 max-w-md leading-[1.7] text-muted sm:mt-4">
            <SwapText id={current.id}>{current.sub}</SwapText>
          </Stage>
          <Stage n={3} className="mt-5 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:mt-6">
            <WorkTabs tab={tab} onChange={selectTab} />
            {/* Counter and arrows belong to the Experience carousel; they fade with it. */}
            <AnimatePresence initial={false}>
              {tab === "experience" && (
                <motion.div
                  key="controls"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: reduce ? 0.15 : PANEL_IN_S, ease: EASE } }}
                  exit={{ opacity: 0, transition: { duration: reduce ? 0.1 : PANEL_OUT_S, ease: EASE } }}
                >
                  <ExperienceControls index={index} go={go} />
                </motion.div>
              )}
            </AnimatePresence>
          </Stage>
        </header>

        <Stage n={4}>
          {/* Both panels share one grid cell during the switch, so the outgoing one never collapses the height. */}
          <div className={`grid ${COLUMN}`}>
            <AnimatePresence initial={false}>
              <motion.div
                key={tab}
                {...panelMotion}
                role="tabpanel"
                id={`work-panel-${tab}`}
                aria-labelledby={`work-tab-${tab}`}
                tabIndex={tab === "projects" ? 0 : undefined}
                className="[grid-area:1/1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded-[1.75rem]"
              >
                {tab === "experience" ? <ExperienceShowcase index={index} go={go} /> : <ProjectsPanel />}
              </motion.div>
            </AnimatePresence>
          </div>
        </Stage>
      </ScrollFade>
    </section>
  );
}
