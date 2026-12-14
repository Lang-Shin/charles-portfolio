import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { Ambient, ScrollFade, Stage } from "./ScrollReveal";
import { experience, techLogos } from "../data/portfolioData";

/* ------------------------------------------------------------------ *
 *  Client engagements: a coverflow of project banners.
 *
 *  Layers, outermost first, each with one job so their transforms never fight:
 *   1. <ScrollFade>   scroll-linked opacity and lift. The header and the carousel are ONE group,
 *                     so the heading only fades out together with the banner, never before it.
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

// Details overlay timing.
const EASE = [0.22, 1, 0.36, 1];
const OPEN_S = 0.6; // overlay fade in and content rise
const CLOSE_S = 0.4; // overlay fade out (a little quicker than the way in)
const STAGGER_S = 0.08; // between title row, problem, solution and stack
const RISE_PX = 12;

// Banner width: at most 900px, and never taller than the space left under the navbar and the
// header (about 330px), so heading, description and the whole banner fit in one desktop view.
// 1.777 is the banner's 1672:941 ratio. The 20rem floor keeps it usable on short landscape phones.
const COLUMN = "w-full max-w-[min(900px,max(20rem,calc((100svh_-_330px)_*_1.777)))]";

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

const SectionLabel = ({ n, children }) => (
  <h4 className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-ink/60">
    {n && <span className="text-accent">{n}</span>}
    {n && " / "}
    {children}
  </h4>
);

/**
 * The details overlay. Same box as the banner card, a dark glass layer over the dimmed, blurred
 * image. The content rises 12px while the overlay fades in, and its four blocks follow in order.
 * It scrolls inside itself when the card is too short (phones).
 */
