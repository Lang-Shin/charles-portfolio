import { contactLinks, profile } from "../data/portfolioData";
import { ScrollFade, Stage } from "./ScrollReveal";

export default function Footer() {
  const email = contactLinks.find((l) => l.label === "Email")?.href;
  const pill =
    "pill-dark inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-ink";

  // Contact is a full-viewport screen: the footer is at least as tall as the viewport, so the page can never end
  // with the previous section showing above it. The heading block is centred in the space between the top
  // padding (which clears the fixed menu button) and the copyright row at the bottom.
  return (
    <footer id="contact" className="contact-screen relative isolate flex flex-col overflow-hidden px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-24 text-ink sm:px-10 sm:pb-[max(2rem,env(safe-area-inset-bottom))] sm:pt-28 lg:px-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(44rem 26rem at 85% 0%, rgba(97, 217, 233, 0.04), transparent 65%), radial-gradient(36rem 24rem at 0% 100%, rgba(97,217,233,0.04), transparent 65%)",
        }}
      />
      <div className="mx-auto flex w-full max-w-[88rem] flex-1 flex-col">
        <div className="my-auto flex flex-col items-start gap-8 py-10">
        {/* Three groups, revealed one after another as the footer comes into view */}
        <ScrollFade
          as="h2"
          exit={false}
          lift={10}
          className="max-w-2xl text-balance pb-[0.12em] text-4xl font-semibold leading-[1.06] tracking-[-0.025em] text-ink sm:text-6xl"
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
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-ink/20 pt-6 text-sm text-ink/80">
          <span>&copy; {new Date().getFullYear()} {profile.name}</span>
        </div>
      </div>
    </footer>
  );
}
