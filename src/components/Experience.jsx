import ScrollReveal, { ScrollFade, Stage } from "./ScrollReveal";
import { experience } from "../data/portfolioData";

export default function Experience() {
  return (
    <ScrollReveal id="experience" eyebrow="Experience" title="Where I've been">
      <ol className="relative max-w-3xl">
        {/* vertical rail */}
        <span
          aria-hidden="true"
          className="absolute bottom-3 left-[9px] top-3 w-px bg-gradient-to-b from-ink/10 via-ink/30 to-ink/10"
        />
        {experience.map((t, i) => (
          <ScrollFade as="li" key={i} lift stages delay={i * 24} className="relative pb-7 pl-10 last:pb-0 sm:pl-12">
            <span
              aria-hidden="true"
              className={`absolute left-0 top-7 h-[19px] w-[19px] rounded-full border-2 ${
                i === 0
                  ? "border-white/80 bg-accent shadow-[0_0_0_5px_rgba(34,211,238,0.16),0_2px_6px_rgba(34,211,238,0.5)]"
                  : "border-ink/50 bg-panel shadow-[inset_0_1px_0_rgba(238,242,255,0.3)]"
              }`}
            />
            <div className="glass rounded-[1.75rem] p-5 sm:p-7">
              <Stage n={2} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <h3 className="text-lg font-semibold tracking-[-0.015em] text-ink sm:text-xl">{t.title}</h3>
                <p className="text-sm font-medium text-ink/80">{t.dates}</p>
              </Stage>
              <Stage as="p" n={3} className="mt-0.5 text-base text-ink/85">
                {t.org}
              </Stage>
              {t.description && (
                <Stage as="p" n={3} className="mt-3 leading-[1.7] text-ink/85">
                  {t.description}
                </Stage>
              )}
              {t.highlights?.length > 0 && (
                <Stage as="ul" n={4} className="mt-3 list-disc space-y-1 pl-5 text-ink/85 marker:text-ink/50">
                  {t.highlights.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </Stage>
              )}
              {t.placeholder && (
                <Stage as="span" n={4} className="mt-4 inline-block rounded-full border border-ink/30 px-2.5 py-0.5 text-xs font-medium text-ink/80">
                  Placeholder
                </Stage>
              )}
            </div>
          </ScrollFade>
        ))}
      </ol>
    </ScrollReveal>
  );
}
