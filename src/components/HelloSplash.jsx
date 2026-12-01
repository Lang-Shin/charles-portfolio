import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// Bold monoline script "hello" drawn as one continuous stroke.
const HELLO_PATH =
  "M 48 158 C 85 130, 132 82, 140 46 C 145 24, 122 22, 114 48 C 102 86, 92 145, 88 176 C 96 142, 118 118, 136 120 C 152 122, 146 154, 152 168 C 160 182, 186 178, 206 160 C 226 142, 232 116, 214 114 C 196 112, 184 142, 194 166 C 204 184, 238 180, 268 152 C 302 120, 326 74, 332 46 C 337 24, 314 22, 306 48 C 294 86, 286 142, 298 168 C 308 184, 338 178, 366 150 C 398 118, 422 74, 428 46 C 433 24, 410 22, 402 48 C 390 86, 382 142, 394 168 C 406 186, 438 176, 456 146 C 470 122, 496 112, 514 124 C 532 136, 526 168, 504 176 C 482 184, 462 166, 468 140 C 474 116, 502 110, 524 120 C 538 126, 552 122, 562 112";

const HOLD_MS = 500;
const DRAW_S = 2.0;
const DOT_DELAY_S = 1.85;
const EASE = [0.25, 0.1, 0.25, 1];

export default function HelloSplash({ onDone }) {
  const reduce = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef();

  // After drawing completes: hold, then trigger exit.
  useEffect(() => {
    if (!drawn) return;
    timer.current = setTimeout(() => setLeaving(true), HOLD_MS);
    return () => clearTimeout(timer.current);
  }, [drawn]);

  // Lock scroll while the splash is visible.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const skip = () => {
    clearTimeout(timer.current);
    setLeaving(true);
  };

  const draw = reduce ? 0.4 : DRAW_S;

  return (
    <motion.div
      role="dialog"
      aria-label="Welcome"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-oat"
      initial={{ y: 0, opacity: 1 }}
      animate={
        leaving
          ? reduce
            ? { opacity: 0 }
            : { y: "-100%", opacity: 0 }
          : { y: 0, opacity: 1 }
      }
      transition={
        reduce
          ? { duration: 0.3 }
          : { y: { type: "spring", stiffness: 120, damping: 20 }, opacity: { duration: 0.6, delay: 0.1 } }
      }
      onAnimationComplete={() => leaving && onDone()}
    >
      <button
        onClick={skip}
        className="absolute right-4 top-4 rounded-full border border-forest/20 px-3 py-1 text-xs font-medium text-forest/70 transition hover:border-tomato hover:text-tomato sm:right-6 sm:top-6"
      >
        Skip
      </button>

      <svg
        viewBox="0 0 640 240"
        className="h-auto w-[300px] overflow-visible sm:w-[440px] md:w-[540px]"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d={HELLO_PATH}
          fill="none"
          stroke="#1D4A35"
          strokeWidth="26"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            pathLength: { duration: draw, ease: EASE },
            opacity: { duration: 0.2 },
          }}
          onAnimationComplete={() => setDrawn(true)}
        />
        <motion.circle
          cx="560"
          cy="168"
          r="14"
          fill="#F2462E"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: reduce ? 0.3 : DOT_DELAY_S, type: "spring", stiffness: 320, damping: 18 }}
          style={{ transformOrigin: "560px 168px" }}
        />
      </svg>
    </motion.div>
  );
}



