import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

/**
 * Profile portrait: the cut-out photo floating in front of an outlined monogram, soft light and two
 * tilted orbits. No frame, no card.
 *
 * Interaction. The outer wrapper is stationary and owns the pointer events; every moving layer is a
 * child of it, so the hit area never shifts and the cursor cannot flicker at the edges. The pointer
 * is normalised to -1..1 against that wrapper and written straight into motion values (no React
 * state, no re-render per move). Springs smooth everything, including the return to rest.
 *
 * Depth, back to front, with how much each layer reacts:
 *   monogram  slight drift, opposite to the cursor   (furthest away, moves least)
 *   light     moderate drift, opposite
 *   orbits    moderate drift, opposite, plus a small tilt of their plane
 *   photo     full tilt in a 1200px perspective, follows the cursor, rises 30px toward the viewer
 *             and grows 5% while hovered
 * Opposite directions for the back layers make the photo read as floating in front of them.
 *
 * Scroll-linked opacity belongs to the ScrollFade that wraps this component in Profile.jsx; nothing
 * in here animates opacity in response to scrolling. Pointer tilt only for a mouse; touch and
 * prefers-reduced-motion get the static composition (the slow ambient loops are off for reduced motion).
 */
const SPRING = { stiffness: 100, damping: 25, mass: 0.8 };
const TILT = { rotateX: 10, rotateY: 12, scale: 0.05, depth: 30 };

const clamp1 = (v) => (v < -1 ? -1 : v > 1 ? 1 : v);

export default function Portrait({ src, alt, monogram = "" }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);

  const px = useSpring(0, SPRING); // cursor across the wrapper, -1 (left) .. 1 (right)
  const py = useSpring(0, SPRING); // -1 (top) .. 1 (bottom)
  const hover = useSpring(0, SPRING); // 0 at rest, 1 while hovered

  // photo
  const rotateY = useTransform(px, (v) => v * TILT.rotateY);
  const rotateX = useTransform(py, (v) => v * -TILT.rotateX);
  const photoX = useTransform(px, (v) => v * 12);
  const photoY = useTransform(py, (v) => v * 8);
  const photoZ = useTransform(hover, (v) => v * TILT.depth);
  const photoScale = useTransform(hover, (v) => 1 + v * TILT.scale);
  // orbits
  const ringX = useTransform(px, (v) => v * -10);
  const ringY = useTransform(py, (v) => v * -7);
  const ringRotY = useTransform(px, (v) => v * 4);
  const ringRotX = useTransform(py, (v) => v * -3);
  // light and monogram
  const lightX = useTransform(px, (v) => v * -16);
  const lightY = useTransform(py, (v) => v * -11);
  const monoX = useTransform(px, (v) => v * -5);
  const monoY = useTransform(py, (v) => v * -3);

  const track = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    px.set(clamp1(((e.clientX - r.left) / r.width - 0.5) * 2));
    py.set(clamp1(((e.clientY - r.top) / r.height - 0.5) * 2));
    hover.set(1);
  };
  const rest = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    px.set(0);
    py.set(0);
    hover.set(0);
  };

  const spin = (duration, from, to) =>
    reduce ? undefined : { rotate: [from, to], transition: { duration, ease: "linear", repeat: Infinity } };

  return (
    <div
      ref={ref}
      onPointerEnter={track}
      onPointerMove={track}
      onPointerLeave={rest}
      className="group relative mx-auto aspect-square w-full max-w-[34rem] select-none [perspective:1200px] lg:-mr-[6%] lg:w-[112%] lg:max-w-none"
    >
      {/* Outlined monogram, deepest layer */}
      {monogram && (
        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: monoX, y: monoY }}>
          <div className="absolute -left-[4%] top-[2%]">
            <span className="text-outline-soft block text-[clamp(8rem,22vw,17rem)] font-extrabold leading-none tracking-[-0.06em]">
              {monogram}
            </span>
          </div>
        </motion.div>
      )}

      {/* Light: one cool pool behind the head, one low on the floor */}
      <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: lightX, y: lightY }}>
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

      {/* Two orbits, tipped back in 3D so they read as rings in space rather than flat circles */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]"
        style={{ x: ringX, y: ringY, rotateX: ringRotX, rotateY: ringRotY }}
      >
        <div className="absolute left-[-6%] top-[0%] h-[92%] w-[92%] [transform-style:preserve-3d] [transform:rotateX(66deg)_rotateZ(-18deg)]">
          <motion.div className="h-full w-full rounded-full border border-ink/25" animate={spin(90, 0, 360)} />
        </div>
        <div className="absolute left-[2%] top-[6%] h-[76%] w-[76%] [transform-style:preserve-3d] [transform:rotateX(66deg)_rotateZ(-18deg)_translateZ(-30px)]">
          <motion.div className="h-full w-full rounded-full border border-dashed border-accent/35" animate={spin(140, 360, 0)} />
        </div>
      </motion.div>

      {/* Portrait: the foreground layer. Cropped to the subject, softened along the bottom and the
          cut edge of the arm. */}
      <motion.div
        className="absolute inset-x-0 bottom-0 z-10 will-change-transform"
        style={{ x: photoX, y: photoY, z: photoZ, rotateX, rotateY, scale: photoScale, transformOrigin: "50% 50%" }}
      >
        <div className="portrait-mask relative" style={{ aspectRatio: "1080 / 811" }}>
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
    </div>
  );
}
