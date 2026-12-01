import ScrollReveal, { ScrollFade } from "./ScrollReveal";
import { aboutDetails, techStack } from "../data/portfolioData";

export default function About() {
  return (
    <ScrollReveal id="about" eyebrow="About" title="A bit about me">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        <ScrollFade className="space-y-4 text-base leading-relaxed text-forest/85 sm:text-lg">
          {aboutDetails.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </ScrollFade>

        <ScrollFade className="glass space-y-6 rounded-[1.75rem] p-6 sm:p-8">
          <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-forest/80">Core stack</h3>
          {Object.entries(techStack).map(([group, items]) => (
            <div key={group}>
              <h4 className="mb-2.5 text-sm font-semibold text-forest">{group}</h4>
              <ul className="flex flex-wrap gap-2">
                {items.map((t) => (
                  <li
                    key={t}
                    className="rounded-full border border-forest/20 bg-white/40 px-3.5 py-1.5 text-sm font-medium text-forest transition-colors hover:border-forest/40 hover:bg-white/70"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </ScrollFade>
      </div>
    </ScrollReveal>
  );
}
