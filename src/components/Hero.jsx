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

  const press = reduce ? undefined : { scale: 0.96 };
  const hasResume = Boolean(profile.resumeUrl);
  const secondary =
    "inline-flex h-12 items-center justify-center rounded-full border border-forest/25 bg-white/30 px-7 text-base font-semibold text-forest shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur-md transition-colors hover:bg-forest hover:text-oat";

  return (
    <section id="top" className="relative flex min-h-[100svh] items-center px-5 pb-16 pt-28 sm:px-8 lg:pt-24">
      <ScrollFade className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
        {/* Portrait */}
        <motion.div {...item(0)} className="order-1 flex justify-center lg:order-2">
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-10 -z-10 sm:-inset-16"
              style={{
                background:
                  "radial-gradient(closest-side, rgba(29,74,53,0.22), transparent 72%), radial-gradient(closest-side at 75% 80%, rgba(242,70,46,0.14), transparent 70%)",
              }}
            />
            <div className="glass rounded-[2.25rem] p-2 sm:rounded-[2.75rem] sm:p-2.5">
              <img
                src={profile.photo}
                alt={`Portrait of ${profile.name}`}
                width="480"
                height="600"
                fetchPriority="high"
                decoding="async"
                className="aspect-[4/5] w-44 rounded-[1.75rem] object-cover sm:w-56 sm:rounded-[2.25rem] lg:w-80"
              />
            </div>
          </div>
        </motion.div>

        {/* Copy */}
        <div className="order-2 text-center lg:order-1 lg:text-left">
          <motion.p
            {...item(1)}
            className="text-xs font-semibold uppercase tracking-[0.2em] text-forest/80 sm:text-sm"
          >
            {profile.name}
            <span className="mx-2 text-tomato" aria-hidden="true">&bull;</span>
            <span className="block sm:inline">{profile.role}</span>
          </motion.p>

          <motion.h1
            {...item(2)}
            className="mt-5 text-balance text-[2.6rem] font-semibold uppercase leading-[1.04] tracking-[-0.025em] text-forest sm:text-6xl lg:text-[4.25rem]"
          >
            {profile.headline.text}
            <em className="block font-semibold normal-case italic text-tomato">
              <Typewriter text={profile.headline.accent} />
            </em>
          </motion.h1>

          <motion.p
            {...item(3)}
            className="mx-auto mt-6 max-w-[34rem] text-pretty text-base leading-[1.75] text-forest/85 sm:text-lg lg:mx-0"
          >
            {profile.bio}
          </motion.p>

          <motion.div {...item(4)} className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <motion.a
              href="#projects"
              whileTap={press}
              whileHover={reduce ? undefined : { y: -2 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="inline-flex h-12 items-center justify-center rounded-full bg-tomato px-7 text-base font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_24px_-8px_rgba(242,70,46,0.75)]"
            >
              View Projects
            </motion.a>
            {hasResume ? (
              <motion.a href={profile.resumeUrl} download whileTap={press} className={secondary}>
                Download Resume
              </motion.a>
            ) : (
              <button
                type="button"
                aria-disabled="true"
                title="Resume coming soon"
                className={`${secondary} cursor-not-allowed opacity-60 hover:bg-white/30 hover:text-forest`}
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
