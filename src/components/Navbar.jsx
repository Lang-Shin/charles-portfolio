import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { navLinks, profile } from "../data/portfolioData";

const SECTION_IDS = ["top", ...navLinks.map((l) => l.href.slice(1))];

// Highlights the link of the section crossing the middle of the viewport.
function useActiveSection() {
  const [active, setActive] = useState("");
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id === "top" ? "" : e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

export default function Navbar({ onReplay }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const active = useActiveSection();
  const menuBtn = useRef(null);

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const press = reduce ? undefined : { scale: 0.95 };
  const spring = { type: "spring", stiffness: 400, damping: 30 };

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4">
      <div className="mx-auto max-w-4xl">
        <nav
          aria-label="Primary"
          data-scrolled={scrolled}
          className="glass-nav flex items-center justify-between gap-2 rounded-full py-1.5 pl-2 pr-1.5"
        >
          <a
            href="#top"
            aria-label={`${profile.name}, back to top`}
            className="flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-base font-bold tracking-tight text-forest transition hover:bg-forest/10"
          >
            {profile.monogram}
          </a>

          <ul className="hidden items-center gap-0.5 md:flex">
            {navLinks.map((l) => {
              const isActive = active === l.href.slice(1);
              return (
                <li key={l.href}>
                  <a
                    href={l.href}
                    aria-current={isActive ? "true" : undefined}
                    className="relative flex h-10 items-center rounded-full px-4 text-sm font-medium text-forest transition-colors hover:text-forest"
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-full bg-forest/10 ring-1 ring-forest/10"
                        transition={reduce ? { duration: 0 } : spring}
                      />
                    )}
                    <span className="relative">{l.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-1">
            <motion.button
              type="button"
              onClick={onReplay}
              whileTap={press}
              aria-label="Replay intro"
              title="Replay intro"
              className="flex h-10 w-10 items-center justify-center rounded-full text-forest transition hover:bg-forest/10"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
              </svg>
            </motion.button>
            <motion.a
              href="#contact"
              whileTap={press}
              whileHover={reduce ? undefined : { scale: 1.03 }}
              transition={spring}
              className="flex h-10 items-center rounded-full bg-tomato px-5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_6px_16px_-6px_rgba(242,70,46,0.7)]"
            >
              Contact
            </motion.a>
            <button
              ref={menuBtn}
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="flex h-10 w-10 items-center justify-center rounded-full text-forest transition hover:bg-forest/10 md:hidden"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
              </svg>
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.ul
              id="mobile-menu"
              initial={reduce ? false : { opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 28 }}
              className="glass-nav mt-2 flex origin-top flex-col gap-1 rounded-3xl p-2 md:hidden"
              data-scrolled="true"
            >
              {navLinks.map((l) => {
                const isActive = active === l.href.slice(1);
                return (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive ? "true" : undefined}
                      className={`flex min-h-12 items-center rounded-2xl px-4 text-base font-medium text-forest transition hover:bg-forest/10 ${
                        isActive ? "bg-forest/10" : ""
                      }`}
                    >
                      {l.label}
                    </a>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
