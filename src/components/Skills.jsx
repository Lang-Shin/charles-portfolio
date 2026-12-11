import { motion, useReducedMotion } from "framer-motion";
import ScrollReveal, { ScrollFade, Stage } from "./ScrollReveal";
import { techStack } from "../data/portfolioData";

export default function Skills() {
  const reduce = useReducedMotion();
  return (
    <ScrollReveal id="skills" eyebrow="Technical Skills" title="What I work with">
      <div className="grid gap-4 md:grid-cols-3">
        {Object.entries(techStack).map(([group, items], gi) => (
          <ScrollFade key={group} lift stages delay={60 + gi * 56} className="glass rounded-[1.75rem] p-5 sm:p-7">
            <Stage as="h3" n={2} className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              {group}
            </Stage>
            <Stage as="ul" n={4} className="flex flex-wrap gap-2">
              {items.map((t) => (
                <motion.li
                  key={t}
                  whileHover={reduce ? undefined : { y: -1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  className="pill cursor-default rounded-full px-3.5 py-1.5 text-sm font-medium text-ink"
                >
                  {t}
                </motion.li>
              ))}
            </Stage>
          </ScrollFade>
        ))}
      </div>
    </ScrollReveal>
  );
}
