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
 *   3. <Banner>       cursor tilt and light, active slide only, off while the details are open
 *  Each banner carries its own details overlay (problem, solution, stack), opened by a click or
 *  tap and closed with the X or Escape. Switching project closes it. With one engagement there is
 *  no carousel chrome at all.
 * ------------------------------------------------------------------ */

// Damping ratio = damping / (2 * sqrt(stiffness * mass)). Both are just above 1: no overshoot.
const SLIDE_SPRING = { type: "spring", stiffness: 170, damping: 26, mass: 0.9 }; // ratio 1.05
const TILT_SPRING = { stiffness: 150, damping: 22, mass: 0.7 }; // ratio 1.07
const SWIPE_PX = 48;

// Details overlay timing (seconds). See <Details> for the sequence.
const EASE = [0.22, 1, 0.36, 1]; // opening: quick start, long soft landing
// Closing: ease-in-out. With the opening curve most of a fade-out would happen in its first 0.2 s.
const CLOSE_EASE = [0.45, 0, 0.55, 1];
const BANNER_IN_S = 0.8; // banner darkens, blurs and scales to 1.025
const BANNER_OUT_S = 0.65; // and returns
const GLASS_IN_S = 0.7; // glass layer opacity 0 -> 1
const GLASS_OUT_S = 0.6;
const CONTENT_IN_S = 0.8; // content block rises RISE_PX to rest
const CONTENT_OUT_S = 0.35; // content groups fade out first when closing
const GROUP_FIRST_S = 0.12; // first group starts here...
const GROUP_STAGGER_S = 0.08; // ...and each next one this much later
const GROUP_IN_S = 0.6;
const RISE_PX = 16;
const OPEN_SCALE = 1.025;
const OPEN_FILTER = "blur(14px) brightness(0.55) saturate(0.9)";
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

const SectionLabel = ({ n, children }) => (
  <h4 className="text-[0.66rem] font-semibold uppercase leading-none tracking-[0.18em] text-ink/60">
    {n && <span className="text-accent">{n}</span>}
    {n && " / "}
    {children}
  </h4>
);

// One technology badge. Every badge is the same height with the same 14px icon slot, so the row lines up
// whether or not the technology has a local logo (shadcn/ui has none; it gets a small accent mark).
function TechBadge({ name }) {
  const logo = LOGOS.get(name);
  return (
    <li className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border border-ink/10 bg-ink/[0.05] pl-2 pr-2.5 text-[0.75rem] leading-none text-ink/85">
      <span className="grid h-3.5 w-3.5 shrink-0 place-items-center" aria-hidden="true">
        {logo ? (
          <img
            src={logo.src}
            alt=""
            width={logo.width}
            height={logo.height}
            loading="lazy"
            decoding="async"
            className={`h-3.5 w-3.5 object-contain ${logo.invert ? "invert" : ""}`}
            style={logo.scale ? { scale: String(logo.scale) } : undefined}
          />
        ) : (
          <span className="h-1.5 w-1.5 rounded-full bg-accent/70" />
        )}
      </span>
      {name}
    </li>
  );
}

/**
 * The details overlay: same box as the banner card, a dark translucent glass layer over the darkened,
 * blurred banner (the blur is on the image, see <Banner>, so it ramps up smoothly instead of popping).
 *
 * Opening (about 0.88 s, every step overlapping the next):
 *   0.00 s  glass layer fades in (0.70 s) while the banner darkens, blurs and scales (Banner, 0.80 s)
 *   0.05 s  the content block rises 16px to rest (0.80 s)
 *   0.12 s  title and client     0.20 s  problem and solution     0.28 s  technology stack (0.60 s each)
 * Closing (0.65 s, ease-in-out): content fades in 0.35 s while the glass fades in 0.60 s and the banner
 * returns in 0.65 s. A closing overlay no longer catches clicks, so a quick re-open simply reverses it.
 *
 * Text size and padding follow the card width (container queries), so the whole content fits inside
 * the banner on desktop. On phones it scrolls inside the card and the close button stays put.
 */
