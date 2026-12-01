import { motion } from "framer-motion";
import ScrollReveal from "./ScrollReveal";
import { projects } from "../data/portfolioData";

export default function Projects() {
  return (
    <ScrollReveal id="projects" eyebrow="Projects" title="Featured work">
      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((p, i) => {
          const filled = i === 0 || i === 3; // bento: alternate filled / outlined
          return (
            <motion.article
              key={i}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className={`flex flex-col justify-between rounded-3xl p-6 sm:p-8 ${
                filled ? "bg-forest text-oat" : "border-2 border-forest text-forest"
              } ${i === 0 ? "md:col-span-2" : ""}`}
            >
              <div>
                <h3 className="font-serif text-2xl font-bold">{p.title}</h3>
                <p className={`mt-3 leading-relaxed ${filled ? "text-oat/85" : "text-forest/80"}`}>{p.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {p.tags.map((t, j) => (
                    <li
                      key={j}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        filled ? "border-oat/40" : "border-forest/40"
                      }`}
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 flex gap-5 text-sm font-semibold">
                <a href={p.github} target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-tomato hover:underline">
                  GitHub &#8599;
                </a>
                <a href={p.demo} target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-tomato hover:underline">
                  Live Demo &#8599;
                </a>
              </div>
            </motion.article>
          );
        })}
      </div>
    </ScrollReveal>
  );
}

