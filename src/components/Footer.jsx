import { contactLinks, profile } from "../data/portfolioData";

export default function Footer({ onReplay }) {
  const email = contactLinks.find((l) => l.label === "Email")?.href;
  return (
    <footer id="contact" className="bg-forest px-5 py-20 text-oat sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-8">
        <h2 className="max-w-2xl font-serif text-4xl font-bold tracking-tight sm:text-5xl">Let's build something together.</h2>
        <a
          href={email}
          className="rounded-full bg-tomato px-7 py-3 text-sm font-semibold text-oat transition hover:brightness-95 active:scale-95"
        >
          Say Hello
        </a>
        <ul className="flex flex-wrap gap-6 text-sm font-medium">
          {contactLinks.map((l) => (
            <li key={l.label}>
              <a href={l.href} target={l.label === "Email" ? undefined : "_blank"} rel="noreferrer" className="underline-offset-4 transition hover:text-tomato hover:underline">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex w-full items-center justify-between border-t border-oat/20 pt-6 text-xs text-oat/60">
          <span>&copy; {new Date().getFullYear()} {profile.name}</span>
          <button onClick={onReplay} className="transition hover:text-tomato">
            Replay Intro
          </button>
        </div>
      </div>
    </footer>
  );
}



