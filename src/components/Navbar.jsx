import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { contactLinks, navLinks, profile } from "../data/portfolioData";

// Home and Contact are not in navLinks (the data file lists the content sections only).
const menuLinks = [{ label: "Home", href: "#top" }, ...navLinks, { label: "Contact", href: "#contact" }];
const SECTION_IDS = menuLinks.map((l) => l.href.slice(1));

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

export default function Navbar() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [active, select] = useActiveSection();
  const menuBtn = useRef(null);
  const email = contactLinks.find((l) => l.label === "Email")?.href;

  // Lock page scroll while the overlay is open; close with Escape and return focus to the button.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Close first, then scroll, so the page scroll lock is released before the smooth scroll starts.
  const go = (e, href) => {
    e.preventDefault();
    const id = href.slice(1);
    setOpen(false);
    select(id);
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }, 120);
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex items-center justify-between px-5 pt-5 sm:px-10 sm:pt-7">
        <span
          aria-hidden={!open}
          className={`text-sm font-semibold uppercase tracking-[0.08em] text-ink transition-opacity duration-500 ${open ? "opacity-100 delay-300" : "opacity-0"}`}
        >
          {profile.name}
        </span>
        <button
          ref={menuBtn}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="site-menu"
          data-cursor="Menu"
          {...(open ? { "data-native-cursor": "" } : {})}
          className={`menu-toggle pointer-events-auto group relative flex items-center gap-3 px-3 py-2 before:absolute before:inset-x-0 before:-inset-y-[7px] before:content-[''] text-[0.8rem] font-semibold uppercase tracking-[0.14em] transition-colors duration-500 ${open ? "text-ink hover:text-accent focus-visible:text-accent" : "text-ink"}`}
        >
          <span className="menu-toggle-label relative block h-[1.1em] overflow-hidden">
            <span className={`block transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] ${open ? "-translate-y-full" : ""}`}>Menu</span>
            <span aria-hidden="true" className={`absolute inset-x-0 top-full block transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] ${open ? "-translate-y-full" : ""}`}>
              Close
            </span>
          </span>
          <span className={`relative block h-3 w-8 transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] motion-reduce:transition-none ${open ? "group-hover:rotate-90 group-focus-visible:rotate-90" : ""}`} aria-hidden="true">
            <span className={`absolute left-0 h-px bg-current transition-all duration-500 ease-[cubic-bezier(.76,0,.24,1)] ${open ? "top-1/2 w-full rotate-45" : "top-0 w-full group-hover:w-2/3"}`} />
            <span className={`absolute right-0 h-px bg-current transition-all duration-500 ease-[cubic-bezier(.76,0,.24,1)] ${open ? "top-1/2 w-full -rotate-45" : "bottom-0 w-2/3 group-hover:w-full"}`} />
          </span>
        </button>
      </div>

      <div id="site-menu" data-open={open} inert={!open} className="menu-overlay fixed inset-0 z-50 overflow-y-auto bg-panel text-ink">
        <div className="flex min-h-full flex-col px-5 pb-6 pt-24 sm:px-10 sm:pb-8">
          <nav aria-label="Primary" className="flex flex-1 items-center">
            <ul className="menu-list flex w-full flex-col">
              {menuLinks.map((l, i) => {
                const id = l.href.slice(1);
                return (
                  <li key={l.href} className="menu-item">
                    {/* The row holds the number and the link side by side. Only the link (as wide as its text)
                        is interactive, so empty space beside the text does nothing. */}
                    <div className="menu-row flex items-baseline gap-4 sm:gap-6">
                      <span aria-hidden="true" className="menu-num w-6 shrink-0 text-xs tracking-[0.12em] sm:w-8">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <a
                        href={l.href}
                        onClick={(e) => go(e, l.href)}
                        aria-current={active === id ? "true" : undefined}
                        data-cursor-scale="1.75"
                        className="menu-link inline-block w-fit"
                      >
                        <span className="block overflow-hidden pb-[0.08em]">
                          <span className="menu-text block text-[clamp(2.25rem,min(8.5vw,10vh),6.25rem)] font-semibold leading-[1.02] tracking-[-0.035em]" style={{ "--i": i }}>
                            <span className="flip">
                              <span className="flip-a">{l.label}</span>
                              <span className="flip-b" aria-hidden="true">
                                {l.label}
                              </span>
                            </span>
                          </span>
                        </span>
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="menu-foot flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs uppercase tracking-[0.14em] text-ink/60">
            <span>{profile.role}</span>
            {email ? (
              <a href={email} className="transition-colors hover:text-ink">
                {email.replace(/^mailto:/, "")}
              </a>
            ) : (
              <span>Open to work</span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}