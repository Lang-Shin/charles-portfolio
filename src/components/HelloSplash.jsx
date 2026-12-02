import { useCallback, useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// One continuous, thin cursive stroke spelling "hello" (viewBox 0 0 520 220).
const HELLO_PATH =
  "M 36 172 C 66 166 108 112 134 52 C 142 30 124 26 118 46 C 106 86 90 140 86 172 " +
  "C 95 140 112 114 134 114 C 156 114 150 150 152 164 C 154 178 170 176 184 164 " +
  "C 200 148 222 122 214 113 C 204 102 178 124 176 150 C 174 172 196 180 216 168 C 230 160 238 150 246 140 " +
  "C 262 112 282 66 292 44 C 298 30 282 28 276 46 C 264 82 254 140 258 164 C 260 178 276 176 292 160 " +
  "C 310 140 338 72 354 44 C 360 30 344 28 338 46 C 326 82 316 140 320 164 C 322 178 340 176 358 162 " +
  "C 372 150 386 126 406 118 C 426 110 440 128 432 152 C 426 172 398 178 394 154 C 391 134 410 116 432 116 " +
  "C 448 116 462 120 480 106";

const LEAVE_AT_MS = 3100; // draw 0.35-2.05s, dot 1.9s, sweep 2.2-2.9s, short hold
const LEAVE_AT_REDUCED_MS = 1200;
const EXIT_FALLBACK_MS = 1400; // guarantees the overlay is removed even if animation callbacks never fire

const SPRING = { type: "spring", stiffness: 120, damping: 20 };

export default function HelloSplash({ onLeave, onDone }) {
  const reduce = useReducedMotion();
  const uid = "hs" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const doneRef = useRef(false);
  const cb = useRef({ onLeave, onDone });
  const skipRef = useRef(null);

  useEffect(() => {
    cb.current = { onLeave, onDone };
  });

  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    cb.current.onLeave?.();
  }, []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    cb.current.onDone?.();
  }, []);

  // Single scheduled exit. Cleared on unmount so replay/StrictMode never double-fires.
  useEffect(() => {
    const t = setTimeout(leave, reduce ? LEAVE_AT_REDUCED_MS : LEAVE_AT_MS);
    return () => clearTimeout(t);
  }, [leave, reduce]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(finish, EXIT_FALLBACK_MS);
    return () => clearTimeout(t);
  }, [leaving, finish]);

  // Lock scrolling only while the intro is fully visible.
  useEffect(() => {
    if (leaving) return;
    const html = document.documentElement;
    const body = document.body;
    const prev = [html.style.overflow, body.style.overflow];
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev[0];
      body.style.overflow = prev[1];
    };
  }, [leaving]);

  // Escape skips; focus the Skip button for keyboard users.
  useEffect(() => {
    skipRef.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === "Escape" && leave();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave]);

  const t = (delay, duration, ease = [0.4, 0, 0.2, 1]) =>
    reduce ? { duration: 0.2 } : { delay, duration, ease };

  const bodyId = `${uid}-body`;
  const dotId = `${uid}-dot`;
  const sweepId = `${uid}-sweep`;
  const maskId = `${uid}-mask`;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-canvas"
      style={{ pointerEvents: leaving ? "none" : "auto" }}
      initial={{ opacity: 1 }}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: leaving ? 0.8 : 0, ease: [0.4, 0, 0.2, 1] }}
      onAnimationComplete={() => leaving && finish()}
    >
      {/* Ambient light: a soft violet and cyan pool behind the lettering and a faint warm edge. */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduce ? 0.2 : 1.1, ease: "easeOut" }}
        style={{
          background:
            "radial-gradient(40rem 26rem at 50% 48%, rgba(139,92,246,0.22), transparent 65%), radial-gradient(34rem 24rem at 82% 8%, rgba(34,211,238,0.1), transparent 70%), radial-gradient(30rem 22rem at 10% 95%, rgba(34,211,238,0.05), transparent 70%)",
        }}
      />

      <button
        ref={skipRef}
        type="button"
        onClick={leave}
        className="glass absolute right-4 top-4 rounded-full px-4 py-2 text-sm font-medium text-ink transition active:scale-95 hover:bg-ink/10 sm:right-6 sm:top-6"
      >
        Skip
      </button>

      <motion.div
        animate={leaving && !reduce ? { scale: 1.05, y: -14 } : { scale: 1, y: 0 }}
        transition={SPRING}
      >
        <svg
          viewBox="0 0 520 220"
          className="h-auto w-[300px] overflow-visible sm:w-[420px] md:w-[500px]"
          fill="none"
          role="img"
          aria-label="hello"
        >
          <defs>
            <linearGradient id={bodyId} x1="0" y1="0" x2="520" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#67e8f9" stopOpacity="0.95" />
              <stop offset="0.5" stopColor="#a78bfa" stopOpacity="0.92" />
              <stop offset="1" stopColor="#f0abfc" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id={sweepId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={dotId} cx="0.34" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#a5f3fc" />
              <stop offset="0.5" stopColor="#22d3ee" />
              <stop offset="1" stopColor="#0e7490" />
            </radialGradient>
            <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="520" height="220">
              <path d={HELLO_PATH} stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            </mask>
          </defs>

          {/* soft contact shadow (wide, low-opacity stroke instead of a blur filter) */}
          <motion.path
            d={HELLO_PATH}
            transform="translate(0 7)"
            stroke="#8b5cf6"
            strokeOpacity="0.35"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={t(0.35, 1.7, [0.45, 0.05, 0.25, 1])}
          />
          {/* edge reflection: lighter rim around the glass body */}
          <motion.path
            d={HELLO_PATH}
            stroke="#fffaf0"
            strokeOpacity="0.55"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={t(0.35, 1.7, [0.45, 0.05, 0.25, 1])}
          />
          {/* translucent gradient body, the main write-on stroke */}
          <motion.path
            d={HELLO_PATH}
            stroke={`url(#${bodyId})`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              pathLength: t(0.35, 1.7, [0.45, 0.05, 0.25, 1]),
              opacity: { duration: 0.25, delay: reduce ? 0 : 0.35 },
            }}
          />
          {/* specular highlight that trails the stroke */}
          <motion.path
            d={HELLO_PATH}
            transform="translate(-1.4 -1.8)"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.7 }}
            transition={{
              pathLength: t(0.7, 1.6, [0.45, 0.05, 0.25, 1]),
              opacity: { delay: reduce ? 0 : 0.8, duration: 0.8 },
            }}
          />

          {/* travelling light reflection, clipped to the lettering */}
          {!reduce && (
            <g mask={`url(#${maskId})`}>
              <motion.rect
                x={-120}
                y={0}
                width={80}
                height={220}
                fill={`url(#${sweepId})`}
                style={{ skewX: -20 }}
                initial={{ x: -120, opacity: 0 }}
                animate={{ x: 600, opacity: [0, 1, 1, 0] }}
                transition={{
                  x: { delay: 2.2, duration: 0.8, ease: [0.4, 0, 0.2, 1] },
                  opacity: { delay: 2.2, duration: 0.8, times: [0, 0.15, 0.85, 1] },
                }}
              />
            </g>
          )}

          {/* glass period */}
          <motion.g
            style={{ originX: 0.5, originY: 0.5 }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={reduce ? { duration: 0.2, delay: 0.3 } : { delay: 1.9, type: "spring", stiffness: 260, damping: 20 }}
          >
            <circle cx="468" cy="172" r="12" fill="#22d3ee" fillOpacity="0.3" transform="translate(0 4)" />
            <circle cx="468" cy="170" r="10.5" fill={`url(#${dotId})`} />
            <circle cx="468" cy="170" r="10.5" stroke="#fff" strokeOpacity="0.45" strokeWidth="1" />
            <ellipse cx="462.5" cy="166" rx="3.6" ry="2.2" fill="#fff" fillOpacity="0.75" transform="rotate(-30 462.5 166)" />
          </motion.g>
        </svg>
      </motion.div>
    </motion.div>
  );
}
