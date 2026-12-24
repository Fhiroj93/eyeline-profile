export interface ProjectIdea {
  title: string;
  build: string;
  /** Skills it shows. Names from src/lib/skills.ts. */
  proves: string[];
  time: string;
}

export interface RolePack {
  id: string;
  /** Used inside sentences: "data analyst". */
  name: string;
  /** What recruiters type to find this role, in lower case and without hyphens. The best one comes first. */
  titles: string[];
  /**
   * Skills that most adverts for this role ask for. Names from src/lib/skills.ts.
   * "Power BI|Tableau" means that one of them is enough.
   */
  core: string[];
  /** Good to have. */
  extra: string[];
  /** What this person does and for whom. Only blanks, because we do not know the facts. */
  helps: string;
  /** Lines for a job description that is still empty. */
  lines: string[];
  /** The number that proves good work, as a blank. */
  proof: string;
  /** What belongs into LinkedIn's Featured section for this role. */
  featured: string[];
  projects: ProjectIdea[];
}
