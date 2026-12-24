import type { Source } from "./limits";

/** What the path of the light is built from. Each entry was opened and read before it was added. */
export interface Finding extends Source {
  /** What the model does with it. */
  use: string;
}

export const RESEARCH: readonly Finding[] = [
  {
    name: "Rayner and others, 2011, Eye movements and word skipping during reading",
    says: "Words of three letters are skipped about 67% of the time, words of seven or eight letters only about 20% of the time.",
    use: "Long words get the light more often than short ones.",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3543826/",
  },
  {
    name: "Moats and Tolman, Eye movements and reading, on Reading Rockets",
    says: "The eye rests for about a quarter of a second on a word that carries meaning. It takes in seven to nine letters to the right of that point and three or four to the left.",
    use: "The light rests for about that long, and the words beside it are half seen.",
    href: "https://www.readingrockets.org/topics/reading-and-brain/articles/eye-movements-and-reading",
  },
  {
    name: "Pernice, Nielsen Norman Group, 2017, F-shaped pattern of reading on the web",
    says: "First lines get more looks than later ones, and the first words of a line more than the words after them.",
    use: "The start of each part and the left edge get the light first.",
    href: "https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/",
  },
  {
    name: "Nielsen, Nielsen Norman Group, 2007, Show numbers as numerals",
    says: "Digits often stop the wandering eye, even inside text that people otherwise ignore.",
    use: "A number pulls the light.",
    href: "https://www.nngroup.com/articles/web-writing-show-numbers-as-numerals/",
  },
  {
    name: "Ladders, 2018, eye tracking with recruiters, as reported by HR Dive",
    says: "Recruiters skim a résumé for 7.4 seconds on average.",
    use: "The light stops after 7.4 seconds. The study was about résumés, so for a profile this is a guess.",
    href: "https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/",
  },
];

/** How long the first look takes in our model, in seconds. */
export const FIRST_LOOK = 7.4;