function Details({ item, id, closeRef, onClose }) {
  const reduce = useReducedMotion();
  const present = useIsPresent();
  const [scrolled, setScrolled] = useState(false);

  const root = reduce
    ? {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { duration: 0.2 } },
        exit: { opacity: 0, transition: { duration: 0.15 } },
      }
    : {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { duration: GLASS_IN_S, ease: EASE } },
        exit: { opacity: 0, transition: { duration: GLASS_OUT_S, ease: CLOSE_EASE } },
      };
  const content = reduce
    ? { hidden: {}, show: {}, exit: {} }
    : {
        hidden: { y: RISE_PX },
        show: { y: 0, transition: { duration: CONTENT_IN_S, ease: EASE, delay: 0.05, delayChildren: GROUP_FIRST_S, staggerChildren: GROUP_STAGGER_S } },
        exit: { y: 0 },
      };
  const group = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.1 } } }
    : {
        hidden: { opacity: 0, y: 10 },
        show: { opacity: 1, y: 0, transition: { duration: GROUP_IN_S, ease: EASE } },
        exit: { opacity: 0, transition: { duration: CONTENT_OUT_S, ease: CLOSE_EASE } },
      };

  return (
    <motion.div
      id={id}
      data-details=""
      role="region"
      aria-label={`${item.name} project details`}
      variants={root}
      initial="hidden"
      animate="show"
      exit="exit"
      // While it fades out it lets clicks through to the banner underneath.
      style={{ pointerEvents: present ? "auto" : "none" }}
      className="@container absolute inset-0 z-20 border border-white/[0.09] bg-[rgba(4,5,8,0.58)] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] [border-radius:inherit]"
    >
      {/* The close button sits on the non-scrolling layer, centred on the title line, so it stays in reach
          while the content scrolls. Its hit area is 44px; the visible circle is 36px. */}
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close project details"
        data-cursor="Close"
        className="absolute right-3.5 top-3.5 z-10 grid h-9 w-9 place-items-center rounded-full border border-ink/15 bg-canvas/70 text-ink/85 transition-colors duration-300 before:absolute before:-inset-1 before:content-[''] hover:border-accent/50 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent @[50rem]:right-[1.375rem] @[50rem]:top-[1.375rem]"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {/* Once scrolled (phones), the top edge fades out so text passes softly under the close button. */}
      <div
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
        className={`h-full overflow-y-auto overscroll-contain [border-radius:inherit] [scrollbar-width:thin] ${scrolled ? "[mask-image:linear-gradient(to_bottom,transparent_0.5rem,#000_4rem)]" : ""}`}
      >
        <motion.div variants={content} className="flex min-h-full flex-col gap-4 p-5 @[50rem]:gap-5 @[50rem]:p-7">
          {/* 1. Title, client and status */}
          <motion.div variants={group} className="pr-12">
            <p className="text-lg font-semibold leading-[1.25] tracking-[-0.02em] text-ink @[50rem]:text-xl">{item.name}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <p className="text-[0.8125rem] text-muted">
                Client <span className="ml-1 font-medium text-ink">{item.client}</span>
              </p>
              <p className="inline-flex h-6 items-center gap-1.5 rounded-full border border-accent/25 bg-accent/[0.07] px-2.5 text-[0.7rem] font-medium leading-none text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                {item.status}
              </p>
            </div>
          </motion.div>

          {/* 2. Problem and solution: two equal columns from 768px, headings on one line. Any spare height
              is shared evenly above and below, so a tall card has no empty band. */}
          <motion.div variants={group} className="my-auto grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 @[50rem]:gap-8">
            <div>
              <SectionLabel n="01">Problem</SectionLabel>
              <p className="mt-2 text-[0.8125rem] leading-[1.55] text-ink/85 @[50rem]:text-[0.875rem] @[50rem]:leading-[1.6]">{item.problem}</p>
            </div>
            <div>
              <SectionLabel n="02">Solution</SectionLabel>
              <p className="mt-2 text-[0.8125rem] leading-[1.55] text-ink/85 @[50rem]:text-[0.875rem] @[50rem]:leading-[1.6]">{item.solution}</p>
            </div>
          </motion.div>

          {/* 3. Technology stack, under a divider, at the bottom of the card */}
          <motion.div variants={group} className="border-t border-ink/10 pt-3 @[50rem]:pt-4">
            <SectionLabel>Technology stack</SectionLabel>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {item.stack.map((name) => (
                <TechBadge key={name} name={name} />
              ))}
            </ul>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
/**
 * The banner card. The whole card is one button that opens the details. While it is the selected
 * slide, closed, and the pointer is a mouse, it leans up to 4 degrees toward the cursor and a soft
 * light follows the cursor. The cursor shows "View".
 */
function Banner({ item, active, eager, open, onOpen, onClose }) {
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

  const fade = { duration: reduce ? 0.2 : open ? GLASS_IN_S : GLASS_OUT_S, ease: open ? EASE : CLOSE_EASE };
  // Open scales 1 -> 1.025 (it also keeps the blurred edges inside the card). Hover tilts but does not zoom,
  // so the opening zoom always starts from 1.
  const zoom = reduce ? 1 : open ? OPEN_SCALE : 1;
  const imageTransition = { duration: reduce ? 0.2 : open ? BANNER_IN_S : BANNER_OUT_S, ease: open ? EASE : CLOSE_EASE };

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