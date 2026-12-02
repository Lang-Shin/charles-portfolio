import { motion, useReducedMotion } from "framer-motion";
import ScrollReveal, { ScrollFade, Stage } from "./ScrollReveal";
import { aboutDetails, techStack } from "../data/portfolioData";

export default function About() {
  const reduce = useReducedMotion();
  const groups = Object.entries(techStack);

  return (
    <ScrollReveal id="about" eyebrow="About" title="A bit about me">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        {/* Biography: its own group */}
        <ScrollFade stages delay={24} className="max-w-prose space-y-5 text-base leading-[1.75] text-forest/85 sm:text-lg">
          {aboutDetails.map((p, i) => (
            <Stage as="p" n={i + 1} key={i}>
              {p}
            </Stage>
          ))}
        </ScrollFade>

        {/* One glass card per stack group, each revealed on its own and a little later than the last */}
        <div className="space-y-4">
          {groups.map(([group, items], gi) => (
            <ScrollFade key={group} lift stages delay={60 + gi * 56} className="glass rounded-[1.5rem] p-5 sm:p-6">
              <Stage as="h3" n={2} className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-forest/75">
                {group}
              </Stage>
              <Stage as="ul" n={4} className="flex flex-wrap gap-2">
                {items.map((t) => (
                  <motion.li
                    key={t}
                    whileHover={reduce ? undefined : { y: -2 }}
                    transition={{ type: "spring", stiffness: 420, damping: 26 }}
                    className="cursor-default rounded-full border border-white/70 bg-white/45 px-3.5 py-1.5 text-sm font-medium text-forest shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(29,74,53,0.1)] transition-colors hover:bg-white/80"
                  >
                    {t}
                  </motion.li>
                ))}
              </Stage>
            </ScrollFade>
          ))}
        </div>
      </div>
    </ScrollReveal>
  );
}
