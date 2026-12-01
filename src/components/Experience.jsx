import ScrollReveal, { ScrollFade } from "./ScrollReveal";
import { experience } from "../data/portfolioData";

export default function Experience() {
  return (
    <ScrollReveal id="experience" eyebrow="Experience & Education" title="Where I've been">
      <ol className="relative max-w-3xl">
        {/* vertical rail */}
        <span aria-hidden="true" className="absolute bottom-2 left-[9px] top-2 w-px bg-forest/20" />
        {experience.map((t, i) => (
          <ScrollFade as="li" key={i} className="relative pb-6 pl-10 last:pb-0 sm:pl-12">
            <span
              aria-hidden="true"
              className={`absolute left-0 top-7 h-[19px] w-[19px] rounded-full border-2 ${
                i === 0 ? "border-tomato bg-tomato shadow-[0_0_0_5px_rgba(242,70,46,0.15)]" : "border-forest/60 bg-oat"
              }`}
            />
            <div className="glass rounded-[1.5rem] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <h3 className="text-lg font-semibold tracking-tight text-forest sm:text-xl">{t.title}</h3>
                <p className="text-sm font-medium text-forest/80">{t.dates}</p>
              </div>
              <p className="mt-0.5 text-base text-forest/85">{t.org}</p>
              {t.description && <p className="mt-3 leading-relaxed text-forest/85">{t.description}</p>}
              {t.highlights?.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-forest/85 marker:text-forest/50">
                  {t.highlights.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              )}
              {t.placeholder && (
                <span className="mt-4 inline-block rounded-full border border-forest/30 px-2.5 py-0.5 text-xs font-medium text-forest/80">
                  Placeholder
                </span>
              )}
            </div>
          </ScrollFade>
        ))}
      </ol>
    </ScrollReveal>
  );
}
