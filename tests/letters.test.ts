import { describe, expect, it } from "vitest";
import { advance, frameOf, setRow, TALL_ROWS, WIDE_ROWS, X_HEIGHT } from "@/lib/motion/letters";

/** All numbers of a path, as x and y. */
const pointsOf = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const edges = (letters: { d: string }[]) => {
  const all = letters.flatMap(({ d }) => pointsOf(d));
  const xs = all.filter((_, index) => index % 2 === 0);
  const ys = all.filter((_, index) => index % 2 === 1);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

describe("the letters of the first screen", () => {
  it("get wider with weight and with width", () => {
    for (const name of ["s", "e", "n", "u"] as const) {
      expect(advance(name, 800, 100)).toBeGreaterThan(advance(name, 100, 100));
      expect(advance(name, 400, 125)).toBeGreaterThan(advance(name, 400, 75));
    }
  });

  it.each([
    ["laptop", WIDE_ROWS, 1360, 566],
    ["small laptop", WIDE_ROWS, 1286, 440],
    ["laptop with a low window", WIDE_ROWS, 1286, 360],
    ["large screen", WIDE_ROWS, 1840, 750],
    ["tablet", WIDE_ROWS, 768, 500],
    ["phone", TALL_ROWS, 358, 390],
    ["small phone", TALL_ROWS, 308, 300],
  ])("fill the page on a %s, also while one letter is heavy", (_, rows, width, height) => {
    const frame = frameOf(rows, width, height);
    const last = frame.lines.at(-1) ?? 0;
    expect(last).toBeLessThanOrEqual(height);
    rows.forEach((row, index) => {
      for (const heavy of [-1, 0, 2]) {
        const weights = row.letters.map((_, place) => (place === heavy ? 800 : row.weight));
        const { left, right, top, bottom } = edges(setRow(row, weights, frame, frame.lines[index], width));
        const end = row.hasLight ? frame.home.x - frame.home.r : width;
        expect(Math.abs(left)).toBeLessThan(1);
        expect(right).toBeLessThanOrEqual(end + 1);
        expect(right).toBeGreaterThan(end - (row.hasLight ? frame.size * 0.2 : 1));
        expect(bottom - top).toBeLessThan(frame.size * (X_HEIGHT + 0.05));
      }
    });
  });

  it("get wider in a low window instead of falling apart", () => {
    const frame = frameOf(WIDE_ROWS, 1286, 360);
    WIDE_ROWS.forEach((row, index) => {
      const letters = setRow(row, row.letters.map(() => row.weight), frame, frame.lines[index], 1286);
      letters.slice(1).forEach((letter, place) => {
        const space = edges([letter]).left - edges([letters[place]]).right;
        expect(space).toBeGreaterThan(0);
        expect(space).toBeLessThan(frame.size * 0.3);
      });
    });
  });
});
