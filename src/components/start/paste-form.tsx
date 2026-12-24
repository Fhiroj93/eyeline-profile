"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent, type ReactNode } from "react";
import { LensButton } from "@/components/site/lens";
import { LIMITS } from "@/data/limits";
import { readPlainText } from "@/lib/documents/read-document";
import { EMPTY_DRAFT, type Draft } from "@/lib/profile/types";
import "./paste-form.css";

interface Props {
  header: ReactNode;
  /** A text that is already open, to change it. */
  start: Draft | null;
  note: string;
  onDone: (draft: Draft) => void;
  onBack: () => void;
}

type Field = Exclude<keyof Draft, "from">;

const MAIN: { field: Field; label: string; hint: string; rows: number; limit?: number }[] = [
  { field: "headline", label: "Headline", hint: "The line below your name.", rows: 2, limit: LIMITS.headline },
  { field: "about", label: "About", hint: "Press “see more” first, then copy all of it.", rows: 4, limit: LIMITS.about },
  { field: "experience", label: "Experience", hint: "Title, company, dates, and what you did.", rows: 5 },
  { field: "skills", label: "Skills", hint: "One in each line, or with commas.", rows: 2 },
];
const MORE: { field: Field; label: string; hint: string; rows: number }[] = [
  { field: "name", label: "Name", hint: "Only for the picture. You can leave it out.", rows: 1 },
  { field: "place", label: "Place", hint: "City, region, country.", rows: 1 },
  { field: "education", label: "Education", hint: "School, degree, years.", rows: 3 },
  { field: "projects", label: "Projects", hint: "Name, what it is, and a link.", rows: 3 },
  { field: "contact", label: "E-mail address and links", hint: "For the last sentence of your About.", rows: 1 },
];
const TEXTS = [...MAIN, ...MORE].map(({ field }) => field);
const filled = (draft: Draft) => TEXTS.filter((field) => draft[field].trim());

export function PasteForm({ header, start, note, onDone, onBack }: Props) {
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const [draft, setDraft] = useState<Draft>(start ?? EMPTY_DRAFT);
  const [message, setMessage] = useState(note);
  const [before, setBefore] = useState<Draft | null>(null);

  useEffect(() => title.current?.focus(), []);

  /** Someone may paste the whole profile page into one field. Then every part goes into its own. */
  async function sort(event: ClipboardEvent<HTMLTextAreaElement>) {
    const text = event.clipboardData.getData("text/plain");
    if (text.split("\n").length < 6) return;
    const { toDraft } = await import("@/lib/profile/read");
    const sorted = toDraft(readPlainText(text));
    const parts = filled(sorted);
    if (parts.length < 3) return;
    setDraft((now) => {
      setBefore(now);
      return sorted;
    });
    setMessage(`That was more than one part, so it is sorted into ${parts.length} fields. Please have a look.`);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (![draft.headline, draft.about, draft.experience, draft.skills].some((text) => text.trim())) return setMessage("Please paste at least a headline or your About.");
    onDone(draft);
  }

  const fieldOf = ({ field, label, hint, rows, limit }: (typeof MAIN)[number]) => {
    const size = draft[field].trim().length;
    return (
      <div key={field} className="field">
        <label htmlFor={`${id}-${field}`}>{label}</label>
        <span id={`${id}-${field}-hint`}>{hint}</span>
        {limit && size > 0 && (
          <span className="field-count" data-over={size > limit || undefined}>
            {size.toLocaleString("en")} of about {limit.toLocaleString("en")}
          </span>
        )}
        <textarea
          id={`${id}-${field}`}
          rows={rows}
          value={draft[field]}
          onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
          onPaste={sort}
          aria-describedby={`${id}-${field}-hint`}
          spellCheck={false}
        />
      </div>
    );
  };

  return (
    <section className="paste tone-blush">
      {header}
      <form className="paste-form" onSubmit={submit} noValidate>
        <div className="paste-side">
          <h1 ref={title} tabIndex={-1}>
            Paste what you have.
          </h1>
          <p>One part is enough to start. You can also copy your whole profile page and paste it into any field. It sorts itself.</p>
          <p className="paste-message" role="status">
            {message}
            {before && (
              <button
                type="button"
                className="word"
                onClick={() => {
                  setDraft(before);
                  setBefore(null);
                  setMessage("");
                }}
              >
                Undo
              </button>
            )}
          </p>
          <div className="paste-keys">
            <LensButton type="submit">Look at it</LensButton>
            <button type="button" className="word" onClick={onBack}>
              Back
            </button>
          </div>
        </div>
        <div className="paste-fields">
          {MAIN.map(fieldOf)}
          <details open={start !== null}>
            <summary className="word">Name, education, projects, contact</summary>
            {MORE.map(fieldOf)}
          </details>
        </div>
      </form>
    </section>
  );
}
