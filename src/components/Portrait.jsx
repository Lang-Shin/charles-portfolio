import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

/**
 * Profile portrait: the cut-out photo floating in front of an outlined monogram, soft light and two
 * tilted orbits. No frame, no card.
 *
 * Three responsibilities, three separate elements, so no transform overrides another:
 *   1. OUTER wrapper      stationary. Layout, the scroll measurement and the pointer events.
 *   2. SCROLL wrapper     one per layer. Opacity, entrance rotation, scale, lift and blur, all read
 *                         from the page scroll (never from a timer).
 *   3. INTERACTION wrapper  inside each scroll wrapper. Cursor tilt, depth and parallax.
 * Opacity is animated only by the scroll wrappers, once per layer, and nothing above them fades,
 * so values never multiply.
 *
 * Scroll mapping. `progress` is 0 when the stage's top edge reaches the bottom of the viewport and
 * 1 when its bottom edge reaches the top. A stage about 70% of the viewport tall is centred at 0.5:
 *   0.00 ... 0.45  layers emerge, each over its own slightly offset range (monogram first, then
 *                  light and orbits, then the portrait), so they separate in depth
 *   0.45 ... 0.68  everything fully visible and sharp: the main viewing area
 *   0.68 ... 0.95  layers fade out as the stage leaves through the top
 * The mapping is symmetric: scrolling up retraces it, and stopping mid-way holds that state.
 * `progress` passes through a critically damped spring (stiffness 80, mass 0.8 -> damping 16), so
 * the motion is fluid and never overshoots.
 *
 * Portrait entrance: opacity 0->1, y 65->0px, scale .88->1, rotateY -22->0deg, blur 5->0px in a
 * 1200px perspective. Blur exists only during the entrance and is removed (filter: none) at rest.
 *
 * Cursor tilt: pointer normalised to -1..1 against the stationary outer wrapper, written straight
 * into motion values (no React state). Mouse only. prefers-reduced-motion: no scroll or pointer
 * effects and no ambient loops; the composition is static and fully visible.
 */
const POINTER_SPRING = { stiffness: 100, damping: 25, mass: 0.8 };
const SCROLL_SPRING = { stiffness: 80, damping: 16, mass: 0.8 }; // critical: 2 * sqrt(80 * 0.8) = 16
const TILT = { rotateX: 10, rotateY: 12, scale: 0.05, depth: 30 };
const PERSPECTIVE = 1200;

// Small floating glass labels around the portrait. Positions keep clear of the face (about 28-52% across,
// 30-58% down of the stage). Each label drifts on its own cycle (.float-a/b/c in index.css).
const GLYPH = {
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
};
const LABELS = [
  { text: "Full-stack Development", glyph: "code", pos: "right-0 top-[22%]", float: "float-a" },
  { text: "Business Automation", glyph: "bolt", pos: "right-[-1%] top-[39%]", float: "float-b" },
  { text: "Exploring AI & ML", glyph: "spark", pos: "left-[27%] top-[5%]", float: "float-c" },
];

const clamp1 = (v) => (v < -1 ? -1 : v > 1 ? 1 : v);

/** 0 -> 1 over [a0, a1], held, then 1 -> 0 over [b0, b1]. */
function useFade(progress, a0, a1, b0, b1) {
  return useTransform(progress, [a0, a1, b0, b1], [0, 1, 1, 0]);
}

