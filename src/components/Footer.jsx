import { contactLinks, profile } from "../data/portfolioData";
import { ScrollFade, Stage } from "./ScrollReveal";

export default function Footer({ onReplay }) {
  const email = contactLinks.find((l) => l.label === "Email")?.href;
  const pill =
    "pill-dark inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-ink";

  return (
    <footer id="contact" className="relative isolate overflow-hidden bg-panel/70 px-5 py-20 text-ink sm:px-8 md:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(44rem 26rem at 85% 0%, rgba(139,92,246,0.22), transparent 65%), radial-gradient(36rem 24rem at 0% 100%, rgba(34,211,238,0.12), transparent 65%)",
        }}
      />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8">
        {/* Three groups, revealed one after another as the footer comes into view */}
        <ScrollFade
          as="h2"
          exit={false}
          lift={10}
          className="max-w-2xl text-balance bg-linear-to-r from-ink via-sky-200 to-violet-300 bg-clip-text pb-[0.12em] text-4xl font-semibold leading-[1.06] tracking-[-0.025em] text-transparent sm:text-6xl"
        >
          Let&rsquo;s build something together.
        </ScrollFade>

        <ScrollFade delay={40} exit={false} lift={10}>
          {email ? (
            <a
              href={email}
              className="btn-accent press inline-flex h-12 items-center rounded-full px-8 text-base font-semibold text-canvas"
            >
              Say Hello
            </a>
          ) : (
            <button
              type="button"
              aria-disabled="true"
              title="Email not configured yet"
              className="btn-accent inline-flex h-12 cursor-not-allowed items-center rounded-full px-8 text-base font-semibold text-canvas opacity-60"
            >
              Say Hello
            </button>
          )}
        </ScrollFade>

        <ScrollFade as="ul" stages step={36} exit={false} className="flex flex-wrap gap-3">
          {contactLinks.map((l, i) => (
            <Stage as="li" n={i + 1} key={l.label}>
              {l.href ? (
                <a
                  href={l.href}
                  target={l.href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noreferrer"
                  className={pill}
                >
                  {l.label}
                </a>
              ) : (
                <span aria-disabled="true" title="Link not configured yet" className={`${pill} cursor-not-allowed opacity-60`}>
                  {l.label}
                </span>
              )}
            </Stage>
          ))}
        </ScrollFade>

        <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-ink/20 pt-6 text-sm text-ink/80">
          <span>&copy; {new Date().getFullYear()} {profile.name}</span>
          <button type="button" onClick={onReplay} className="rounded-full px-3 py-2 transition hover:text-white">
            Replay Intro
          </button>
        </div>
      </div>
    </footer>
  );
}
