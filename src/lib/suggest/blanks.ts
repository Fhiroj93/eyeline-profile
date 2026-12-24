/** Suggested texts have [blanks] for facts that only the visitor knows. They fill them right in the sentence. */

export type Part = string | { name: string; key: string };

/** "Open to work from [month]" becomes text and blanks. Blanks with the same name share their answer, unless a scope keeps them apart. */
export function splitBlanks(text: string, scope = ""): Part[] {
  let count = 0;
  return text
    .split(/(\[[^\]]+\])/)
    .filter(Boolean)
    .map((part) => (/^\[[^\]]+\]$/.test(part) ? { name: part.slice(1, -1), key: scope ? `${scope}-${count++}` : part.slice(1, -1) } : part));
}

export const fillBlanks = (text: string, answers: Record<string, string>, scope = ""): string =>
  splitBlanks(text, scope)
    .map((part) => (typeof part === "string" ? part : answers[part.key]?.trim() || `[${part.name}]`))
    .join("");

export const countBlanks = (text: string): number => text.match(/\[[^\]]+\]/g)?.length ?? 0;
