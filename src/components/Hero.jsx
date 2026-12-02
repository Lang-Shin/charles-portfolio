import { motion, useReducedMotion } from "framer-motion";
import { ScrollFade } from "./ScrollReveal";
import Typewriter from "./Typewriter";
import { profile } from "../data/portfolioData";

const spring = { type: "spring", stiffness: 120, damping: 20 };

export default function Hero({ ready }) {
  const reduce = useReducedMotion();

  const item = (i) => ({
    initial: reduce ? false : { opacity: 0, y: 20 },
    animate: ready || reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 },
    transition: { ...spring, delay: reduce ? 0 : 0.08 * i },
  });

  return (
    <section id="top" className="relative flex min-h-[100svh] items-center px-5 pb-16 pt-28 sm:px-8 lg:pt-24">
      <ScrollFade className="mx-auto w-full max-w-6xl">
        {/* Name and role, then a large uppercase headline with a serif italic accent */}
        <motion.div {...item(0)}>
          <p className="text-lg font-semibold tracking-[-0.015em] text-ink sm:text-xl">{profile.name}</p>
          <p className="mt-1.5 flex items-center gap-2 text-sm font-medium text-ink/65 sm:text-base">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_10px_2px_rgba(34,211,238,0.8)]" aria-hidden="true" />
            {profile.role}
          </p>
        </motion.div>

        <motion.h1
          {...item(1)}
          className="mt-6 text-balance text-[2.6rem] font-bold uppercase leading-[0.98] tracking-[-0.04em] text-ink sm:text-7xl lg:text-[5.5rem]"
        >
          {profile.headline.text}
          <em className="font-semibold normal-case italic tracking-[-0.03em] text-accent [text-shadow:0_0_36px_rgba(34,211,238,0.55)]">
            <Typewriter text={profile.headline.accent} />
          </em>
        </motion.h1>

        {/* Bio on the left, portrait on the right */}
        <div className="mt-10 grid items-start gap-10 lg:mt-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
          <motion.p
            {...item(2)}
            className="text-pretty text-lg leading-[1.7] text-ink/85 sm:text-xl lg:text-[1.375rem]"
          >
            {profile.bio}
          </motion.p>

          <motion.div {...item(3)} className="flex justify-start lg:justify-end">
            <div className="portrait aspect-[4/5] w-full max-w-sm rounded-md lg:max-w-md">
              <img
                src={profile.photo}
                alt={`Portrait of ${profile.name}`}
                width="480"
                height="600"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </ScrollFade>
    </section>
  );
}