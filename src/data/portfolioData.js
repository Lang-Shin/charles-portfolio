// Central place for all personal content. Fill in the [PLACEHOLDER] values later.
import selfie from "../../assets/profile/selfie2.png";
import javascriptLogo from "../../assets/languages/js.png";
import typescriptLogo from "../../assets/languages/ts.png";
import pythonLogo from "../../assets/languages/python.webp";
import javaLogo from "../../assets/languages/java.png";
import reactLogo from "../../assets/tools/react.png";
import laravelLogo from "../../assets/frameworks/laravel.png";
import fastapiLogo from "../../assets/frameworks/fastapi.webp";
import supabaseLogo from "../../assets/tools/supabase.webp";
import cloudflareLogo from "../../assets/tools/cloudflare.png";
import vscodeLogo from "../../assets/tools/vscode.png";
import opencodeLogo from "../../assets/tools/opencode.png";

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
  // Hero statement. The visual line breaks live in Hero.jsx; this is the plain sentence.
  statement: "Turning business challenges into digital solutions.",
  tagline:
    "I build web applications and business systems that simplify everyday operations and turn ideas into practical digital solutions.",
  // Profile section: a refined introduction. Edit freely.
  intro: [
    "I am a full-stack software developer. I build web applications and business systems end to end: the interface, the API and the database.",
    "I care about software that is practical, dependable and easy to use, and I am exploring emerging technologies and how they can fit into real products.",
  ],
};

// Logo marquee. Local files from assets/languages, assets/frameworks and assets/tools. `width` and `height`
// are the files' natural size (they reserve the right box before the image loads). `invert` is for a
// near-black logo that would disappear on the dark page.
export const techLogos = [
  { name: "JavaScript", src: javascriptLogo, width: 1200, height: 1200 },
  { name: "TypeScript", src: typescriptLogo, width: 450, height: 450 },
  { name: "Python", src: pythonLogo, width: 512, height: 512 },
  { name: "Java", src: javaLogo, width: 348, height: 348 },
  { name: "React", src: reactLogo, width: 533, height: 576 },
  { name: "Laravel", src: laravelLogo, width: 547, height: 365 },
  { name: "FastAPI", src: fastapiLogo, width: 300, height: 300 },
  { name: "Supabase", src: supabaseLogo, width: 512, height: 512 },
  { name: "Cloudflare", src: cloudflareLogo, width: 447, height: 447 },
  { name: "Visual Studio Code", src: vscodeLogo, width: 447, height: 447 },
  { name: "OpenCode", src: opencodeLogo, width: 554, height: 554, invert: true },
];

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
  { label: "Profile", href: "#about" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "Projects", href: "#projects" },
  { label: "Credentials", href: "#credentials" },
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
// Profile facts shown beside the introduction.
export const profileFacts = [
  { label: "Focus", value: "Full-stack web development" },
  { label: "Builds", value: "Business systems and digital tools" },
  { label: "Exploring", value: "Emerging technologies" },
];
// Profile headline: each line is a lead phrase plus a highlighted word. Edit freely.
export const aboutHeadline = [
  { lead: "I build", word: "front.", bg: "#22cce3" },
  { lead: "I build", word: "back.", bg: "#a78bfa" },
  { lead: "I test", word: "everything.", bg: "#efa9f4" },
];
