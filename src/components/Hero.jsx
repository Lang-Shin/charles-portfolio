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

  const hasResume = Boolean(profile.resumeUrl);
  const button = "inline-flex h-12 items-center justify-center rounded-full px-7 text-[0.95rem] font-semibold tracking-[-0.01em]";

  return (
    <section id="top" className="relative flex min-h-[100svh] items-center px-5 pb-16 pt-28 sm:px-8 lg:pt-24">
      <ScrollFade className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
        {/* Portrait: the photograph in a transparent, rounded clip box. Hover zoom is pure CSS (.portrait). */}
        <motion.div {...item(0)} className="order-1 flex justify-center lg:order-2 lg:justify-end">
          <div className="portrait aspect-[4/5] w-52 rounded-[1.5rem] sm:w-60 sm:rounded-[1.75rem] lg:w-80">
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

        {/* Copy */}
        <div className="order-2 text-center lg:order-1 lg:text-left">
          {/* Name first and strong; the role is a quieter second line */}
          <motion.div {...item(1)}>
            <p className="text-lg font-semibold tracking-[-0.015em] text-forest sm:text-xl">{profile.name}</p>
            <p className="mt-1.5 flex items-center justify-center gap-2 text-sm font-medium text-forest/65 sm:text-base lg:justify-start">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-tomato" aria-hidden="true" />
              {profile.role}
            </p>
          </motion.div>

          <motion.h1
            {...item(2)}
            className="mt-7 text-balance text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.035em] text-forest sm:text-6xl lg:text-[4.5rem]"
          >
            {profile.headline.text}
            <em className="block font-semibold italic text-tomato">
              <Typewriter text={profile.headline.accent} />
            </em>
          </motion.h1>

          <motion.p
            {...item(3)}
            className="mx-auto mt-7 max-w-[35rem] text-pretty text-base leading-[1.7] text-forest/80 sm:text-[1.0625rem] sm:leading-[1.75] lg:mx-0"
          >
            {profile.bio}
          </motion.p>

          <motion.div
            {...item(4)}
            className="mx-auto mt-9 flex w-full max-w-sm flex-col items-stretch gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:justify-center lg:mx-0 lg:justify-start"
          >
            <a href="#projects" className={`btn-forest ${button}`}>
              View Projects
            </a>
            {hasResume ? (
              <a href={profile.resumeUrl} download className={`btn-glass ${button}`}>
                Download Resume
              </a>
            ) : (
              <button
                type="button"
                aria-disabled="true"
                title="Resume coming soon"
                className={`btn-glass cursor-not-allowed opacity-60 ${button}`}
              >
                Download Resume
              </button>
            )}
          </motion.div>
        </div>
      </ScrollFade>
    </section>
  );
}
