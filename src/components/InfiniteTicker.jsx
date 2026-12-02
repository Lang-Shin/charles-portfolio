import { useState } from "react";
import { useReducedMotion } from "framer-motion";
import { tickerItems } from "../data/portfolioData";

// One list repeated so a single group is always wider than a 1920px viewport.
const REPEAT = 3;

function Group({ hidden = false }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {Array.from({ length: REPEAT }).flatMap((_, r) =>
        tickerItems.map((w) => (
          <li key={`${r}-${w}`} className="flex items-center">
            <span className="px-7 text-2xl font-semibold uppercase tracking-[0.12em] text-ink sm:px-10 sm:text-4xl">
              {w}
            </span>
            <span className="text-lg leading-none text-accent [text-shadow:0_0_12px_rgba(34,211,238,0.8)] sm:text-2xl" aria-hidden="true">&#10022;</span>
          </li>
        ))
      )}
    </ul>
  );
}

// Two identical groups moved by -50% loop without a seam. Pure CSS animation, so
// it runs on the compositor and can be paused without re-rendering.
export default function InfiniteTicker() {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);

  return (
    <section aria-label={`Values: ${tickerItems.join(", ")}`} className="relative overflow-hidden border-y border-ink/10 bg-panel/70 py-5 sm:py-7">
      {reduce ? (
        <ul className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-2 gap-y-2 px-5">
          {tickerItems.map((w) => (
            <li key={w} className="flex items-center">
              <span className="px-4 text-xl font-semibold uppercase tracking-[0.12em] text-ink">{w}</span>
              <span className="text-lg text-accent" aria-hidden="true">&#10022;</span>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div
            className="marquee-mask"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="marquee-track flex w-max" data-paused={paused}>
              <Group />
              <Group hidden />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            aria-label={paused ? "Play ticker animation" : "Pause ticker animation"}
            className="absolute bottom-1.5 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-ink/25 bg-ink/10 text-ink transition hover:bg-ink/20 sm:bottom-auto sm:right-5 sm:top-1/2 sm:-translate-y-1/2"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              {paused ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
            </svg>
          </button>
        </>
      )}
    </section>
  );
}
