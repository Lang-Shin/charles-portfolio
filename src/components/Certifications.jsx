import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Ambient, ScrollFade, SectionHeader, Stage } from "./ScrollReveal";
import ImagePlaceholder from "./ImagePlaceholder";
import { certifications } from "../data/portfolioData";

const SPEED = 40; // px per second (target range 35-50)
const MAX_REPEAT = 12;

function CertCard({ c }) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      whileHover={reduce ? undefined : { y: -3 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="glass flex w-[16.5rem] shrink-0 flex-col rounded-[1.75rem] p-3 sm:w-[19rem]"
    >
      <Stage n={1} className="aspect-[16/10] overflow-hidden rounded-[1.1rem]">
        <ImagePlaceholder src={c.image?.src} alt={c.image?.alt} label="Certificate image" />
      </Stage>
      <div className="flex flex-1 flex-col p-5">
        <Stage as="h3" n={2} className="text-lg font-semibold tracking-tight text-forest">
          {c.title}
        </Stage>
        <Stage as="p" n={3} className="mt-0.5 text-base text-forest/85">
          {c.issuer}
        </Stage>
        <Stage as="p" n={3} className="mt-3 text-sm text-forest/80">
          {c.date}
        </Stage>
        <Stage n={4} className="mt-auto flex items-center justify-between gap-3 pt-4">
          {c.credentialUrl ? (
            <a
              href={c.credentialUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold text-forest underline-offset-4 hover:underline"
            >
              View credential <span aria-hidden="true">&#8599;</span>
            </a>
          ) : (
            <span className="text-sm text-forest/80">Credential link (optional)</span>
          )}
          {c.placeholder && (
            <span className="rounded-full border border-forest/30 px-2.5 py-0.5 text-xs font-medium text-forest/80">
              Placeholder
            </span>
          )}
        </Stage>
      </div>
    </motion.article>
  );
}

// One full pass over the data. `hidden` copies are removed from the a11y tree and tab order.
function CardSet({ items, hidden, setRef }) {
  return (
    <div
      ref={setRef}
      className="flex shrink-0 gap-5 pr-5"
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
    >
      {items.map((c, i) => (
        <CertCard key={i} c={c} />
      ))}
    </div>
  );
}

/**
 * Seamless marquee. The track is [group][group]; each group is the data repeated enough
 * times to be at least as wide as the viewport. The track translates by exactly one
 * group width, so the loop point is invisible. Duration = group width / SPEED.
 *
 * Modes:
 *  - "auto":   CSS animation (compositor-only transform).
 *  - "manual": animation off, viewport scrolls natively (touch / wheel / keyboard).
 * Switching converts between transform offset and scrollLeft so nothing jumps.
 */
function CertCarousel({ items, animated }) {
  const viewport = useRef(null);
  const track = useRef(null);
  const firstSet = useRef(null);
  const pendingScroll = useRef(null);

  const [repeat, setRepeat] = useState(1);
  const [dist, setDist] = useState(0);
  const [delay, setDelay] = useState(0);
  const [mode, setMode] = useState(animated ? "auto" : "manual");
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  // Size the group to the viewport and derive distance/duration from real widths.
  useLayoutEffect(() => {
    if (!animated) return;
    const vp = viewport.current;
    const set = firstSet.current;
    if (!vp || !set) return;
    const measure = () => {
      const setW = set.getBoundingClientRect().width;
      const vw = vp.clientWidth;
      if (!setW) return;
      const r = Math.min(MAX_REPEAT, Math.max(1, Math.ceil(vw / setW)));
      setRepeat(r);
      setDist(r * setW);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    ro.observe(set);
    return () => ro.disconnect();
  }, [animated, items.length]);

  // Pause while off-screen or when the tab is hidden.
  useEffect(() => {
    const vp = viewport.current;
    if (!vp || !animated) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0 });
    io.observe(vp);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [animated]);

  // Apply a queued scroll position in the same frame the mode changes.
  useLayoutEffect(() => {
    if (pendingScroll.current != null && viewport.current) {
      viewport.current.scrollLeft = pendingScroll.current;
      pendingScroll.current = null;
    }
  }, [mode]);

  const toManual = () => {
    if (mode === "manual" || !track.current) return;
    const tx = new DOMMatrixReadOnly(getComputedStyle(track.current).transform).m41;
    pendingScroll.current = Math.max(0, -tx);
    setMode("manual");
  };
  const toAuto = () => {
    const off = viewport.current?.scrollLeft ?? 0;
    setDelay(dist ? -((off % dist) / SPEED) : 0);
    pendingScroll.current = 0;
    setMode("auto");
  };

  const running = mode === "auto" && inView && tabVisible;
  const manual = mode === "manual";

  return (
    <>
      <ScrollFade lift stages>
        <div
          ref={viewport}
          role="region"
          aria-label="Certifications, scrollable"
          tabIndex={0}
          onFocus={animated ? toManual : undefined}
          className="carousel carousel-mask no-scrollbar -my-12 overflow-x-auto overscroll-x-contain py-12"
        >
          <div
            ref={track}
            data-mode={mode}
            data-running={running}
            className={`carousel-track flex w-max ${animated ? "" : "px-5 sm:px-8"}`}
            style={{
              "--carousel-distance": `${dist}px`,
              "--carousel-duration": `${Math.max(10, dist / SPEED)}s`,
              "--carousel-delay": `${delay}s`,
            }}
          >
            <div className="flex shrink-0" data-group="a">
              {Array.from({ length: animated ? repeat : 1 }).map((_, i) => (
                <CardSet key={i} items={items} hidden={i > 0} setRef={i === 0 ? firstSet : undefined} />
              ))}
            </div>
            {animated && (
              <div className="flex shrink-0" data-group="b" aria-hidden="true" inert>
                {Array.from({ length: repeat }).map((_, i) => (
                  <CardSet key={i} items={items} hidden />
                ))}
              </div>
            )}
          </div>
        </div>
      </ScrollFade>

      {animated && (
        <div className="mt-6 flex justify-center px-5">
          <button
            type="button"
            onClick={manual ? toAuto : toManual}
            aria-pressed={manual}
            className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-forest transition active:scale-95"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              {manual ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
            </svg>
            {manual ? "Resume carousel" : "Pause carousel"}
          </button>
        </div>
      )}
    </>
  );
}

export default function Certifications() {
  const reduce = useReducedMotion();
  const items = Array.isArray(certifications) ? certifications : [];

  let body;
  if (items.length === 0) {
    body = (
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <ScrollFade lift>
          <p className="glass rounded-[1.75rem] p-6 text-forest/85">Certifications will appear here.</p>
        </ScrollFade>
      </div>
    );
  } else if (items.length === 1) {
    body = (
      <div className="mx-auto flex max-w-6xl justify-center px-5 sm:px-8">
        <ScrollFade lift stages>
          <CertCard c={items[0]} />
        </ScrollFade>
      </div>
    );
  } else {
    body = <CertCarousel items={items} animated={!reduce} />;
  }

  return (
    <section id="certifications" className="relative isolate py-20 md:py-28">
      <Ambient tone="certifications" />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader eyebrow="Certifications" title="Credentials & achievements" />
      </div>
      {body}
    </section>
  );
}
