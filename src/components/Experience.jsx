import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { Ambient, ScrollFade, Stage } from "./ScrollReveal";
import { experience } from "../data/portfolioData";

const SPRING = { stiffness: 140, damping: 20, mass: 0.6 };

/**
 * One experience entry on an obsidian surface. On a fine pointer the card leans up to 4 degrees
 * toward the cursor in a 1200px perspective and a soft light follows the cursor across its face.
 * On leave, the springs carry it back to rest. Touch and reduced motion get a flat card.
 */
function ExperienceCard({ item }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const rx = useSpring(useMotionValue(0), SPRING);
  const ry = useSpring(useMotionValue(0), SPRING);
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const light = useMotionTemplate`radial-gradient(22rem circle at ${mx}% ${my}%, rgba(97,217,233,0.10), transparent 65%)`;

  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ry.set((x - 0.5) * 8);
    rx.set((0.5 - y) * 6);
    mx.set(x * 100);
    my.set(y * 100);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <div className="[perspective:1200px]">
      <motion.article
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        whileHover={reduce ? undefined : { y: -4 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        style={reduce ? undefined : { rotateX: rx, rotateY: ry }}
        className="obsidian group grid gap-x-10 gap-y-4 rounded-3xl p-6 sm:p-9 md:grid-cols-[11rem_1fr]"
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: light }}
        />
        <Stage as="p" n={2} className="text-sm font-medium text-muted md:pt-1.5">
          {item.dates}
        </Stage>
        <div>
          <Stage as="h3" n={2} className="text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
            {item.title}
          </Stage>
          <Stage as="p" n={3} className="mt-1 text-base text-ink/80">
            {item.org}
          </Stage>
          {item.description && (
            <Stage as="p" n={3} className="mt-4 max-w-xl leading-[1.7] text-muted">
              {item.description}
            </Stage>
          )}
          {item.highlights?.length > 0 && (
            <Stage as="ul" n={4} className="mt-4 list-disc space-y-1 pl-5 text-muted marker:text-ink/40">
              {item.highlights.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </Stage>
          )}
          {item.placeholder && (
            <Stage as="span" n={4} className="mt-5 inline-block rounded-full border border-ink/20 px-2.5 py-0.5 text-xs font-medium text-muted">
              Placeholder
            </Stage>
          )}
        </div>
      </motion.article>
    </div>
  );
}

export default function Experience() {
  return (
    <section id="experience" className="relative isolate px-5 py-24 sm:px-10 md:py-32 lg:px-16">
      <Ambient tone="experience" />
      <div className="mx-auto grid max-w-[88rem] gap-12 lg:grid-cols-[0.8fr_1.6fr] lg:gap-16">
        {/* The heading stays in view while the entries scroll past */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          <ScrollFade
            as="p"
            className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_1px_rgba(97,217,233,0.6)]" aria-hidden="true" />
            Experience
          </ScrollFade>
          <ScrollFade as="h2" delay={36} className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-6xl">
            Where I&rsquo;ve worked
          </ScrollFade>
          <ScrollFade as="p" delay={60} className="mt-5 max-w-xs leading-[1.7] text-muted">
            Professional roles and client work, newest first.
          </ScrollFade>
        </div>

        <ol className="space-y-5">
          {experience.map((item, i) => (
            <ScrollFade as="li" key={i} lift stages delay={i * 24}>
              <ExperienceCard item={item} />
            </ScrollFade>
          ))}
        </ol>
      </div>
    </section>
  );
}