function Details({ item, id, closeRef, onClose }) {
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const rise = reduce ? 0 : RISE_PX;
  const content = {
    hidden: { y: rise },
    show: { y: 0, transition: { duration: OPEN_S, ease: EASE, staggerChildren: reduce ? 0 : STAGGER_S, delayChildren: reduce ? 0 : 0.1 } },
  };
  const block = {
    hidden: { opacity: 0, y: reduce ? 0 : 8 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0.2 : 0.5, ease: EASE } },
  };

  return (
    <motion.div
      id={id}
      data-details=""
      role="region"
      aria-label={`${item.name} project details`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: reduce ? 0.2 : OPEN_S, ease: EASE } }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0.15 : CLOSE_S, ease: EASE } }}
      className="absolute inset-0 z-20 border border-ink/10 bg-[rgba(5,6,9,0.6)] [border-radius:inherit] backdrop-blur-md"
    >
      {/* The close button sits on the non-scrolling layer, so it stays in reach while the content scrolls. */}
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close project details"
        data-cursor="Close"
        className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-canvas/70 text-ink/85 backdrop-blur-md transition-colors duration-300 hover:border-accent/50 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:right-5 sm:top-5"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {/* Once scrolled, the top edge fades out so text passes softly under the close button. */}
      <div
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
        className={`h-full overflow-y-auto overscroll-contain [border-radius:inherit] [scrollbar-width:thin] ${scrolled ? "[mask-image:linear-gradient(to_bottom,transparent_0.5rem,#000_4.25rem)]" : ""}`}
      >
      <motion.div variants={content} initial="hidden" animate="show" className="flex min-h-full flex-col gap-5 p-5 sm:gap-6 sm:p-7 lg:p-8">
        <motion.div variants={block} className="pr-12 sm:pr-14">
          <div>
            <p className="text-xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-2xl">{item.name}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-sm text-muted">
                Client <span className="ml-1.5 font-medium text-ink">{item.client}</span>
              </p>
              <p className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.07] px-3 py-1 text-xs font-medium text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
                {item.status}
              </p>
            </div>
          </div>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-2 md:gap-8">
          <motion.div variants={block}>
            <SectionLabel n="01">Problem</SectionLabel>
            <p className="mt-2.5 max-w-[60ch] text-sm leading-[1.65] text-ink/85 lg:text-[0.95rem]">{item.problem}</p>
          </motion.div>
          <motion.div variants={block}>
            <SectionLabel n="02">Solution</SectionLabel>
            <p className="mt-2.5 max-w-[60ch] text-sm leading-[1.65] text-ink/85 lg:text-[0.95rem]">{item.solution}</p>
          </motion.div>
        </div>

        <motion.div variants={block} className="mt-auto border-t border-ink/10 pt-4">
          <SectionLabel>Technology stack</SectionLabel>
          <ul className="mt-3 flex flex-wrap gap-2">
            {item.stack.map((name) => {
              const logo = LOGOS.get(name);
              return (
                <li
                  key={name}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-ink/[0.05] px-3 py-1.5 text-[0.8rem] text-ink/85"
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
        </motion.div>
      </motion.div>
      </div>
    </motion.div>
  );
}

/**
 * The banner card. The whole card is one button that opens the details. While it is the selected
 * slide, closed, and the pointer is a mouse, it leans up to 4 degrees toward the cursor, a soft
 * light follows the cursor and the image zooms in slightly. The cursor shows "View".
 */
function Banner({ item, active, eager, open, onOpen, onClose }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const [hover, setHover] = useState(false);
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
  const onEnter = (e) => {
    if (e.pointerType === "mouse") setHover(true);
  };
  const onLeave = () => {
    setHover(false);
    rest();
  };

  const fade = { duration: reduce ? 0.2 : open ? OPEN_S : CLOSE_S, ease: EASE };
  const zoom = reduce ? 1 : open ? 1.05 : hover && tilt ? 1.025 : 1;

  return (
    <motion.div
      ref={ref}
      onPointerEnter={onEnter}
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
              filter: open ? "blur(6px) brightness(0.42) saturate(0.85)" : "blur(0px) brightness(1) saturate(1)",
            }}
            transition={{ duration: reduce ? 0.2 : hover && !open ? 0.8 : fade.duration, ease: EASE }}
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
          {open && <Details key="details" item={item} id={detailsId} closeRef={closeRef} onClose={close} />}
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

export default function Experience() {
  const reduce = useReducedMotion();
  const items = experience;
  const count = items.length;
  const multi = count > 1;
  const [index, setIndex] = useState(0);
  const [openId, setOpenId] = useState(null); // one details overlay at a time, closed on every switch
  const swipe = useRef(null);

  const go = useCallback(
    (i) => {
      setIndex(Math.max(0, Math.min(count - 1, i)));
      setOpenId(null);
    },
    [count],
  );
  const closeDetails = useCallback(() => setOpenId(null), []);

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
    <section id="experience" className="relative isolate overflow-x-clip px-5 py-24 sm:px-10 md:py-28 lg:px-16">
      <Ambient tone="experience" />
      <ScrollFade lift stages className={`mx-auto ${COLUMN}`}>
        <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-10">
          <div>
            <Stage as="p" n={1} className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
              Experience
            </Stage>
            <Stage as="h2" n={2} className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-6xl">
              Client engagements.
            </Stage>
            <Stage as="p" n={3} className="mt-4 max-w-md leading-[1.7] text-muted">
              Real business challenges. Practical digital solutions.
            </Stage>
          </div>
          <Stage n={3} className="flex items-center gap-4">
            <p className="text-sm font-medium tabular-nums tracking-[0.08em] text-ink/70" aria-live={multi ? "polite" : undefined}>
              <span className="text-ink">{pad(index + 1)}</span> / {pad(count)}
            </p>
            {multi && (
              <div className="flex gap-2">
                <Arrow dir={-1} onClick={() => go(index - 1)} disabled={index === 0} />
                <Arrow dir={1} onClick={() => go(index + 1)} disabled={index === count - 1} />
              </div>
            )}
          </Stage>
        </header>

        <Stage n={4}>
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
                    active={isActive}
                    eager={Math.abs(offset) <= 1}
                    open={openId === item.id}
                    onOpen={() => setOpenId(item.id)}
                    onClose={closeDetails}
                  />
                </motion.div>
              );
            })}
          </div>
        </Stage>
      </ScrollFade>
    </section>
  );
}
