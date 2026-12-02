import { useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ScrollFade, Stage } from "./ScrollReveal";
import { aboutDetails, aboutHeadline, techStack } from "../data/portfolioData";

const DARK = "#12140e";

export default function About() {
  const reduce = useReducedMotion();
  const groups = Object.entries(techStack);
  const headRef = useRef(null);
  const inView = useInView(headRef, { once: true, amount: 0.2 });
  const show = inView || reduce;
  const [hovered, setHovered] = useState(-1);

  return (
    <section id="about" style={{ backgroundColor: DARK }} className="relative isolate overflow-hidden px-5 py-20 text-[#fff6f0] sm:px-8 md:py-28">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#fff6f0]/50">// About</p>

        {/* Headline: each last word is a card. The cards overlap like a fanned deck; hovering one
            lifts it above the rest. The reveal is driven by the heading itself (not each card), so it
            can never stay hidden. */}
        <h2 ref={headRef} className="mt-6 font-[Oswald,Impact,sans-serif] text-[clamp(2.2rem,8vw,7.5rem)] font-bold uppercase leading-[0.92]">
          <span className="sr-only">{aboutHeadline.map((l) => `${l.lead} ${l.word}`).join(" ")}</span>
          <span aria-hidden="true" className="flex flex-col items-start">
            {aboutHeadline.map((l, i) => {
              const hot = hovered === i;
              const dim = hovered >= 0 && !hot;
              return (
                <span key={l.word} className="flex items-center whitespace-nowrap">
                  <span className="mr-[0.2em] shrink-0">{l.lead}</span>
                  <motion.span
                    onPointerEnter={() => setHovered(i)}
                    onPointerLeave={() => setHovered(-1)}
                    animate={
                      reduce
                        ? { y: 0, rotate: 0, scale: 1 }
                        : hot
                          ? { y: -14, rotate: -2.5, scale: 1.05, boxShadow: "0 28px 40px -12px rgba(0,0,0,0.7)" }
                          : { y: 0, rotate: 0, scale: dim ? 0.98 : 1, boxShadow: "0 0 0 0 rgba(0,0,0,0)" }
                    }
                    transition={{ type: "spring", stiffness: 380, damping: 24, mass: 0.8 }}
                    style={{ zIndex: hot ? 30 : i + 1 }}
                    className="relative -ml-[0.04em] inline-block shrink-0 cursor-pointer will-change-transform"
                  >
                    <motion.span
                      initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
                      animate={{ clipPath: show ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)" }}
                      transition={{ duration: 0.8, delay: 0.15 + i * 0.18, ease: [0.76, 0, 0.24, 1] }}
                      className="block px-[0.12em] py-[0.08em] leading-none text-[#12140e]"
                      style={{ backgroundColor: l.bg }}
                    >
                      {l.word}
                    </motion.span>
                  </motion.span>
                </span>
              );
            })}
          </span>
        </h2>
        <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
          <ScrollFade stages delay={24} className="max-w-md space-y-4 font-mono text-sm leading-[1.8] text-[#fff6f0]/75">
          </ScrollFade>

          {/* One glass card per stack group */}
          <div className="space-y-4">
            {groups.map(([group, items], gi) => (
              <ScrollFade key={group} lift stages delay={60 + gi * 56} className="glass rounded-[1.75rem] p-5 sm:p-7">
                <Stage as="h3" n={2} className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-forest/75">
                  {group}
                </Stage>
                <Stage as="ul" n={4} className="flex flex-wrap gap-2">
                  {items.map((t) => (
                    <motion.li
                      key={t}
                      whileHover={reduce ? undefined : { y: -1 }}
                      transition={{ type: "spring", stiffness: 420, damping: 26 }}
                      className="pill cursor-default rounded-full px-3.5 py-1.5 text-sm font-medium text-forest"
                    >
                      {t}
                    </motion.li>
                  ))}
                </Stage>
              </ScrollFade>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}