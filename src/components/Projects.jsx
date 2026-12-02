import { motion, useReducedMotion } from "framer-motion";
import ScrollReveal, { ScrollFade, Stage } from "./ScrollReveal";
import ImagePlaceholder from "./ImagePlaceholder";
import { projects } from "../data/portfolioData";

// Bento rhythm on a 5-column desktop grid: 3+2, then 2+3. One column on mobile.
const SPANS = ["md:col-span-3", "md:col-span-2", "md:col-span-2", "md:col-span-3"];
// Cards 0 and 3 use the solid forest surface, the others use glass.
const isForest = (i) => i === 0 || i === 3;

function ProjectCard({ p, i }) {
  const reduce = useReducedMotion();
  const dark = isForest(i);
  return (
    // Right-hand card of each row starts a little later, so a row reveals left to right.
    <ScrollFade lift stages delay={i % 2 ? 72 : 0} className={SPANS[i % SPANS.length]}>
      <motion.article
        whileHover={reduce ? undefined : { y: -5 }}
        transition={{ type: "spring", stiffness: 320, damping: 24 }}
        className={`group flex h-full flex-col rounded-[1.75rem] p-3 ${dark ? "surface-forest" : "glass"}`}
      >
        <Stage n={1} className="aspect-[16/10] overflow-hidden rounded-[1.25rem] md:aspect-auto md:h-56">
          <ImagePlaceholder
            src={p.image?.src}
            alt={p.image?.alt}
            label="Project image"
            className="transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        </Stage>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <Stage n={2} className="flex items-start justify-between gap-3">
            <h3 className="text-xl font-semibold tracking-[-0.015em] sm:text-2xl">{p.title}</h3>
            {p.placeholder && (
              <span
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  dark ? "border-oat/40 text-oat" : "border-forest/30 text-forest/80"
                }`}
              >
                Placeholder
              </span>
            )}
          </Stage>
          <Stage as="p" n={3} className={`mt-2 text-base leading-relaxed ${dark ? "text-oat/85" : "text-forest/85"}`}>
            {p.description}
          </Stage>

          <Stage as="ul" n={4} className="mt-4 flex flex-wrap gap-2">
            {p.tags.map((t, j) => (
              <li
                key={j}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  dark
                    ? "border-oat/25 bg-oat/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                    : "border-white/70 bg-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                }`}
              >
                {t}
              </li>
            ))}
          </Stage>

          <Stage n={4} className="mt-auto flex min-h-11 items-center gap-5 pt-5 text-sm font-semibold">
            {p.links?.length ? (
              p.links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {l.label} <span aria-hidden="true">&#8599;</span>
                </a>
              ))
            ) : (
              <span className={`text-sm font-normal ${dark ? "text-oat/80" : "text-forest/80"}`}>
                Project links will appear here.
              </span>
            )}
          </Stage>
        </div>
      </motion.article>
    </ScrollFade>
  );
}

export default function Projects() {
  return (
    <ScrollReveal id="projects" eyebrow="Projects" title="Featured work">
      <div className="grid gap-4 md:grid-cols-5 md:gap-5">
        {projects.map((p, i) => (
          <ProjectCard key={i} p={p} i={i} />
        ))}
      </div>
    </ScrollReveal>
  );
}
