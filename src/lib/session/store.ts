import { EMPTY_DRAFT, type Draft } from "../profile/types";
import type { Goal } from "../review/types";
import type { RoleChoice } from "../review/role";

/** Everything the visitor has put in. It lives in this tab and is never sent anywhere. */
export interface Session {
  draft: Draft | null;
  /** Null as long as the site may guess it from the text. */
  choice: RoleChoice | null;
  goal: Goal;
  /** What they typed into the [blanks] of the suggested texts. */
  blanks: Record<string, string>;
  /** True while the text is our made-up sample. */
  isSample: boolean;
}

const KEY = "eyeline";
const GOALS: readonly Goal[] = ["job", "internship", "clients", "none"];
export const EMPTY: Session = { draft: null, choice: null, goal: "job", blanks: {}, isSample: false };

let session: Session = EMPTY;
let restored = false;
let saving: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const isText = (value: unknown): value is string => typeof value === "string";

/** What was saved could be from an older version of this site, so every field is checked. */
export function readSaved(json: string | null): Session | null {
  if (!json) return null;
  try {
    const { draft, choice, goal, blanks, isSample } = JSON.parse(json) as Partial<Session>;
    if (!draft || typeof draft !== "object") return null;
    const texts = Object.fromEntries(Object.keys(EMPTY_DRAFT).map((key) => [key, isText(draft[key as keyof Draft]) ? draft[key as keyof Draft] : ""])) as unknown as Draft;
    return {
      draft: { ...texts, from: draft.from === "pdf" ? "pdf" : "text" },
      choice: choice && isText(choice.id) ? { id: choice.id, title: isText(choice.title) ? choice.title : undefined, skills: isText(choice.skills) ? choice.skills : undefined } : null,
      goal: GOALS.find((item) => item === goal) ?? "job",
      blanks: Object.fromEntries(Object.entries(blanks ?? {}).filter((entry): entry is [string, string] => isText(entry[1]))),
      isSample: isSample === true,
    };
  } catch {
    return null;
  }
}

export function current(): Session {
  if (!restored) {
    restored = true;
    try {
      session = readSaved(sessionStorage.getItem(KEY)) ?? session;
    } catch {
      // Storage can be blocked. Then a reload starts empty, and nothing else changes.
    }
  }
  return session;
}

export function change(next: Partial<Session>): void {
  session = { ...current(), ...next };
  clearTimeout(saving);
  saving = setTimeout(() => {
    try {
      if (session.draft) sessionStorage.setItem(KEY, JSON.stringify(session));
      else sessionStorage.removeItem(KEY);
    } catch {
      // Storage is full or blocked. The page keeps working from memory.
    }
  }, 200);
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Opens another text. The role is guessed again, and old answers do not leak into it. */
export const open = (draft: Draft, isSample = false) => change({ draft, isSample, choice: null, blanks: {} });
/** Changes the text that is open and keeps everything the visitor chose. */
export const edit = (draft: Draft) => change({ draft, isSample: false });
export const fill = (blank: string, value: string) => change({ blanks: { ...current().blanks, [blank]: value } });
export const close = () => change(EMPTY);
