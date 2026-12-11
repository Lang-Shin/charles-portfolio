import { useEffect, useRef } from "react";
import { motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

/**
 * Profile portrait: the cut-out photo standing in front of layered light, two tilted orbits and an
 * outlined monogram. No frame, no card.
 *
 * Depth, back to front: monogram -> light -> orbits -> photo. The whole stage sits in a 1200px
 * perspective and leans a few degrees toward the pointer; each layer also shifts by its own amount
 * so the layers separate. The photo is cropped to its subject with percentage offsets (the PNG has
 * wide transparent margins), inside fixed-ratio boxes, so nothing shifts while it loads.
 *
 * Motion is transform and opacity only. Pointer effects run for a fine, hovering pointer while the
 * stage is on screen, and everything is off under prefers-reduced-motion.
 */
const EASE = [0.22, 1, 0.36, 1];
const SPRING = { stiffness: 55, damping: 18, mass: 0.7 };

export default function Portrait({ src, alt, monogram = "" }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const onScreen = useInView(ref, { amount: 0.1 });
  const show = inView || reduce;

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, SPRING);
  const sy = useSpring(py, SPRING);

  const rotateY = useTransform(sx, (v) => v * 5);
  const rotateX = useTransform(sy, (v) => v * -3.5);
  const monoX = useTransform(sx, (v) => v * 22);
  const monoY = useTransform(sy, (v) => v * 14);
  const lightX = useTransform(sx, (v) => v * -24);
  const lightY = useTransform(sy, (v) => v * -16);
  const orbitX = useTransform(sx, (v) => v * 12);
  const orbitY = useTransform(sy, (v) => v * 8);
  const photoX = useTransform(sx, (v) => v * -8);
  const photoY = useTransform(sy, (v) => v * -5);

  useEffect(() => {
    if (reduce || !onScreen) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      px.set((e.clientX / window.innerWidth - 0.5) * 2);
      py.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    const rest = () => {
      px.set(0);
      py.set(0);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", rest);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", rest);
    };
  }, [reduce, onScreen, px, py]);

  const enter = (delay, from = { opacity: 0, y: 32, scale: 0.97 }) => ({
    initial: reduce ? false : from,
    animate: show ? { opacity: 1, y: 0, scale: 1 } : from,
    transition: { duration: 1.2, ease: EASE, delay: reduce ? 0 : 1 + delay },
  });
  const spin = (duration, from, to) =>
    reduce ? undefined : { rotate: [from, to], transition: { duration, ease: "linear", repeat: Infinity } };

  return (
    <div
      ref={ref}
      className="group relative mx-auto aspect-square w-full max-w-[34rem] select-none [perspective:1200px] lg:-mr-[6%] lg:w-[112%] lg:max-w-none"
    >
      <motion.div className="absolute inset-0 [transform-style:preserve-3d]" style={{ rotateX, rotateY }}>
        {/* Outlined monogram, deepest layer */}
        {monogram && (
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: monoX, y: monoY }}>
            <motion.div {...enter(0.1)} className="absolute -left-[4%] top-[2%]">
              <span className="text-outline-soft block text-[clamp(8rem,22vw,17rem)] font-extrabold leading-none tracking-[-0.06em]">
                {monogram}
              </span>
            </motion.div>
          </motion.div>
        )}

        {/* Light: one cool pool behind the head, one low on the floor */}
        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: lightX, y: lightY }}>
          <motion.div className="absolute inset-0" {...enter(0.2, { opacity: 0, y: 0, scale: 0.9 })}>
            <div className="absolute inset-0 opacity-90 transition-opacity duration-700 group-hover:opacity-100 motion-reduce:transition-none">
              <motion.div
                className="absolute inset-0"
                animate={reduce ? undefined : { opacity: [0.75, 1], scale: [1, 1.05], transition: { duration: 9, ease: "easeInOut", repeat: Infinity, repeatType: "mirror" } }}
                style={{
                  background:
                    "radial-gradient(38% 38% at 40% 40%, rgba(97,217,233,0.17), transparent 72%), radial-gradient(60% 18% at 42% 94%, rgba(244,244,245,0.07), transparent 75%)",
                }}
              />
            </div>
          </motion.div>
        </motion.div>

        {/* Two orbits, tipped back in 3D so they read as rings in space rather than flat circles */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]"
          style={{ x: orbitX, y: orbitY }}
        >
          <motion.div className="absolute inset-0 [transform-style:preserve-3d]" {...enter(0.3, { opacity: 0, y: 0, scale: 0.94 })}>
            <div className="absolute left-[-6%] top-[0%] h-[92%] w-[92%] [transform-style:preserve-3d] [transform:rotateX(66deg)_rotateZ(-18deg)]">
              <motion.div className="h-full w-full rounded-full border border-ink/25" animate={spin(90, 0, 360)} />
            </div>
            <div className="absolute left-[2%] top-[6%] h-[76%] w-[76%] [transform-style:preserve-3d] [transform:rotateX(66deg)_rotateZ(-18deg)_translateZ(-30px)]">
              <motion.div className="h-full w-full rounded-full border border-dashed border-accent/35" animate={spin(140, 360, 0)} />
            </div>
          </motion.div>
        </motion.div>

        {/* Portrait: cropped to the subject, softened along the bottom and the cut edge of the arm */}
        <motion.div
          className="absolute inset-x-0 bottom-0 z-10"
          style={{ x: photoX, y: photoY }}
        >
          <motion.div {...enter(0.4, { opacity: 0, y: 40, scale: 0.97 })} className="origin-bottom">
            <div
              className="portrait-mask relative origin-bottom transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
              style={{ aspectRatio: "1080 / 811" }}
            >
              <img
                src={src}
                alt={alt}
                width="1280"
                height="961"
                loading="lazy"
                decoding="async"
                draggable="false"
                className="absolute max-w-none"
                style={{ width: "118.52%", height: "118.5%", left: "-18.52%", top: "-18.5%" }}
              />
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}
