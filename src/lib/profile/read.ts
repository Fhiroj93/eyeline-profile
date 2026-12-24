import type { ReadDocument } from "../documents/read-document";
import { fromLinkedInPdf } from "./from-pdf";
import { fromText } from "./from-text";
import { readJobs } from "./jobs";
import { readSchools } from "./schools";
import type { Draft, Profile } from "./types";

/** From a file or a pasted text to the parts of a profile. */
export function toDraft(document: ReadDocument): Draft {
  const draft = (document.kind === "pdf" ? fromLinkedInPdf(document) : null) ?? fromText(document);
  const links = document.links.filter((link) => !draft.contact.includes(link.replace(/^https?:\/\/(?:www\.)?|\/$/g, "")));
  return { ...draft, contact: [draft.contact, ...new Set(links)].filter(Boolean).join("\n") };
}

export const isEmpty = (draft: Draft): boolean => ![draft.headline, draft.about, draft.experience, draft.skills].some((text) => text.trim());

const EMAIL = /(?<![\w.+-])[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,5}/;
const LINK = /(?:https?:\/\/|www\.)[^\s|,;)>\]]+|(?<![\w.@-])(?:[a-z0-9-]{1,63}\.){0,4}[a-z0-9-]{3,63}\.(?:com|in|io|dev|me|org|net|app|co|ai|tech|site|xyz|page)(?:\/[^\s|,;)>\]]*)?/gi;

/** Reads the texts of the draft into jobs, schools, skills and links. */
export function readProfile(draft: Draft): Profile {
  const { experience, education, skills, contact, ...texts } = draft;
  const everything = [contact, draft.about, experience, draft.projects].join("\n");
  return {
    ...texts,
    jobs: readJobs(experience),
    schools: readSchools(education),
    skills: skills
      .split(/[\n,;•·|]/)
      .map((skill) => skill.trim())
      .filter((skill, index, all) => skill && all.indexOf(skill) === index),
    email: everything.match(EMAIL)?.[0] ?? "",
    links: [...new Set(everything.replace(new RegExp(EMAIL, "g"), " ").match(LINK) ?? [])],
  };
}
