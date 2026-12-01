import ScrollReveal from "./ScrollReveal";
import { certifications } from "../data/portfolioData";

export default function Certifications() {
  return (
    <ScrollReveal id="certifications" eyebrow="Certifications" title="Credentials & achievements">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {certifications.map((c, i) => (
          <a
            key={i}
            href={c.link}
            target="_blank"
            rel="noreferrer"
            className="group rounded-2xl border border-forest/30 p-5 transition hover:border-tomato"
          >
            <h3 className="font-semibold text-forest">{c.name}</h3>
            <p className="mt-1 text-sm text-forest/70">{c.org}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-forest/60">
              <span>{c.date}</span>
              <span className="font-semibold group-hover:text-tomato">Credential &#8599;</span>
            </div>
          </a>
        ))}
      </div>
    </ScrollReveal>
  );
}

