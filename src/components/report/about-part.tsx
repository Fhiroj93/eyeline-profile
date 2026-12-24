"use client";

import { useMemo } from "react";
import { LIMITS } from "@/data/limits";
import { preview } from "@/lib/gaze/page";
import type { AreaReview, Review } from "@/lib/review";
import { suggestAbout } from "@/lib/suggest/about";
import { countBlanks, fillBlanks } from "@/lib/suggest/blanks";
import { countWords, numberWord } from "@/lib/text/words";
import { Checks } from "./checks";
import { CopyButton } from "./copy-button";
import { WithBlanks } from "./with-blanks";

interface Props {
  area: AreaReview;
  review: Review;
  blanks: Record<string, string>;
  onUse: (about: string) => void;
}

export function AboutPart({ area, review: { facts }, blanks, onUse }: Props) {
  const { about } = facts.profile;
  const { shown, rest } = preview(about, LIMITS.aboutPreview);
  const paragraphs = useMemo(() => suggestAbout(facts), [facts]);
  const text = fillBlanks(paragraphs.map((paragraph) => paragraph.text).join("\n\n"), blanks);
  const open = countBlanks(text);
  return (
    <>
      {about && (
        <figure className="now now-long">
          <blockquote>
            <span className="read">{shown}</span>
            <span className="unread">{rest.slice(0, 420)}{rest.length > 420 && " …"}</span>
          </blockquote>
          <figcaption>
            Heavy: what people see before “see more”, about {LIMITS.aboutPreview} characters.{rest && ` ${countWords(rest)} words wait behind it.`}
          </figcaption>
        </figure>
      )}
      <Checks checks={area.checks} />
      <div className="builder">
        <h3>A draft to start from</h3>
        <p>Four short paragraphs from your own facts. {open ? `Fill ${open === 1 ? "one gap" : `${numberWord(open)} gaps`}, then read it aloud once.` : "Read it aloud once, then use it."}</p>
        <div className="letter">
          {paragraphs.map((paragraph) => (
            <div key={paragraph.id}>
              <p>
                <WithBlanks text={paragraph.text} />
              </p>
              <span>{paragraph.from}</span>
            </div>
          ))}
        </div>
        <div className="keys">
          <CopyButton isMain text={text} label="Copy About" />
          <button type="button" className="word" onClick={() => onUse(text)}>
            Use it and look again
          </button>
        </div>
      </div>
    </>
  );
}
