import type { YearMonth } from "./dates";

/** What the visitor gives us, one text for each part of a profile. This is what they see and edit. */
export interface Draft {
  name: string;
  headline: string;
  place: string;
  about: string;
  experience: string;
  education: string;
  projects: string;
  skills: string;
  certificates: string;
  /** E-mail address and links. */
  contact: string;
  /** LinkedIn's own PDF only has the top skills, so a short list there is not a fault. */
  from: "pdf" | "text";
}

export const EMPTY_DRAFT: Draft = { name: "", headline: "", place: "", about: "", experience: "", education: "", projects: "", skills: "", certificates: "", contact: "", from: "text" };

export interface Job {
  title: string;
  company: string;
  /** As written: "January 2026 - June 2026". */
  dates: string;
  start?: YearMonth;
  end?: YearMonth;
  current: boolean;
  place: string;
  text: string;
}

export interface School {
  name: string;
  degree: string;
  /** "Statistics", when the degree names one. */
  field: string;
  dates: string;
  /** The last year of the course. */
  until?: number;
}

export interface Profile extends Omit<Draft, "experience" | "education" | "skills" | "contact"> {
  jobs: Job[];
  schools: School[];
  skills: string[];
  email: string;
  links: string[];
}
