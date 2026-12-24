export type AreaId = "headline" | "about" | "experience" | "skills" | "featured" | "reading";

/** What the visitor wants from the profile. It changes the suggested texts, not the scores. */
export type Goal = "job" | "internship" | "clients" | "none";

export interface Quote {
  /** Exactly as in the visitor's text. */
  text: string;
  why: string;
}

export interface Check {
  id: string;
  area: AreaId;
  /** How much of the area's 100 points it is worth. */
  points: number;
  /** 0 to 1. */
  got: number;
  title: string;
  why: string;
  quotes?: Quote[];
}

export interface AreaReview {
  id: AreaId;
  name: string;
  /** 0 to 100. */
  score: number;
  checks: Check[];
}
