// Central place for all personal content. Fill in the [PLACEHOLDER] values later.
import selfie from "../../assets/profile/selfie2.png";

export const profile = {
  name: "Charles William S. Bajura",
  monogram: "CB",
  role: "Software Developer </>",
  subtitle: "Software Developer",
  photo: selfie,
  resumeUrl: "", // e.g. "/resume.pdf" (file in /public). Empty = button shows as unavailable.
  bio:
    "I am a software developer focused on architecting resilient web applications, business systems, and digital tools that solve real-world problems. I bridge clean engineering with thoughtful user experience, turning complex requirements into fast, reliable, and intuitive software. Driven by continuous iteration, feedback, and modern tooling, I build practical solutions designed to scale and deliver measurable value.",
  headline: { text: "I build things that ", accent: "work." },
};

export const tickerItems = ["SHIP", "LEARN", "IMPROVE", "BUILD", "SOLVE", "AUTOMATE"];

// Extra paragraphs shown in the About section.
export const aboutDetails = [
  "One person instead of a distributed team: interface, API, database, pipeline and tests, in a single pair of hands. Nothing gets lost between departments, because there are no departments.",
];

// Leave `href` empty until you have the real URL; empty entries render as inactive.
export const contactLinks = [
  { label: "GitHub", href: "https://github.com/Lang-Shin" }, // e.g. "https://github.com/your-handle"
  { label: "Facebook", href: "https://www.facebook.com/charles.bajura" }, // e.g. "https://linkedin.com/in/your-handle"
  { label: "Email", href: "" }, // e.g. "mailto:you@example.com"
];

export const navLinks = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Certifications", href: "#certifications" },
];

// Placeholder groups. Replace names and items freely; the UI renders whatever is here.
export const techStack = {
  Languages: ["Language one", "Language two", "Language three"],
  Frameworks: ["Framework one", "Framework two", "Framework three"],
  Tools: ["Tool one", "Tool two", "Tool three"],
};

// Each project: image.src (path or import) + image.alt, links = [{ label, href }].
// `placeholder: true` shows the "Placeholder" badge; remove it once content is real.
export const projects = [
  {
    placeholder: true,
    title: "Project title",
    description: "A short description of what this project does and the problem it solves.",
    tags: ["Tech tag", "Tech tag", "Tech tag"],
    image: { src: "", alt: "" },
    links: [], // e.g. [{ label: "GitHub", href: "https://..." }, { label: "Live demo", href: "https://..." }]
  },
  {
    placeholder: true,
    title: "Project title",
    description: "A short description of what this project does and the problem it solves.",
    tags: ["Tech tag", "Tech tag"],
    image: { src: "", alt: "" },
    links: [],
  },
  {
    placeholder: true,
    title: "Project title",
    description: "A short description of what this project does and the problem it solves.",
    tags: ["Tech tag", "Tech tag"],
    image: { src: "", alt: "" },
    links: [],
  },
  {
    placeholder: true,
    title: "Project title",
    description: "A short description of what this project does and the problem it solves.",
    tags: ["Tech tag", "Tech tag", "Tech tag"],
    image: { src: "", alt: "" },
    links: [],
  },
];

// Experience entries. `highlights` is optional.
export const experience = [
  {
    placeholder: true,
    title: "Role or position",
    org: "Company or organization",
    dates: "Start - End",
    description: "A short description of your responsibilities, focus, and impact.",
    highlights: [],
  },
  {
    placeholder: true,
    title: "Role or position",
    org: "Company or organization",
    dates: "Start - End",
    description: "A short description of your responsibilities, focus, and impact.",
    highlights: [],
  },
];

// `credentialUrl` is optional; leave empty to hide the link.
export const certifications = [
  {
    placeholder: true,
    title: "Certification title",
    issuer: "Issuing organization",
    date: "Issue date",
    image: { src: "", alt: "" },
    credentialUrl: "",
  },
  {
    placeholder: true,
    title: "Certification title",
    issuer: "Issuing organization",
    date: "Issue date",
    image: { src: "", alt: "" },
    credentialUrl: "",
  },
  {
    placeholder: true,
    title: "Certification title",
    issuer: "Issuing organization",
    date: "Issue date",
    image: { src: "", alt: "" },
    credentialUrl: "",
  },
];
// About headline: each line is a lead phrase plus a highlighted word. Edit freely.
export const aboutHeadline = [
  { lead: "I build", word: "front.", bg: "#22d3ee" },
  { lead: "I build", word: "back.", bg: "#a78bfa" },
  { lead: "I test", word: "everything.", bg: "#f0abfc" },
];
