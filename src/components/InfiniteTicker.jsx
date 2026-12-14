import { useState } from "react";
import { useReducedMotion } from "framer-motion";
import { techLogos } from "../data/portfolioData";

/**
 * Technology logo marquee, between the hero and the profile. Logos only: no names, no labels.
 *
 * Loop: two identical groups side by side, moved left by exactly -50% (`.marquee-track`, a CSS
 * transform animation on the compositor). Every logo carries its own trailing space, so a group is
 * an exact multiple of its items and the seam is invisible. Each group repeats the sequence 3 times
 * so one group is wider than a 2560px screen. Only the first sequence is exposed to assistive
 * technology; every repeat is aria-hidden and has empty alt text.
 *
 * It does not pause on hover. Keyboard users can focus the strip and press Space or Enter to pause
 * or resume (WCAG 2.2.2), so no Pause/Play button is needed. With prefers-reduced-motion nothing
 * moves: one sequence in a strip that scrolls by hand (it is focusable, so arrow keys work).
 */
const REPEAT = 3;
// The loop moves one group (REPEAT sequences) per cycle. Tying the duration to the number of logos keeps
// the speed the same whenever logos are added: 60 s for the original 11.
const SECONDS_PER_LOGO = 60 / 11;

function Logo({ logo, decorative }) {
  return (
    <li className="shrink-0 pr-10 sm:pr-14" aria-hidden={decorative || undefined}>
      <img
        src={logo.src}
        alt={decorative ? "" : logo.name}
        width={logo.width}
        height={logo.height}
        decoding="async"
        draggable="false"
        className={`logo block h-9 w-auto max-w-none select-none sm:h-14 ${logo.invert ? "logo-invert" : ""}`}
        style={logo.scale ? { scale: String(logo.scale) } : undefined}
      />
    </li>
  );
}

function Group({ repeat, hidden = false }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {Array.from({ length: repeat }).flatMap((_, r) =>
        techLogos.map((logo) => <Logo key={`${r}-${logo.name}`} logo={logo} decorative={hidden || r > 0} />),
      )}
    </ul>
  );
}

export default function InfiniteTicker() {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);

  const onKeyDown = (e) => {
    if (reduce) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setPaused((p) => !p);
    }
  };

  return (
    <section
      aria-label={reduce ? undefined : "Technologies I work with. Press Space to pause or resume the animation."}
      tabIndex={reduce ? undefined : 0}
      onKeyDown={onKeyDown}
      className="relative overflow-hidden border-y border-ink/[0.08] bg-ink/[0.025] py-6 outline-offset-[-3px] sm:py-9"
    >
      {reduce ? (
        <div
          className="marquee-mask no-scrollbar overflow-x-auto px-5 sm:px-10"
          role="region"
          aria-label="Technologies I work with"
          tabIndex={0}
        >
          <Group repeat={1} />
        </div>
      ) : (
        <div className="marquee-mask">
          <div
            className="marquee-track flex w-max"
            data-paused={paused}
            style={{ animationDuration: `${(techLogos.length * SECONDS_PER_LOGO).toFixed(1)}s` }}
          >
            <Group repeat={REPEAT} />
            <Group repeat={REPEAT} hidden />
          </div>
        </div>
      )}
    </section>
  );
}
