/** The names of the parts of a profile, on the website and in the PDF, and the lines around them that belong to nobody. */

export type Part = "about" | "experience" | "education" | "projects" | "skills" | "certificates" | "contact" | "headline" | "name" | "place" | "skip";

const NAMES: Record<Part, string> = {
  name: "name",
  headline: "headline",
  place: "location|place",
  about: "about|summary|about me|extracto|acerca de|sobre|resumo|résumé|infos|info|zusammenfassung",
  experience: "experience|work experience|professional experience|internships|internship|volunteering|volunteer experience|experiencia|experiência|expérience|berufserfahrung",
  education: "education|educación|formação acadêmica|formation|ausbildung",
  projects: "projects|project|proyectos|projetos|projets|projekte",
  skills: "skills|top skills|skills & endorsements|key skills|aptitudes principales|principais competências|principales compétences|top-kenntnisse|kenntnisse",
  certificates: "licenses & certifications|licenses and certifications|certifications|certificates",
  contact: "contact|contact info|contactar|contato|coordonnées|kontakt",
  skip: "featured|activity|interests|recommendations|languages|honors & awards|honors-awards|honors and awards|publications|patents|courses|test scores|organizations|causes|analytics|suggested for you|people also viewed|people you may know|more profiles for you|explore premium profiles|you might like|resources|services|idiomas|langues|sprachen|profile language|public profile & url",
};

const LOOKUP = new Map(Object.entries(NAMES).flatMap(([part, names]) => names.split("|").map((name) => [name, part as Part] as const)));

/** The part that starts with this line, or undefined for ordinary text. */
export const partOf = (line: string): Part | undefined => LOOKUP.get(line.toLowerCase().replace(/[:\s]+$/, "").trim());

/** Menus, buttons and counters that come along when someone copies the whole page. */
const NOISE =
  /^(?:(?:…|\.{3})?\s?see (?:more|less|all)(?:.*)?|show (?:more|less|all)\b.*|show credential|edit|home|my network|jobs|messaging|notifications|me|for business|(?:try|get|reactivate|retry) premium.*|skip to .*|background image.*|open to(?: work)?|add profile section|enhance profile|add section|message|follow(?:ing)?|connect|pending|more|save in sales navigator|contact info|[\d,.+]+\s(?:connections?|followers?|impressions?|profile views?|post impressions|search appearances)|.*\bmutual connections?\b.*|(?:he|she|they)\/(?:him|her|them)|\(?(?:he|she|they)\/(?:him|her|them)\)?|·?\s?(?:1st|2nd|3rd\+?)(?: degree connection)?|(?:first|second|third) degree connection|add verification badge|verify now|verified|private to you|only visible to you|discover who.*|see who.*|start a post|created a .*|posts|comments|videos|images|articles|\d+ (?:reactions?|comments?|reposts?)|page \d+ of \d+|image|logo|\d+\s?\/\s?\d+)$/i;

export const isNoise = (line: string): boolean => NOISE.test(line.trim());
