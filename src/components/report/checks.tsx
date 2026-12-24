import type { CSSProperties } from "react";
import { effectOf, type Check } from "@/lib/review";

/** A word as heavy and as wide as its score. This is the only chart on the site. */
export const weightOf = (score: number): CSSProperties => ({ fontWeight: Math.round(130 + 6.7 * score), fontStretch: `${(77 + 0.45 * score).toFixed(1)}%` });

/** What to change, the most useful first, and below it what is fine already. */
export function Checks({ checks }: { checks: readonly Check[] }) {
  const open = checks.filter((check) => check.got < 0.9).sort((a, b) => effectOf(b) - effectOf(a));
  const fine = checks.filter((check) => check.got >= 0.9);
  return (
    <div className="checks">
      {open.length > 0 && (
        <ul>
          {open.map((check) => (
            // The size of the dot shows how much the change would help.
            <li key={check.id} style={{ "--dot": `${(0.5 + Math.min(1, effectOf(check) / 60) * 0.85).toFixed(2)}em` } as CSSProperties}>
              <p>
                <b>{check.title}</b> {check.why}
              </p>
              {check.quotes?.map((quote) => (
                <p key={quote.text} className="quote">
                  <q>{quote.text}</q> {quote.why}
                </p>
              ))}
            </li>
          ))}
        </ul>
      )}
      {fine.length > 0 && (
        <p className="fine">
          <b>{open.length ? "Fine already:" : "Nothing to change here."}</b> {fine.map((check) => check.title).join(" ")}
        </p>
      )}
    </div>
  );
}
