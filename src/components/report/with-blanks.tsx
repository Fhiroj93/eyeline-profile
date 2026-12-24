"use client";

import { useSyncExternalStore } from "react";
import { current, EMPTY, fill, subscribe } from "@/lib/session/store";
import { splitBlanks } from "@/lib/suggest/blanks";

const useBlanks = () => useSyncExternalStore(subscribe, () => current().blanks, () => EMPTY.blanks);

/** A sentence with holes. The visitor writes the missing facts right into it. */
export function WithBlanks({ text, scope }: { text: string; scope?: string }) {
  const blanks = useBlanks();
  return splitBlanks(text, scope).map((part, index) =>
    typeof part === "string" ? (
      part
    ) : (
      <input
        key={index}
        className="blank"
        value={blanks[part.key] ?? ""}
        placeholder={part.name}
        aria-label={`Fill in: ${part.name}`}
        size={Math.max(3, Math.round((blanks[part.key] || part.name).length * 0.92))}
        onChange={(event) => fill(part.key, event.target.value)}
        autoComplete="off"
      />
    ),
  );
}
