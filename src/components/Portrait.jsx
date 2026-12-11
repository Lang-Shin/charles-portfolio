import { useEffect } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

/**
 * Hero portrait: the cut-out photo set into layered light and orbital lines. No frame, no card.
 *
 * Depth, back to front: ambient glow (moves most) -> orbital rings -> portrait (moves least).
 * The stage is square; the photo is cropped to its subject by percentage offsets, so the empty
 * transparent margins of the PNG do not take layout space. Aspect ratios are fixed, so nothing
 * shifts while the image loads.
 *
 * Motion is transform and opacity only. Pointer parallax runs only for a fine, hovering pointer
 * (never touch), and every loop and pointer effect is off under prefers-reduced-motion.
 */
const EASE = [0.22, 1, 0.36, 1];

// Head sits at about (40%, 46%) of the stage; the rings are centred there.
const RING_A = "M 2 52 A 38 14 0 1 0 78 52 A 38 14 0 1 0 2 52 Z";

export default function Portrait({ src, alt, ready }) {
  const reduce = useReducedMotion();

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 60, damping: 18, mass: 0.6 });

  const glowX = useTransform(sx, (v) => v * -26);
  const glowY = useTransform(sy, (v) => v * -20);
  const ringX = useTransform(sx, (v) => v * 14);
  const ringY = useTransform(sy, (v) => v * 10);
  const photoX = useTransform(sx, (v) => v * -7);
  const photoY = useTransform(sy, (v) => v * -5);

  useEffect(() => {
    if (reduce) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches) return;
    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      px.set((e.clientX / window.innerWidth - 0.5) * 2);
      py.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    const onLeave = () => {
      px.set(0);
      py.set(0);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce, px, py]);

  const show = ready || reduce;
  const enter = (delay) => ({
    initial: reduce ? false : { opacity: 0, y: 36, scale: 0.96 },
    animate: show ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 36, scale: 0.96 },
    transition: { duration: 1.1, ease: EASE, delay: reduce ? 0 : delay },
  });

  const loop = (values, duration) =>
    reduce ? undefined : { ...values, transition: { duration, ease: "easeInOut", repeat: Infinity, repeatType: "mirror" } };

  return (
    <div
      className="group relative mx-auto aspect-square w-full max-w-[34rem] select-none lg:-ml-[8%] lg:w-[114%] lg:max-w-none"
    >
      {/* Ambient glow */}
      <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: glowX, y: glowY }}>
        <motion.div className="absolute inset-0" {...enter(0.1)}>
          <div className="absolute inset-0 opacity-85 transition-opacity duration-700 group-hover:opacity-100 motion-reduce:transition-none">
            <motion.div
              className="absolute inset-0"
              animate={loop({ opacity: [0.7, 1], scale: [1, 1.07] }, 8)}
              style={{
                background:
                  "radial-gradient(46% 46% at 36% 56%, rgba(34,211,238,0.30), transparent 70%), radial-gradient(52% 52% at 70% 30%, rgba(139,92,246,0.38), transparent 70%)",
              }}
            />
          </div>
        </motion.div>
      </motion.div>

      {/* Orbital rings */}
      <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: ringX, y: ringY }}>
        <motion.div className="absolute inset-0" {...enter(0.25)}>
          <motion.div className="absolute inset-0" animate={loop({ rotate: [-3, 3] }, 22)}>
            <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="ring-a" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#22d3ee" stopOpacity="0.75" />
                  <stop offset="0.55" stopColor="#a78bfa" stopOpacity="0.25" />
                  <stop offset="1" stopColor="#8b5cf6" stopOpacity="0.7" />
                </linearGradient>
                <linearGradient id="ring-b" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#a78bfa" stopOpacity="0.6" />
                  <stop offset="1" stopColor="#22d3ee" stopOpacity="0.15" />
                </linearGradient>
              </defs>
              <circle cx="40" cy="46" r="34" stroke="url(#ring-b)" strokeWidth="0.25" />
              <circle cx="40" cy="46" r="44" stroke="rgba(238,242,255,0.14)" strokeWidth="0.2" strokeDasharray="0.6 2.4" />
              <g transform="rotate(-24 40 46) translate(0 -6)">
                <path d={RING_A} stroke="url(#ring-a)" strokeWidth="0.35" />
                {!reduce && (
                  <circle r="1" fill="#22d3ee" style={{ filter: "drop-shadow(0 0 1.6px #22d3ee)" }}>
                    <animateMotion dur="28s" repeatCount="indefinite" path={RING_A} />
                  </circle>
                )}
              </g>
              <g transform="rotate(20 40 46)">
                <ellipse cx="40" cy="46" rx="46" ry="17" stroke="url(#ring-b)" strokeWidth="0.25" />
              </g>
              {/* A short measured arc with ticks: reads as instrument, not decoration */}
              <path d="M 6 46 A 34 34 0 0 1 14 24" stroke="#22d3ee" strokeOpacity="0.6" strokeWidth="0.5" strokeLinecap="round" />
            </svg>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Portrait: cropped to the subject, softened at the bottom and at the cut edge of the arm */}
      <motion.div className="absolute inset-x-0 bottom-0 z-10" style={{ x: photoX, y: photoY }}>
        <motion.div {...enter(0.35)} className="origin-bottom">
          <div
            className="portrait-mask relative origin-bottom transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
            style={{ aspectRatio: "1080 / 811" }}
          >
            <img
              src={src}
              alt={alt}
              width="1280"
              height="961"
              fetchPriority="high"
              decoding="async"
              draggable="false"
              className="absolute max-w-none"
              style={{ width: "118.52%", height: "118.5%", left: "-18.52%", top: "-18.5%" }}
            />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
