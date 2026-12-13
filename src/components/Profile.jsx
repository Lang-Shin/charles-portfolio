import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import { ScrollFade, Stage, Ambient } from "./ScrollReveal";
import Portrait from "./Portrait";
import { aboutHeadline, profile, profileFacts } from "../data/portfolioData";

const TILT = { rotateY: 12, rotateX: 8, x: 6, y: 4, scale: 0.04, depth: 20 };
const SPRING = { stiffness: 220, damping: 20, mass: 0.6 };

/**
 * One highlighted manifesto word. The outer span never moves: it owns the pointer events, so the
 * hit area stays put while the block tilts (no jitter at the edges). The inner span carries the 3D
 * transform. Each instance has its own motion values, so only the hovered block reacts. Pointer
 * moves write to motion values directly and cause no React re-render.
 */
function HighlightWord({ word, bg }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const px = useSpring(0, SPRING); // pointer, -1..1 across the block
  const py = useSpring(0, SPRING);
  const lift = useSpring(0, SPRING); // 0 at rest, 1 while hovered

  const rotateY = useTransform(px, (v) => v * TILT.rotateY);
  const rotateX = useTransform(py, (v) => v * -TILT.rotateX);
  const x = useTransform(px, (v) => v * TILT.x);
  const y = useTransform(py, (v) => v * TILT.y);
  const scale = useTransform(lift, (v) => 1 + v * TILT.scale);
  const z = useTransform(lift, (v) => v * TILT.depth);
  // The shadow slides opposite to the tilt and deepens with the lift.
  const shadow = useMotionTemplate`${useTransform(px, (v) => v * -14)}px ${useTransform([py, lift], ([p, l]) => 4 + l * 14 + p * -8)}px ${useTransform(lift, (v) => 4 + v * 30)}px ${useTransform(lift, (v) => v * -6)}px rgba(0, 0, 0, ${useTransform(lift, (v) => v * 0.55)})`;

  const set = (e, hovering) => {
    if (e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    px.set(hovering ? ((e.clientX - r.left) / r.width - 0.5) * 2 : 0);
    py.set(hovering ? ((e.clientY - r.top) / r.height - 0.5) * 2 : 0);
    lift.set(hovering ? 1 : 0);
  };
  const interactive = !reduce;

  return (
    <span
      ref={ref}
      onPointerEnter={interactive ? (e) => set(e, true) : undefined}
      onPointerMove={interactive ? (e) => set(e, true) : undefined}
      onPointerLeave={interactive ? (e) => set(e, false) : undefined}
      className="relative ml-[0.24em] inline-block align-middle hover:z-10"
      style={{ perspective: 1000 }}
    >
      <motion.span
        className="block px-[0.14em] py-[0.05em] leading-none text-canvas will-change-transform"
        style={{ backgroundColor: bg, rotateX, rotateY, x, y, z, scale, boxShadow: shadow }}
      >
        {word}
      </motion.span>
    </span>
  );
}

// The big name shows the first two names; the full name (with the last name and initial) stays in the accessible text.
const NAME_PARTS = profile.name.split(" ");
const NAME_LINES = [NAME_PARTS[0], NAME_PARTS[1]];

export default function Profile() {
  return (
    <section id="about" className="relative isolate overflow-x-clip px-5 py-24 text-ink sm:px-10 md:py-32 lg:px-16">
      <Ambient tone="about" />
      <div className="mx-auto max-w-[88rem]">
        {/* 1. Name and portrait. The portrait's stage reaches back under the end of the name, and
            the photo itself sits in front of it, so the two overlap a little. */}
        <div className="grid items-center gap-4 lg:grid-cols-[1.05fr_0.95fr] lg:gap-0">
          <div className="relative z-[5]">
            <ScrollFade
              as="p"
              className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
              Profile
            </ScrollFade>

            <ScrollFade lift={16}>
              <h2 className="text-[clamp(3.5rem,22vw,5.75rem)] font-extrabold leading-[0.88] tracking-[-0.045em] sm:text-[clamp(5rem,17vw,9rem)] lg:text-[clamp(7rem,14.6vw,13.5rem)]">
                <span className="sr-only">{profile.name}</span>
                {/* w-max: the gradient spans the full width of the text, even where it runs past the column
                    and under the portrait. It stays white for the first part and darkens toward the portrait. */}
                <span
                  aria-hidden="true"
                  className="block w-max bg-clip-text text-transparent"
                  style={{ backgroundImage: "linear-gradient(90deg, #f4f4f5 0%, #f4f4f5 80%, rgba(244,244,245,0.55) 100%)" }}
                >
                  {NAME_LINES.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </h2>
              <p className="mt-5 text-sm font-medium uppercase tracking-[0.28em] text-accent sm:text-base">{profile.subtitle}</p>
            </ScrollFade>
          </div>

          {/* Scroll-linked reveal lives inside Portrait (it has its own scroll progress), so no ScrollFade here. */}
          <div className="-mt-6 lg:-ml-[16%] lg:mt-0">
            <Portrait src={profile.photo} alt={`Portrait of ${profile.name}`} monogram={profile.monogram} />
          </div>
        </div>

        {/* 2. Manifesto */}
        <ScrollFade lift={16} className="mt-16 lg:mt-24">
          <h3 className="[--step:clamp(0.75rem,4.2vw,3rem)] text-[clamp(1.75rem,4.1vw,4.1rem)] font-extrabold uppercase leading-[1.14] tracking-[-0.035em]">
            <span className="sr-only">{aboutHeadline.map((l) => `${l.lead} ${l.word}`).join(" ")}</span>
            <span aria-hidden="true" className="block">
              {aboutHeadline.map((l, i) => (
                <span key={l.word} className="block whitespace-nowrap" style={{ marginLeft: `calc(var(--step) * ${i})` }}>
                  {l.lead}
                  <HighlightWord word={l.word} bg={l.bg} />
                </span>
              ))}
            </span>
          </h3>
        </ScrollFade>

        {/* 3. Introduction and facts */}
        <ScrollFade delay={30} stages className="mt-14 grid gap-10 border-t border-ink/15 pt-10 md:grid-cols-2 md:gap-16 lg:mt-20">
          <Stage n={2} className="max-w-xl space-y-4 text-base leading-[1.75] text-muted sm:text-lg">
            {profile.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </Stage>
          <Stage as="dl" n={3} className="divide-y divide-ink/10 self-start border-y border-ink/10 text-sm">
            {profileFacts.map((f) => (
              <div key={f.label} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3">
                <dt className="text-muted">{f.label}</dt>
                <dd className="text-ink">{f.value}</dd>
              </div>
            ))}
          </Stage>
        </ScrollFade>
      </div>
    </section>
  );
}