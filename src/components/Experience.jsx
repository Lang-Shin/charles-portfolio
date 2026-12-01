import ScrollReveal from "./ScrollReveal";
import { experience } from "../data/portfolioData";

export default function Experience() {
  return (
    <ScrollReveal id="experience" eyebrow="Experience & Education" title="Where I've been">
      <ol className="relative ml-3 border-l-2 border-forest/25">
        {experience.map((t, i) => (
          <li key={i} className="relative pb-10 pl-8 last:pb-0">
            <span
              aria-hidden="true"
              className={`absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-2 ${
                i === 0 ? "border-tomato bg-tomato" : "border-forest bg-oat"
              }`}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-tomato">{t.dates}</p>
            <h3 className="mt-1 font-serif text-xl font-bold text-forest">{t.title}</h3>
            <p className="text-forest/70">{t.org}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-forest/85 marker:text-forest/50">
              {t.bullets.map((b, j) => (
                <li key={j}>{b}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </ScrollReveal>
  );
}


