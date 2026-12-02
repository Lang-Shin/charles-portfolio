import { contactLinks, profile } from "../data/portfolioData";
import { ScrollFade, Stage } from "./ScrollReveal";

export default function Footer({ onReplay }) {
  const email = contactLinks.find((l) => l.label === "Email")?.href;
  const pill =
    "inline-flex h-11 items-center rounded-full border border-oat/25 bg-oat/10 px-5 text-sm font-medium text-oat shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors";

  return (
    <footer id="contact" className="relative isolate overflow-hidden bg-forest px-5 py-20 text-oat sm:px-8 md:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(44rem 26rem at 85% 0%, rgba(255,255,255,0.1), transparent 65%), radial-gradient(36rem 24rem at 0% 100%, rgba(242,70,46,0.12), transparent 65%)",
        }}
      />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8">
        {/* Three groups, revealed one after another as the footer comes into view */}
        <ScrollFade
          as="h2"
          exit={false}
          lift={10}
          className="max-w-2xl text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.025em] sm:text-6xl"
        >
          Let&rsquo;s build something together.
        </ScrollFade>

        <ScrollFade delay={40} exit={false} lift={10}>
          {email ? (
            <a
              href={email}
              className="inline-flex h-12 items-center rounded-full bg-tomato px-8 text-base font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_24px_-8px_rgba(242,70,46,0.7)] transition active:scale-95"
            >
              Say Hello
            </a>
          ) : (
            <button
              type="button"
              aria-disabled="true"
              title="Email not configured yet"
              className="inline-flex h-12 cursor-not-allowed items-center rounded-full bg-tomato px-8 text-base font-semibold text-white opacity-60"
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
                  className={`${pill} hover:bg-oat/20`}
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

        <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-oat/20 pt-6 text-sm text-oat/80">
          <span>&copy; {new Date().getFullYear()} {profile.name}</span>
          <button type="button" onClick={onReplay} className="rounded-full px-3 py-2 transition hover:text-white">
            Replay Intro
          </button>
        </div>
      </div>
    </footer>
  );
}
