import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { navLinks, profile } from "../data/portfolioData";

const SECTION_IDS = navLinks.map((l) => l.href.slice(1));

// Damped, no bounce: stiffness 420 / damping 38 / mass 1 is slightly over critical (2 * sqrt(420) = 41 is critical).
const SLIDE = { type: "spring", stiffness: 420, damping: 38, mass: 1 };

/**
 * The section that holds the line 40% down the viewport. It follows the real scroll position.
 * `select` makes a clicked item active at once and holds it until the smooth scroll stops, so the
 * indicator goes straight to its target instead of stepping through every section on the way.
 */
function useActiveSection() {
  const [active, setActive] = useState("");
  const lock = useRef({ on: false, timer: 0 });

  const compute = useCallback(() => {
    const probe = window.innerHeight * 0.4;
    let current = "";
    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) current = id;
    }
    setActive(current);
  }, []);

  useEffect(() => {
    const L = lock.current;
    let raf = 0;
    const release = () => {
      L.on = false;
      compute();
    };
    const onScroll = () => {
      if (L.on) {
        clearTimeout(L.timer);
        L.timer = setTimeout(release, 140); // scrolling has stopped
        return;
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(compute);
    };
    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(L.timer);
    };
  }, [compute]);

  const select = useCallback(
    (id) => {
      const L = lock.current;
      setActive(id);
      L.on = true;
      clearTimeout(L.timer);
      // If the click causes no scrolling (already there), release after a moment.
      L.timer = setTimeout(() => {
        L.on = false;
        compute();
      }, 900);
    },
    [compute],
  );

  return [active, select];
}

const Arrow = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17L17 7M8 7h9v9" />
  </svg>
);

const ReplayIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </svg>
);

function Brand({ className = "", elevated }) {
  const mark = profile.monogram.toLowerCase();
  return (
    <a
      href="#top"
      aria-label={`${profile.name}, back to top`}
      data-elevated={elevated}
      className={`flex h-11 items-center rounded-full px-4 text-[1.2rem] font-semibold leading-none tracking-[-0.04em] text-forest ${className}`}
    >
      {mark}
      <span className="text-tomato" aria-hidden="true">.</span>
    </a>
  );
}

function ContactButton({ className = "" }) {
  return (
    <a
      href="#contact"
      className={`btn-forest group inline-flex items-center gap-1.5 rounded-full text-sm font-semibold tracking-[-0.01em] ${className}`}
    >
      Contact
      <span className="transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px motion-reduce:transition-none motion-reduce:transform-none">
        <Arrow />
      </span>
    </a>
  );
}

export default function Navbar({ onReplay }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const [elevated, setElevated] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, select] = useActiveSection();
  const menuBtn = useRef(null);
  const mobileBox = useRef(null);

  useMotionValueEvent(scrollY, "change", (y) => setElevated(y > 24));

  // Close the mobile menu with Escape (focus returns to its button), on an outside press, and when
  // the layout switches to the desktop navigation.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    const onDown = (e) => {
      if (mobileBox.current && !mobileBox.current.contains(e.target)) setOpen(false);
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      mq.removeEventListener("change", onMq);
    };
  }, [open]);

  const slide = reduce ? { duration: 0 } : SLIDE;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 px-5 sm:top-4 sm:px-8">
      <div className="mx-auto max-w-6xl">
        {/* ---------- Desktop: three independent groups ---------- */}
        <div className="hidden grid-cols-[1fr_auto_1fr] items-center lg:grid">
          <div className="pointer-events-auto justify-self-start">
            <Brand className="nav-glass" elevated={elevated} />
          </div>

          <nav aria-label="Primary" data-elevated={elevated} className="nav-glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1">
            {navLinks.map((l) => {
              const id = l.href.slice(1);
              const isActive = active === id;
              return (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => select(id)}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative flex h-9 items-center rounded-full px-4 text-[0.9rem] font-medium tracking-[-0.01em] transition-[color] duration-300 ${
                    isActive ? "text-forest" : "text-forest/75 hover:text-forest"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      transition={slide}
                      className="absolute inset-0 rounded-full bg-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(29,74,53,0.16)] ring-1 ring-white/70"
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="pointer-events-auto flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={onReplay}
              aria-label="Replay intro"
              title="Replay intro"
              data-elevated={elevated}
              className="nav-glass press flex h-11 w-11 items-center justify-center rounded-full text-forest/80 hover:text-forest"
            >
              <ReplayIcon />
            </button>
            <ContactButton className="h-11 px-5" />
          </div>
        </div>

        {/* ---------- Mobile and tablet: one compact bar that expands into a menu ---------- */}
        <div ref={mobileBox} data-elevated={elevated || open} className="nav-glass pointer-events-auto rounded-[1.75rem] lg:hidden">
          <div className="flex h-14 items-center justify-between pl-1 pr-1.5">
            <Brand />
            <div className="flex items-center gap-1.5">
              <ContactButton className="h-10 px-4" />
              <button
                ref={menuBtn}
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                className="press flex h-10 w-10 items-center justify-center rounded-full text-forest hover:bg-forest/10"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
                </svg>
              </button>
            </div>
          </div>

          {/* Always mounted so closing is a plain CSS transition (see .mobile-menu). Collapsing it with
              Framer's height-to-auto animation makes Framer call window.scrollTo, which cancels an
              anchor's smooth scroll. `inert` keeps the closed menu out of the tab order. */}
          <div id="mobile-menu" data-open={open} inert={!open} className="mobile-menu">
            <div>
              <nav aria-label="Primary, mobile" className="max-h-[calc(100svh-6.5rem)] overflow-y-auto border-t border-forest/10 p-1.5">
                <ul className="flex flex-col gap-0.5">
                  {navLinks.map((l) => {
                    const id = l.href.slice(1);
                    const isActive = active === id;
                    return (
                      <li key={l.href}>
                        <a
                          href={l.href}
                          onClick={() => {
                            select(id);
                            setOpen(false);
                          }}
                          aria-current={isActive ? "true" : undefined}
                          className="relative flex min-h-12 items-center rounded-2xl px-4 text-base font-medium tracking-[-0.01em] text-forest focus-visible:outline-offset-[-2px]"
                        >
                          {isActive && (
                            <motion.span
                              layoutId="nav-active-mobile"
                              transition={slide}
                              className="absolute inset-0 rounded-2xl bg-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(29,74,53,0.14)] ring-1 ring-white/70"
                            />
                          )}
                          <span className="relative">{l.label}</span>
                        </a>
                      </li>
                    );
                  })}
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onReplay?.();
                      }}
                      className="flex min-h-12 w-full items-center gap-2.5 rounded-2xl px-4 text-left text-base font-medium tracking-[-0.01em] text-forest/80 hover:text-forest focus-visible:outline-offset-[-2px]"
                    >
                      <ReplayIcon />
                      Replay intro
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
