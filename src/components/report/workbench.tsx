"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { LensLink } from "@/components/site/lens";
import { Studio } from "@/components/studio/studio";
import { useToday } from "@/lib/browser/use-browser";
import { toMarkdown } from "@/lib/export/markdown";
import { readProfile } from "@/lib/profile/read";
import type { Draft } from "@/lib/profile/types";
import { lookAt, reviewProfile, type AreaId } from "@/lib/review";
import { firstChoice } from "@/lib/review/role";
import { saveFile } from "@/lib/save-file";
import { close, edit, type Session } from "@/lib/session/store";
import { fillBlanks } from "@/lib/suggest/blanks";
import { plural } from "@/lib/text/words";
import { AboutPart } from "./about-part";
import { AiPart } from "./ai-part";
import { Checks, weightOf } from "./checks";
import { CopyButton } from "./copy-button";
import { HeadlinePart } from "./headline-part";
import { Overview } from "./overview";
import { ExperiencePart, FeaturedPart, SkillsPart } from "./work-parts";
import "./report.css";

export interface WorkbenchProps {
  header: ReactNode;
  session: Session;
  onEdit: () => void;
}

const INTROS: Record<AreaId, string> = {
  headline: "The line below your name. It follows you into search results, invitations and comments.",
  about: "The only place on the profile where you can speak in your own words.",
  experience: "Two lines for each job are enough: what you did, and what changed.",
  skills: "Recruiters filter by them, and readers check whether they are true.",
  featured: "One thing that people can open says more than a list of ten skills.",
  reading: "How easy your text makes it for a stranger in a hurry.",
};

/** The visitor's profile: first the light on their words, then what to change. */
export function Workbench({ header, session, onEdit }: WorkbenchProps) {
  const { goal, blanks, isSample } = session;
  const draft = session.draft as Draft;
  const today = useToday();
  const profile = useMemo(() => readProfile(draft), [draft]);
  const look = useMemo(() => lookAt(profile), [profile]);
  const choice = useMemo(() => session.choice ?? firstChoice(profile), [session.choice, profile]);
  const review = useMemo(() => reviewProfile(profile, choice, goal, today ?? new Date(), look), [profile, choice, goal, today, look]);
  const { areas, facts } = review;
  const firstName = profile.name.split(" ")[0];

  useEffect(() => document.getElementById("studio-now")?.focus({ preventScroll: true }), []);

  const use = (part: "headline" | "about", text: string) => {
    edit({ ...draft, [part]: text });
    scrollTo({ top: 0, behavior: "smooth" });
  };
  const markdown = () => fillBlanks(toMarkdown(review), blanks);
  const leave = () => {
    close();
    scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <>
      <Studio
        header={header}
        start="now"
        page={look.page}
        path={look.path}
        known={look.known}
        title={isSample ? `The first 7.4 seconds with ${firstName}’s profile. ${firstName} is made up.` : "The first 7.4 seconds with your profile."}
        aside={
          <button type="button" className="word" onClick={leave}>
            {isSample ? "Use my own" : "Another profile"}
          </button>
        }
      >
        {look.page.hidden.about > 0 && <p>{plural(look.page.hidden.about, "more word")} of your About {look.page.hidden.about === 1 ? "waits" : "wait"} behind “see more”.</p>}
        <LensLink href="#report">What to change</LensLink>
      </Studio>
      <div className="report tone-pale">
        {facts.language !== "English" && (
          <p className="language" role="note">
            Your text looks like {facts.language}. The light, the lengths and the skills still work. The word checks and the suggested texts only know English.
          </p>
        )}
        <Overview review={review} choice={choice} goal={goal} />
        {areas.map((area) => (
          <section key={area.id} className="part" id={`part-${area.id}`} aria-labelledby={`title-${area.id}`}>
            <div className="part-side">
              <h2 id={`title-${area.id}`} style={weightOf(area.score)}>
                {area.name}
              </h2>
              <p>
                <b>{area.score} of 100.</b> {INTROS[area.id]}
              </p>
            </div>
            <div className="part-main">
              {area.id === "headline" && <HeadlinePart area={area} review={review} blanks={blanks} onUse={(text) => use("headline", text)} />}
              {area.id === "about" && <AboutPart area={area} review={review} blanks={blanks} onUse={(text) => use("about", text)} />}
              {area.id === "experience" && <ExperiencePart area={area} review={review} blanks={blanks} />}
              {area.id === "skills" && <SkillsPart area={area} review={review} blanks={blanks} />}
              {area.id === "featured" && <FeaturedPart area={area} review={review} blanks={blanks} />}
              {area.id === "reading" && <Checks checks={area.checks} />}
            </div>
          </section>
        ))}
        <AiPart facts={facts} onUse={use} />
        <section className="part take" aria-labelledby="take-title">
          <div className="part-side">
            <h2 id="take-title">Take it with you</h2>
            <p>This tab forgets your text when you close it.</p>
          </div>
          <div className="part-main">
            <CopyButton isMain text={markdown} label="Copy everything" />
            <div className="keys">
              <button type="button" className="word" onClick={() => saveFile(markdown(), "my-profile-review.md", "text/markdown")}>
                Save as a text file
              </button>
              <button type="button" className="word" onClick={onEdit}>
                Edit the text
              </button>
              <button type="button" className="word" onClick={leave}>
                Start with another profile
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
