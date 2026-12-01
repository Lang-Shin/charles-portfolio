import ScrollReveal from "./ScrollReveal";
import { aboutDetails, techStack } from "../data/portfolioData";

export default function About() {
  return (
    <ScrollReveal id="about" eyebrow="About" title="A bit about me">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-4 leading-relaxed text-forest/85">
          {aboutDetails.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="space-y-6">
          {Object.entries(techStack).map(([group, items]) => (
            <div key={group}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-forest/60">{group}</h3>
              <ul className="flex flex-wrap gap-2">
                {items.map((t) => (
                  <li
                    key={t}
                    className="rounded-full border border-forest/30 px-3 py-1 text-sm font-medium text-forest transition hover:border-tomato hover:text-tomato"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </ScrollReveal>
  );
}


