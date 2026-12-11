import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Intro: the line System.out.println("Hello World"); types itself over the live site background.
 *
 * This overlay has no background of its own. The page's Backdrop and ParticleField sit behind it,
 * so the constellation never resets: when the intro ends only the text and the binary digits fade,
 * and the hero headline reveals over the same particles.
 *
 * Sequence: font ready -> type (60ms per character) -> hold 1s -> fade out -> hero entrance starts
 * (onLeave) -> overlay removed (onDone).
 */
const TYPE_MS = 60;
const HOLD_MS = 1000;
const FADE_MS = 700; // statement and digits fade out
const HERO_AT_MS = 450; // the hero entrance starts while the last of the fade is finishing
const DONE_MS = 950; // overlay removed
const FONT_WAIT_MS = 1500; // never wait longer than this for the web font

const WHITE = "rgba(244,244,245,0.94)";
const LAVENDER = "#a89ee0";
const CYAN = "#61d9e9";

// `br`: on narrow screens the line breaks before this token (the full line would not fit).
const TOKENS = [
  { t: "System.out.println", color: WHITE },
  { t: "(", color: LAVENDER },
  { t: '"Hello World"', color: CYAN, glow: true, br: true },
  { t: ")", color: LAVENDER },
  { t: ";", color: LAVENDER },
];
const STATEMENT = TOKENS.map((k) => k.t).join("");
const TOTAL = STATEMENT.length;

function renderTokens(count, caret) {
  let start = 0;
  let caretAt = TOKENS.findIndex((k) => {
    start += k.t.length;
    return start >= count;
  });
  if (caretAt < 0) caretAt = TOKENS.length - 1;
  let left = count;
  return TOKENS.map((k, i) => {
    const part = k.t.slice(0, Math.max(0, left));
    left -= k.t.length;
    return (
      <Fragment key={i}>
        {k.br && <br className="sm:hidden" />}
        <span style={{ color: k.color, textShadow: k.glow ? "0 0 22px rgba(97,217,233,0.45)" : undefined }}>{part}</span>
        {caret && i === caretAt && caret}
      </Fragment>
    );
  });
}

/** The typed line. Only this component re-renders while typing. The full line is laid out
    invisibly underneath, so the box never changes size and the text never shifts. */
function Typed({ start, reduce, onComplete }) {
  const [n, setN] = useState(reduce ? TOTAL : 0);
  const cb = useRef(onComplete);
  useEffect(() => {
    cb.current = onComplete;
  });

  useEffect(() => {
    if (reduce || !start || n >= TOTAL) return;
    const id = setTimeout(() => setN(n + 1), TYPE_MS);
    return () => clearTimeout(id);
  }, [n, start, reduce]);

  useEffect(() => {
    if (start && n >= TOTAL) cb.current?.();
  }, [start, n]);

  const caret = reduce ? null : (
    <span
      aria-hidden="true"
      className={`ml-[0.08em] inline-block h-[0.82em] w-[0.09em] translate-y-[0.08em] bg-accent ${n >= TOTAL ? "caret-blink" : ""}`}
    />
  );

  return (
    <p className="relative inline-block text-left font-pixel text-[clamp(1.35rem,6.4vw,1.9rem)] leading-[1.35] tracking-normal sm:text-[clamp(1.6rem,3.5vw,3.5rem)]">
      <span className="sr-only">{STATEMENT}</span>
      <span aria-hidden="true" className="invisible block whitespace-nowrap">
        {renderTokens(TOTAL)}
      </span>
      <span aria-hidden="true" className="absolute inset-0 block whitespace-nowrap">
        {renderTokens(n, caret)}
      </span>
    </p>
  );
}

// Sparse floating digits. Positions avoid the band where the statement sits.
const DIGIT_COLORS = ["97,217,233", "169,155,224", "244,244,245"];
const rnd = (a, b) => a + Math.random() * (b - a);
function makeDigits(count) {
  return Array.from({ length: count }, (_, i) => {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries++) {
      x = rnd(3, 96);
      y = rnd(4, 94);
      if (!(x > 8 && x < 92 && y > 36 && y < 64)) break;
    }
    const size = rnd(11, 30);
    const big = size > 22;
    return {
      key: i,
      ch: Math.random() < 0.5 ? "0" : "1",
      style: {
        left: `${x}%`,
        top: `${y}%`,
        fontSize: `${size.toFixed(1)}px`,
        color: `rgb(${DIGIT_COLORS[i % 3]})`,
        "--o": (big ? rnd(0.12, 0.24) : rnd(0.25, 0.5)).toFixed(2), // larger digits are fainter
        "--dx": `${rnd(-60, 60).toFixed(0)}px`,
        "--dy": `${rnd(-70, 70).toFixed(0)}px`,
        "--dur": `${(big ? rnd(11, 16) : rnd(7, 11)).toFixed(1)}s`,
        "--delay": `${rnd(0, 2.2).toFixed(2)}s`,
      },
    };
  });
}

export default function HelloSplash({ onLeave, onDone }) {
  const reduce = useReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const [fontReady, setFontReady] = useState(false);
  const [digits] = useState(() => makeDigits(28));
  const leavingRef = useRef(false);
  const timers = useRef([]);
  const cb = useRef({ onLeave, onDone });
  const skipRef = useRef(null);

  useEffect(() => {
    cb.current = { onLeave, onDone };
  });

  // All timers live here and are cleared on unmount, so replay and StrictMode never double-fire.
  const later = useCallback((fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    later(() => cb.current.onLeave?.(), reduce ? 150 : HERO_AT_MS);
    later(() => cb.current.onDone?.(), reduce ? 400 : DONE_MS);
  }, [later, reduce]);

  // Wait for the pixel font (bounded), then a short beat of empty space before the first character.
  useEffect(() => {
    let live = true;
    const ready = () => live && later(() => setFontReady(true), reduce ? 0 : 350);
    Promise.race([
      document.fonts.load('1em "Tiny5 Duo"'),
      new Promise((r) => setTimeout(r, FONT_WAIT_MS)),
    ]).then(ready, ready);
    return () => {
      live = false;
    };
  }, [later, reduce]);

  const onTyped = useCallback(() => later(leave, HOLD_MS), [later, leave]);

  // Lock scrolling while the intro is up.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = [html.style.overflow, body.style.overflow];
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev[0];
      body.style.overflow = prev[1];
    };
  }, []);

  // Escape skips; the Skip button takes focus for keyboard users.
  useEffect(() => {
    skipRef.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === "Escape" && leave();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave]);

  const fade = { duration: reduce ? 0.2 : FADE_MS / 1000, ease: [0.4, 0, 0.2, 1] };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden px-5"
      style={{ pointerEvents: leaving ? "none" : "auto" }}
    >
      {/* Binary digits: decoration only, fades out gradually with the statement */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={leaving ? { ...fade, duration: reduce ? 0.2 : 0.9 } : { duration: reduce ? 0.2 : 1.2 }}
      >
        {digits.map((d) => (
          <span key={d.key} className="bin font-pixel" style={d.style}>
            {d.ch}
          </span>
        ))}
      </motion.div>

      <button
        ref={skipRef}
        type="button"
        onClick={leave}
        className="glass absolute right-4 top-4 rounded-full px-4 py-2 text-sm font-medium text-ink transition active:scale-95 hover:bg-ink/10 sm:right-6 sm:top-6"
      >
        Skip
      </button>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={leaving ? fade : { duration: 0.4 }}
      >
        <Typed start={fontReady} reduce={reduce} onComplete={onTyped} />
      </motion.div>
    </div>
  );
}
