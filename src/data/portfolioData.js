// Central place for all personal content. Fill in the [PLACEHOLDER] values later.
import selfie from "../../assets/profile/selfie.jpg";

export const profile = {
  name: "Charles William S. Bajura",
  monogram: "CB",
  role: "Software Developer & Engineer",
  subtitle: "Software Developer",
  photo: selfie,
  resumeUrl: "#", // [RESUME URL] e.g. "/resume.pdf" (file in /public)
  bio:
    "I am a software developer focused on architecting resilient web applications, business systems, and digital tools that solve real-world problems. I bridge clean engineering with thoughtful user experience, turning complex requirements into fast, reliable, and intuitive software. Driven by continuous iteration, feedback, and modern tooling, I build practical solutions designed to scale and deliver measurable value.",
  headline: { text: "I BUILD THINGS THAT ", accent: "work." },
};

export const tickerItems = ["SHIP", "LEARN", "IMPROVE", "BUILD", "SOLVE", "AUTOMATE"];

// Extra paragraphs shown in the About section.
export const aboutDetails = [
  "[YOUR BIO - paragraph 1: background and what drives you.]",
  "[YOUR BIO - paragraph 2: what you've worked on and how you work.]",
];

export const contactLinks = [
  { label: "GitHub", href: "https://github.com/[YOUR-HANDLE]" },
  { label: "LinkedIn", href: "https://linkedin.com/in/[YOUR-HANDLE]" },
  { label: "Email", href: "mailto:[YOUR-EMAIL]" },
];

export const navLinks = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Certifications", href: "#certifications" },
];

export const techStack = {
  "[LANGUAGES]": ["Language 1", "Language 2", "Language 3"],
  "[FRAMEWORKS]": ["Framework 1", "Framework 2", "Framework 3"],
  "[TOOLS]": ["Tool 1", "Tool 2", "Tool 3"],
};

export const projects = [
  {
    title: "[PROJECT TITLE 1]",
    description: "[DESCRIPTION - what it does and why it matters.]",
    tags: ["[TECH TAG]", "[TECH TAG]", "[TECH TAG]"],
    github: "#", // [GITHUB LINK]
    demo: "#", // [LIVE DEMO LINK]
  },
  {
    title: "[PROJECT TITLE 2]",
    description: "[DESCRIPTION - what it does and why it matters.]",
    tags: ["[TECH TAG]", "[TECH TAG]"],
    github: "#",
    demo: "#",
  },
  {
    title: "[PROJECT TITLE 3]",
    description: "[DESCRIPTION - what it does and why it matters.]",
    tags: ["[TECH TAG]", "[TECH TAG]"],
    github: "#",
    demo: "#",
  },
  {
    title: "[PROJECT TITLE 4]",
    description: "[DESCRIPTION - what it does and why it matters.]",
    tags: ["[TECH TAG]", "[TECH TAG]", "[TECH TAG]"],
    github: "#",
    demo: "#",
  },
];

// The first item is rendered as the "active" (tomato) node.
export const experience = [
  {
    title: "[ROLE / DEGREE]",
    org: "[COMPANY / UNIVERSITY]",
    dates: "[DATE RANGE]",
    bullets: ["[KEY BULLET]", "[KEY BULLET]", "[KEY BULLET]"],
  },
  {
    title: "[ROLE / DEGREE]",
    org: "[COMPANY / UNIVERSITY]",
    dates: "[DATE RANGE]",
    bullets: ["[KEY BULLET]", "[KEY BULLET]"],
  },
  {
    title: "[ROLE / DEGREE]",
    org: "[COMPANY / UNIVERSITY]",
    dates: "[DATE RANGE]",
    bullets: ["[KEY BULLET]", "[KEY BULLET]"],
  },
];

export const certifications = Array.from({ length: 6 }, () => ({
  name: "[CERTIFICATION NAME]",
  org: "[ISSUING ORG]",
  date: "[DATE]",
  link: "#", // [CREDENTIAL LINK]
}));


