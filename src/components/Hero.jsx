import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { profile } from "../data/portfolioData";

export default function Hero({ ready }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.8], [1, 0.95]);

  const item = (i) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
    transition: { type: "spring", stiffness: 120, damping: 20, delay: reduce ? 0 : 0.1 * i },
  });

  return (
    <section id="top" ref={ref} className="relative h-[100svh] min-h-[600px]">
      <motion.div
        style={reduce ? undefined : { opacity, scale }}
        className="sticky top-0 flex h-[100svh] min-h-[600px] items-center justify-center px-5 pt-16 sm:px-8"
      >
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <motion.div
            {...item(0)}
            className="mb-8 h-32 w-32 overflow-hidden rounded-[2rem] border-2 border-forest/30 bg-forest/5 sm:h-40 sm:w-40 sm:rounded-[2.5rem]"
          >
            {profile.photo ? (
              <img src={profile.photo} alt={profile.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-serif text-4xl font-bold text-forest/60">
                {profile.monogram}
              </div>
            )}
          </motion.div>

          <motion.h1 {...item(1)} className="font-serif text-4xl font-bold tracking-tight text-forest sm:text-6xl">
            {profile.name}
          </motion.h1>
          <motion.p {...item(2)} className="mt-3 text-lg font-medium text-tomato sm:text-xl">
            {profile.subtitle}
          </motion.p>
          <motion.p {...item(3)} className="mt-5 max-w-xl text-base leading-relaxed text-forest/80 sm:text-lg">
            {profile.bio}
          </motion.p>

          <motion.div {...item(4)} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#projects"
              className="rounded-full bg-tomato px-6 py-3 text-sm font-semibold text-oat transition hover:brightness-95 active:scale-95"
            >
              View Projects
            </a>
            <a
              href={profile.resumeUrl}
              download
              className="rounded-full border border-forest px-6 py-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-oat active:scale-95"
            >
              Download Resume
            </a>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}


