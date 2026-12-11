import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Typewriter from "./Typewriter";
import { profile } from "../data/portfolioData";

const EASE = [0.22, 1, 0.36, 1];
// Site-wide reveal timing: the fade starts 1s after the intro hands over and takes 1.2s.
const WAIT = 1;
const FADE = 1.2;

/**
 * One headline line behind a mask. The text rises out of its own clip box, so the line appears to be
 * revealed rather than faded in. `pad` leaves room below the baseline so descenders are not cut.
 */
function MaskLine({ i, show, reduce, className = "", pad = "0.1em", children }) {
  return (
    <span className="block overflow-hidden" style={{ paddingBottom: pad, marginBottom: `-${pad}` }}>
      <motion.span
        className={`block will-change-transform ${className}`}
        initial={reduce ? false : { y: "110%", opacity: 0 }}
        animate={show ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0 }}
        transition={{ duration: FADE, ease: EASE, delay: reduce ? 0 : WAIT + 0.12 * i }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export default function Hero({ ready }) {
  const reduce = useReducedMotion();
  const show = ready || reduce;
  // The code symbol starts typing only after it has faded in, which is after the headline reveal.
  const [typing, setTyping] = useState(false);
  // Everything after the headline waits for the last line to begin its reveal.
  const after = (d) => ({
    initial: reduce ? false : { opacity: 0, y: 10 },
    animate: show ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
    transition: { duration: FADE, ease: EASE, delay: reduce ? 0 : WAIT + d },
  });

  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col px-5 pb-8 pt-28 sm:px-10 sm:pb-10 lg:px-16">
      <div className="mx-auto flex w-full max-w-[88rem] flex-1 flex-col">
        <h1 className="my-auto text-[clamp(2.6rem,12.8vw,5rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.045em] text-ink sm:text-[clamp(3rem,7.4vw,7rem)]">
          <span className="sr-only">{profile.statement}</span>
          <span aria-hidden="true" className="block">
            <div className="flex items-baseline gap-[0.3em]">
              <MaskLine i={0} show={show} reduce={reduce}>
                Turning
              </MaskLine>
              {/* Decorative code symbol in the empty space beside the first word. Its box reserves the
                  full width of "</>" plus the caret, so typing and deleting never move anything. */}
              <motion.span
                className="min-w-0 font-['Bitcount_Grid_Double',ui-monospace,monospace] text-[0.8em] font-normal normal-case leading-none tracking-normal text-accent [text-shadow:0_0_22px_rgba(97,217,233,0.35)]"
                initial={reduce ? false : { opacity: 0 }}
                animate={show ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: FADE, ease: EASE, delay: reduce ? 0 : WAIT + 0.45 }}
                onAnimationComplete={() => show && setTyping(true)}
              >
                <Typewriter text="</>" className="pr-[0.3em]" active={typing} typeMs={180} holdFullMs={2000} deleteMs={100} holdEmptyMs={350} />
              </motion.span>
            </div>
            <MaskLine i={1} show={show} reduce={reduce}>
              <span className="block sm:inline">Business</span> <span className="block sm:inline">Challenges</span>
            </MaskLine>
            {/* Outlined line, pushed right, trailed by a rule that fills the rest of the row */}
            <MaskLine i={2} show={show} reduce={reduce} className="flex items-center gap-[0.35em] sm:ml-[9%]">
              <span className="text-outline">Into</span>
              <motion.span
                className="mt-[0.1em] h-px flex-1 origin-left bg-ink/25"
                initial={reduce ? false : { scaleX: 0 }}
                animate={show ? { scaleX: 1 } : { scaleX: 0 }}
                transition={{ duration: FADE, ease: EASE, delay: reduce ? 0 : WAIT + 0.35 }}
              />
            </MaskLine>
            <MaskLine
              i={3}
              show={show}
              reduce={reduce}
              pad="0.24em"
              className="font-display text-[1.22em] font-normal normal-case italic leading-[1] tracking-[-0.01em] text-accent [text-shadow:0_0_40px_rgba(97,217,233,0.28)] sm:ml-[17%]"
            >
              digital solutions.
            </MaskLine>
          </span>
        </h1>

        <div className="mt-12 sm:mt-16">
          <motion.div
            aria-hidden="true"
            className="h-px w-full origin-left bg-ink/20"
            initial={reduce ? false : { scaleX: 0 }}
            animate={show ? { scaleX: 1 } : { scaleX: 0 }}
            transition={{ duration: FADE, ease: EASE, delay: reduce ? 0 : WAIT + 0.4 }}
          />
          <div className="mt-6 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <motion.p {...after(0.5)} className="max-w-md text-pretty text-base leading-[1.7] text-muted sm:text-lg">
              {profile.tagline}
            </motion.p>
            <motion.a
              {...after(0.62)}
              href="#about"
              aria-label="Scroll to profile"
              className="group flex shrink-0 items-center gap-3 self-start text-xs font-medium tracking-[0.18em] text-muted transition-colors hover:text-ink sm:self-auto"
            >
              Scroll
              <span aria-hidden="true" className="scroll-cue relative block h-10 w-px overflow-hidden bg-ink/20">
                <span className="scroll-cue-dot absolute left-0 top-0 block h-3 w-px bg-accent" />
              </span>
            </motion.a>
          </div>
        </div>
      </div>
    </section>
  );
}
