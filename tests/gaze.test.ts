import { describe, expect, it } from "vitest";
import { FIRST_LOOK } from "@/data/research";
import { SAMPLE } from "@/data/sample";
import { whatTheyKnow } from "@/lib/gaze/known";
import { buildPage } from "@/lib/gaze/page";
import { lengthOf, levelsAt, makePath, restAt, spread } from "@/lib/gaze/path";
import { readProfile } from "@/lib/profile/read";
import { EMPTY_DRAFT } from "@/lib/profile/types";

const page = buildPage(readProfile(SAMPLE));
const path = makePath(page);
const wordAt = (index: number) => page.words[path[index].word].text;

describe("the page", () => {
  it("has the parts in the order of the website and folds About", () => {
    expect(page.blocks.map((block) => block.kind).slice(0, 7)).toEqual(["name", "headline", "place", "about", "title", "company", "dates"]);
    expect(page.hidden.about).toBeGreaterThan(20);
    const about = page.blocks.find((block) => block.kind === "about");
    expect(about && page.words.slice(about.from, about.to).map((word) => word.text).join(" ").length).toBeLessThanOrEqual(300);
  });
  it("gives long words, numbers and the start of a line more pull", () => {
    const pullOf = (text: string) => Math.max(...page.words.filter((word) => word.text === text).map((word) => word.pull));
    expect(pullOf("Sabarmati")).toBeGreaterThan(pullOf("at") * 3);
    expect(pullOf("240")).toBeGreaterThan(pullOf("for") * 2);
    expect(page.words.filter((word) => word.text === "|").every((word) => word.pull === 0)).toBe(true);
  });
});

describe("the path", () => {
  it("takes 7.4 seconds and rests on 27 words", () => {
    expect(path).toHaveLength(27);
    expect(lengthOf(path)).toBeCloseTo(FIRST_LOOK, 5);
    expect(wordAt(0)).toBe("Rohan");
  });
  it("moves down the page and never rests twice on a word", () => {
    const words = path.map((rest) => rest.word);
    expect(words).toEqual([...new Set(words)].sort((a, b) => a - b));
    for (const { stay } of path) expect(stay).toBeGreaterThan(0.15);
    for (const { stay } of path) expect(stay).toBeLessThan(0.45);
  });
  it("is the same every time", () => {
    expect(makePath(buildPage(readProfile(SAMPLE)))).toEqual(path);
  });
  it("stops early when there is little to read", () => {
    const small = buildPage(readProfile({ ...EMPTY_DRAFT, name: "Asha Verma", headline: "Teacher" }));
    const short = makePath(small);
    expect(short.map((rest) => small.words[rest.word].text)).toEqual(["Asha", "Verma", "Teacher"]);
    expect(lengthOf(short)).toBeLessThan(1.5);
    expect(makePath(buildPage(readProfile(EMPTY_DRAFT)))).toEqual([]);
  });
  it("lights the words beside the one it rests on a little, and only in the same line", () => {
    const around = spread(page, path[0].word);
    expect(around[0]).toEqual({ word: path[0].word, level: 1 });
    expect(around.slice(1).every(({ word, level }) => level < 1 && level > 0 && page.words[word].block === page.words[path[0].word].block)).toBe(true);
  });
  it("only ever adds light", () => {
    const early = levelsAt(page, path, 2);
    const late = levelsAt(page, path, 5);
    expect(late.every((level, index) => level >= early[index])).toBe(true);
    expect(Math.max(...levelsAt(page, path, -1))).toBe(0);
  });
  it("finds the rest for any moment", () => {
    expect(restAt(path, 0)).toBe(0);
    expect(restAt(path, 99)).toBe(path.length - 1);
    expect(restAt(path, path[5].at + 0.01)).toBe(5);
  });
});

describe("what they know", () => {
  it("knows the name first and gives a time only for what was read", () => {
    const known = whatTheyKnow(page, path);
    expect(known.map(({ id }) => id)).toEqual(["name", "job", "place", "skill", "result"]);
    expect(known[0].at).toBe(0);
    const small = buildPage(readProfile({ ...EMPTY_DRAFT, headline: "Looking for work" }));
    expect(whatTheyKnow(small, makePath(small)).filter(({ at }) => at !== undefined)).toEqual([]);
  });
});
