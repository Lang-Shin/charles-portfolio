import { useReducedMotion, motion } from "framer-motion";
import { tickerItems } from "../data/portfolioData";

function Track({ hidden = false }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {tickerItems.map((w, i) => (
        <li key={i} className="flex items-center">
          <span className="px-6 font-serif text-3xl font-bold uppercase tracking-wide text-oat sm:px-10 sm:text-5xl">
            {w}
          </span>
          <span className="text-2xl text-tomato sm:text-4xl" aria-hidden="true">&#10022;</span>
        </li>
      ))}
    </ul>
  );
}

// Two identical tracks inside a container moved by -50% give a gapless loop.
export default function InfiniteTicker() {
  const reduce = useReducedMotion();
  return (
    <div className="relative overflow-hidden bg-forest py-5 sm:py-6" role="marquee" aria-label={tickerItems.join(", ")}>
      <motion.div
        className="flex w-max"
        animate={reduce ? undefined : { x: ["0%", "-50%"] }}
        transition={{ ease: "linear", duration: 20, repeat: Infinity }}
      >
        <Track />
        <Track hidden />
        <Track hidden />
        <Track hidden />
      </motion.div>
    </div>
  );
}
