/**
 * How much text LinkedIn accepts, and how much of it people see before they press "see more".
 *
 * LinkedIn changes these numbers from time to time. When you update one, change the date as well.
 * Only the number of skills is on LinkedIn's own help pages. The rest comes from the two guides below,
 * so the site always says "about" when it shows them.
 */
export const LIMITS = {
  checked: "24 December 2026",
  /** Characters that fit in the headline. */
  headline: 220,
  /** What is left of it in search results, invitations and comments. */
  headlineInLists: 65,
  /** Characters that fit in About. */
  about: 2600,
  /** What people see of About before "see more". */
  aboutPreview: 300,
  /** Characters that fit in the description of one job. */
  jobText: 2000,
  skills: 100,
} as const;

export interface Source {
  name: string;
  says: string;
  href: string;
}

export const LIMIT_SOURCES: readonly Source[] = [
  { name: "LinkedIn Help, Add and remove skills", says: "up to 100 skills", href: "https://www.linkedin.com/help/linkedin/answer/a549047" },
  { name: "AuthoredUp, LinkedIn character limits, updated November 2026", says: "headline 220, of which 60 to 70 show in lists; About 2,600, of which about 300 show; 2,000 for each job", href: "https://authoredup.com/blog/linkedin-character-limit" },
  { name: "Eden, LinkedIn character limits, August 2026", says: "headline 220, of which about 65 show in search; About 2,600, of which about 300 show", href: "https://eden.so/blog/linkedin-character-limits/" },
];

/** Where LinkedIn keeps the button for the PDF. Its help page was read on the date above. */
export const PDF_HELP = "https://www.linkedin.com/help/linkedin/answer/a541960";