export default function Portrait({ src, alt, monogram = "" }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);

  // ---- scroll ----
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const progress = useSpring(scrollYProgress, SCROLL_SPRING);

  const monoOpacity = useFade(progress, 0.02, 0.3, 0.7, 0.95);
  const monoParallax = useTransform(progress, [0, 1], [40, -40]);

  const lightOpacity = useFade(progress, 0.08, 0.38, 0.7, 0.95);

  const ringOpacity = useFade(progress, 0.06, 0.36, 0.68, 0.93);
  const ringScale = useTransform(progress, [0.06, 0.4], [0.9, 1]);
  const ringSpin = useTransform(progress, [0.06, 0.45], [-30, 0]);

  const labelOpacity = useFade(progress, 0.2, 0.46, 0.68, 0.92);
  const labelLift = useTransform(progress, [0.2, 0.46, 0.68, 0.92], [24, 0, 0, -14]);
  const photoOpacity = useFade(progress, 0.12, 0.42, 0.68, 0.92);
  const photoLift = useTransform(progress, [0.12, 0.45, 0.68, 0.92], [65, 0, 0, -24]);
  const photoScaleIn = useTransform(progress, [0.12, 0.45], [0.88, 1]);
  const photoTurn = useTransform(progress, [0.12, 0.45], [-22, 0]);
  const photoBlur = useTransform(progress, [0.12, 0.38], [5, 0], { clamp: true });
  const photoFilter = useTransform(photoBlur, (b) => (b < 0.05 ? "none" : `blur(${b.toFixed(2)}px)`));

  // ---- pointer ----
  const px = useSpring(0, POINTER_SPRING); // -1 (left) .. 1 (right) across the outer wrapper
  const py = useSpring(0, POINTER_SPRING); // -1 (top) .. 1 (bottom)
  const hover = useSpring(0, POINTER_SPRING); // 0 at rest, 1 while hovered

  const rotateY = useTransform(px, (v) => v * TILT.rotateY);
  const rotateX = useTransform(py, (v) => v * -TILT.rotateX);
  const photoX = useTransform(px, (v) => v * 12);
  const photoY = useTransform(py, (v) => v * 8);
  const photoZ = useTransform(hover, (v) => v * TILT.depth);
  const photoScale = useTransform(hover, (v) => 1 + v * TILT.scale);
  const ringX = useTransform(px, (v) => v * -10);
  const ringY = useTransform(py, (v) => v * -7);
  const ringRotY = useTransform(px, (v) => v * 4);
  const ringRotX = useTransform(py, (v) => v * -3);
  const lightX = useTransform(px, (v) => v * -16);
  const lightY = useTransform(py, (v) => v * -11);
  const labelX = useTransform(px, (v) => v * 18);
  const labelY = useTransform(py, (v) => v * 12);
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
  // Scroll styles are dropped entirely under reduced motion: everything is simply there.
  const s = (style) => (reduce ? undefined : style);
  const persp = { transformPerspective: PERSPECTIVE };

  return (
    <div
      ref={ref}
      onPointerEnter={track}
      onPointerMove={track}
      onPointerLeave={rest}
      className="group relative mx-auto aspect-square w-full max-w-[34rem] select-none lg:max-w-none"
    >
      {/* Outlined monogram, deepest layer */}
      {monogram && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={s({ opacity: monoOpacity, y: monoParallax })}
        >
          <motion.div className="absolute inset-0" style={{ x: monoX, y: monoY }}>
            <div className="absolute -right-[2%] top-0">
              <span className="text-outline-soft block text-[clamp(6rem,14vw,11rem)] font-extrabold leading-none tracking-[-0.06em]">
                {monogram}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Light: one cool pool behind the head, one low on the floor */}
      <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={s({ opacity: lightOpacity })}>
        <motion.div className="absolute inset-0" style={{ x: lightX, y: lightY }}>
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

      {/* Two orbits, tipped back in 3D so they read as rings in space. They fade in while
          unwinding from a 30 degree turn. */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={s({ opacity: ringOpacity, scale: ringScale, rotate: ringSpin })}
      >
        <motion.div
          className="absolute inset-0 [perspective:1200px]"
          style={{ ...persp, x: ringX, y: ringY, rotateX: ringRotX, rotateY: ringRotY }}
        >
          <div className="absolute left-[-6%] top-[0%] h-[92%] w-[92%] [transform-style:preserve-3d] [transform:rotateX(66deg)_rotateZ(-18deg)]">
            <motion.div className="h-full w-full rounded-full border border-ink/25" animate={spin(90, 0, 360)} />
          </div>
          <div className="absolute left-[2%] top-[6%] h-[76%] w-[76%] [transform-style:preserve-3d] [transform:rotateX(66deg)_rotateZ(-18deg)_translateZ(-30px)]">
            <motion.div className="h-full w-full rounded-full border border-dashed border-accent/35" animate={spin(140, 360, 0)} />
          </div>
        </motion.div>
      </motion.div>

      {/* Portrait: the foreground layer. Cropped to the subject, softened along the bottom and the
          cut edge of the arm. */}
      <motion.div
        className="absolute inset-x-0 bottom-0 z-10 will-change-transform"
        style={s({ ...persp, opacity: photoOpacity, y: photoLift, scale: photoScaleIn, rotateY: photoTurn, filter: photoFilter })}
      >
        {/* Soft directional shadow: the subject casts a dark pool toward the name (to the left and a little
            down), so the letters running behind the portrait read as sitting further back. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[22%] bottom-[2%] top-[6%] w-[70%]"
          style={{ background: "radial-gradient(60% 62% at 62% 52%, rgba(3,4,7,0.78), rgba(3,4,7,0.42) 45%, transparent 75%)" }}
        />
        <motion.div
          style={{ ...persp, x: photoX, y: photoY, z: photoZ, rotateX, rotateY, scale: photoScale, transformOrigin: "50% 50%" }}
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
      </motion.div>

      {/* Floating glass labels, in front of the photo and clear of the face */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-20"
        style={s({ opacity: labelOpacity, y: labelLift })}
      >
        <motion.div className="absolute inset-0" style={{ x: labelX, y: labelY }}>
          {LABELS.map((l) => (
            <span key={l.text} className={`absolute ${l.pos}`}>
              <span
                className={`${l.float} flex items-center gap-1.5 whitespace-nowrap rounded-full border border-ink/15 bg-ink/[0.06] px-2.5 py-1 text-[0.65rem] font-medium tracking-wide text-ink/90 backdrop-blur-md sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-accent" aria-hidden="true">
                  <path d={GLYPH[l.glyph]} />
                </svg>
                {l.text}
              </span>
            </span>
          ))}
        </motion.div>
      </motion.div>    </div>
  );
}