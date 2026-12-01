import { useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { navLinks, profile } from "../data/portfolioData";

export default function Navbar({ onReplay }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const [dim, setDim] = useState(false);
  const [open, setOpen] = useState(false);

  // Dim while scrolling down, restore when scrolling up or at the top.
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    if (y < 80 || y < prev) setDim(false);
    else if (y > prev) setDim(true);
  });

  return (
    <motion.header
      className="fixed inset-x-0 top-3 z-50 mx-auto w-[calc(100%-1.5rem)] max-w-5xl"
      animate={{ opacity: dim && !open ? 0.55 : 1 }}
      whileHover={{ opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.3 }}
    >
      <nav
        aria-label="Primary"
        className="rounded-2xl border border-forest/15 bg-[rgba(238,229,212,0.8)] px-4 py-2.5 backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-3">
          <a href="#top" className="font-serif text-lg font-bold tracking-tight text-forest">
            {profile.monogram}
          </a>

          <ul className="hidden items-center gap-6 md:flex">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="text-sm font-medium text-forest/80 transition hover:text-tomato">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <button
              onClick={onReplay}
              aria-label="Replay intro"
              title="Replay intro"
              className="rounded-full p-2 text-forest/50 transition hover:text-tomato"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
              </svg>
            </button>
            <a
              href="#contact"
              className="rounded-full bg-tomato px-4 py-1.5 text-sm font-semibold text-oat transition hover:brightness-95 active:scale-95"
            >
              Contact
            </a>
            <button
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label="Toggle menu"
              className="rounded-full p-2 text-forest md:hidden"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {open && (
          <ul className="mt-2 flex flex-col gap-1 border-t border-forest/15 pt-2 md:hidden">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2 py-2 text-sm font-medium text-forest hover:text-tomato"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </motion.header>
  );
}

