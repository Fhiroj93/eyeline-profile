"use client";

import { LIMITS } from "@/data/limits";
import type { AreaReview, Review } from "@/lib/review";
import { noteFor } from "@/lib/review/experience";
import { ideasFor } from "@/lib/review/featured";
import { skillStates } from "@/lib/review/skills";
import { fillBlanks } from "@/lib/suggest/blanks";
import { capitalise, joinWords } from "@/lib/text/words";
import { Checks } from "./checks";
import { CopyButton } from "./copy-button";
import { WithBlanks } from "./with-blanks";

interface Props {
  area: AreaReview;
  review: Review;
  blanks: Record<string, string>;
}

export function ExperiencePart({ area, review: { facts }, blanks }: Props) {
  const jobs = facts.profile.jobs.slice(0, 4);
  return (
    <>
      <Checks checks={area.checks} />
      {(jobs.length ? jobs : [null]).map((job, index) => {
        const note = job ? noteFor(job, facts) : null;
        const examples = note?.examples ?? facts.role.lines;
        const text = examples.map((line, at) => fillBlanks(line, blanks, `job${index}-${at}`)).join("\n");
        return (
          <article key={index} className="job">
            <h3>
              {job ? job.title || "A job without a title" : "Your first entry"}
              {job?.company && <span> {job.company}</span>}
            </h3>
            <p className="job-first">{note?.first ?? "An internship, a project, a club or help in a family business belongs here."}</p>
            {note?.strong.map((line) => (
              <p key={line} className="quote">
                <q>{line}</q> Good. It says what you did, with a number.
              </p>
            ))}
            {examples.length > 0 && (
              <>
                <ul className="lines">
                  {examples.map((line, at) => (
                    <li key={line}>
                      <WithBlanks text={line} scope={`job${index}-${at}`} />
                    </li>
                  ))}
                </ul>
                <p className="job-hint">
                  Lines like these work for {note && !note.kind ? "almost any job" : `${note?.kind ?? facts.role.name} jobs`}. Keep the ones that are true for you.
                </p>
                <CopyButton text={text} label="Copy these lines" />
              </>
            )}
          </article>
        );
      })}
    </>
  );
}

const STATE_WORDS = { shown: "shown in your text", listed: "only in a list", missing: "not in your text" } as const;

export function SkillsPart({ area, review: { facts } }: Props) {
  const states = skillStates(facts);
  return (
    <>
      <p className="skill-key">
        <b data-state="shown">Heavy</b> skills are shown in About, in a job or by your degree. <b data-state="listed">Middle</b> ones are only a word in a list. <b data-state="missing">Thin</b> ones are asked for in adverts, but not in your text.
      </p>
      <ul className="skill-words">
        {states.map(({ name, state }) => (
          <li key={name} data-state={state}>
            {name}
            <span className="sr-only">, {STATE_WORDS[state]}</span>
          </li>
        ))}
      </ul>
      <Checks checks={area.checks} />
      {facts.profile.from === "pdf" && <p className="aside">LinkedIn’s PDF only has your top three skills. The full list is on your profile, so compare the thin words with that.</p>}
      <p className="aside">LinkedIn has room for {LIMITS.skills} skills. Add only what you can talk about for two minutes.</p>
    </>
  );
}

const BY_EYE = [
  "Your photo is recent, and your face fills more than half of it.",
  "The banner shows your work or your city, not the empty standard one.",
  "The address of your profile has your name in it, without numbers at the end.",
  "Featured has at least one thing that opens without a login.",
  "One person who worked with you has written a recommendation.",
];

export function FeaturedPart({ area, review: { facts } }: Props) {
  return (
    <>
      <Checks checks={area.checks} />
      <div className="builder">
        <h3>What to make next</h3>
        <p>Three small projects for your role. The ones that show skills missing from your text come first.</p>
        <ol className="ideas">
          {ideasFor(facts).map((idea) => (
            <li key={idea.title}>
              <h4>{idea.title}</h4>
              <p>{idea.build}</p>
              <p className="idea-shows">
                <b>{capitalise(idea.time)}.</b>
                {idea.proves.length > 0 && ` Shows ${joinWords(idea.proves)}.`}
              </p>
            </li>
          ))}
        </ol>
      </div>
      <div className="builder">
        <h3>What to pin in Featured</h3>
        <ul className="lines">
          {facts.role.featured.map((item) => (
            <li key={item}>{item}.</li>
          ))}
        </ul>
      </div>
      <fieldset className="by-eye">
        <legend>Look at these yourself. A text cannot show them, so they have no score.</legend>
        {BY_EYE.map((item) => (
          <label key={item}>
            <input type="checkbox" />
            <span>{item}</span>
          </label>
        ))}
      </fieldset>
    </>
  );
}
