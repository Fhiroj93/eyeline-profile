/** Everything you need to change to make this project your own is in this file. */
export const site = {
  name: "Eyeline",
  title: "Eyeline: see your LinkedIn profile the way recruiters do",
  description: "See what gets read on your LinkedIn profile and what gets skipped, then fix it. Not affiliated with LinkedIn.",
  /** The address of the live site, used for link previews and the sitemap. */
  url: "https://eyeline-profile.vercel.app",
  repo: "https://github.com/Fhiroj93/eyeline-profile",
  author: {
    name: "Fhiroj Shaik",
    brand: "Learn with Fhiroj",
    github: "https://github.com/Fhiroj93",
    email: "fhirojshaik231@gmail.com",
    courses: "https://learn-with-fhiroj-courses.netlify.app/",
    youtube: "https://www.youtube.com/@lwf_123f",
    instagram: "https://www.instagram.com/learn.with.fhiroj/",
  },
} as const;

export const contactLinks = [
  { label: "GitHub", href: site.author.github },
  { label: "Email", href: `mailto:${site.author.email}` },
  { label: "Free AI courses", href: site.author.courses },
  { label: "YouTube", href: site.author.youtube },
  { label: "Instagram", href: site.author.instagram },
] as const;
