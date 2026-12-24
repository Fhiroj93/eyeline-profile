import data from "@/data/letters.json";

/**
 * The four letters of "seen" and "unseen" as outlines that can take any weight and width.
 *
 * They come from the variable font Anek Latin: nine drawings of each letter (three weights, three widths) with the
 * same points in the same order, so every shape in between is a weighted average. In a low window the letters get a
 * little wider than the font itself goes, along the same lines.
 */

export type LetterName = "s" | "e" | "n" | "u";

interface Letter {
  /** The drawing commands. M and L take one point, Q takes two. */
  path: string;
  /** For each of the nine drawings: x, y, x, y in thousandths of the type size, y upwards. */
  points: number[][];
  /** For each drawing: the space the letter takes. */
  width: number[];
}

const LETTERS = data as Record<LetterName, Letter>;
const WEIGHTS = [100, 500, 800];
const WIDTHS = [75, 100, 125];

/** Height of the letters, as a part of the type size. */
export const X_HEIGHT = 0.49;
const NARROW = WIDTHS[0];

function between(value: number, stops: number[]): [index: number, part: number] {
  const index = value < stops[1] ? 0 : 1;
  return [index, (value - stops[index]) / (stops[index + 1] - stops[index])];
}

/** The four drawings around a weight and a width, and how much of each we need. */
function mix(weight: number, width: number): [drawing: number, part: number][] {
  const [w, a] = between(Math.min(WEIGHTS[2], Math.max(WEIGHTS[0], weight)), WEIGHTS);
  const [d, b] = between(width, WIDTHS);
  return [
    [w * 3 + d, (1 - a) * (1 - b)],
    [w * 3 + d + 1, (1 - a) * b],
    [(w + 1) * 3 + d, a * (1 - b)],
    [(w + 1) * 3 + d + 1, a * b],
  ];
}

/** The space a letter takes, as a part of the type size. */
export function advance(name: LetterName, weight: number, width: number): number {
  const { width: widths } = LETTERS[name];
  return mix(weight, width).reduce((sum, [drawing, part]) => sum + widths[drawing] * part, 0) / 1000;
}

/** The empty space in front of a letter and behind it, as parts of the type size. */
function margins(name: LetterName, weight: number, width: number): { left: number; right: number } {
  const { points } = LETTERS[name];
  const parts = mix(weight, width);
  let low = Infinity;
  let high = -Infinity;
  for (let at = 0; at < points[0].length; at += 2) {
    const x = parts.reduce((sum, [drawing, part]) => sum + points[drawing][at] * part, 0);
    low = Math.min(low, x);
    high = Math.max(high, x);
  }
  return { left: low / 1000, right: advance(name, weight, width) - high / 1000 };
}

/** The outline as SVG path data. x is the left edge of the letter and y the line it stands on. */
export function outline(name: LetterName, weight: number, width: number, size: number, x: number, y: number): string {
  const { path, points } = LETTERS[name];
  const parts = mix(weight, width);
  const scale = size / 1000;
  let at = 0;
  const next = () => {
    let px = 0;
    let py = 0;
    for (const [drawing, part] of parts) {
      px += points[drawing][at] * part;
      py += points[drawing][at + 1] * part;
    }
    at += 2;
    return `${(x + px * scale).toFixed(1)} ${(y - py * scale).toFixed(1)}`;
  };
  let result = "";
  for (const command of path) result += command === "Z" ? "Z" : command === "Q" ? `Q${next()} ${next()}` : command + next();
  return result;
}

export interface Row {
  letters: LetterName[];
  weight: number;
  /** How wide the letters may get before they need space between them. Hairlines break earlier than heavy letters. */
  widest: number;
  /** True when the light lives behind the last letter. */
  hasLight: boolean;
}

export const WIDE_ROWS: Row[] = [
  { letters: ["s", "e", "e", "n"], weight: 800, widest: 160, hasLight: true },
  { letters: ["u", "n", "s", "e", "e", "n"], weight: 100, widest: 135, hasLight: false },
];
/** On a phone the second word needs two lines, and the light takes the free place. */
export const TALL_ROWS: Row[] = [
  { letters: ["s", "e", "e", "n"], weight: 800, widest: 160, hasLight: false },
  { letters: ["u", "n"], weight: 100, widest: 135, hasLight: true },
  { letters: ["s", "e", "e", "n"], weight: 100, widest: 135, hasLight: false },
];

/** Free space between two rows, and in front of the light, as parts of the type size. */
const ROW_GAP = 0.13;
const LIGHT_GAP = 0.1;

const spanOf = (row: Row, weights: readonly number[], width: number) => row.letters.reduce((sum, name, index) => sum + advance(name, weights[index], width), 0);
const lightRoom = (row: Row) => (row.hasLight ? X_HEIGHT + LIGHT_GAP : 0);

/** The width of the letters with which a row fills a span, and the space that is still left when they cannot. */
export function fitRow(row: Row, weights: readonly number[], span: number): { width: number; rest: number } {
  let low = NARROW;
  let high = row.widest;
  if (spanOf(row, weights, high) < span) return { width: high, rest: span - spanOf(row, weights, high) };
  for (let step = 0; step < 12; step++) {
    const middle = (low + high) / 2;
    if (spanOf(row, weights, middle) < span) low = middle;
    else high = middle;
  }
  return { width: low, rest: 0 };
}

export interface Frame {
  size: number;
  /** The line each row stands on. */
  lines: number[];
  /** Where the light lives. */
  home: { x: number; y: number; r: number };
}

/** Finds the largest type size with which all rows fit into a box, and the place of every row. */
export function frameOf(rows: readonly Row[], width: number, height: number): Frame {
  const tall = rows.length * X_HEIGHT + (rows.length - 1) * ROW_GAP + 0.03;
  const narrowest = Math.max(...rows.map((row) => spanOf(row, row.letters.map(() => 800), NARROW) + lightRoom(row) - 0.07));
  const size = Math.min(height / tall, width / narrowest);
  const free = Math.min(0.12, (height / size - tall) / Math.max(1, rows.length - 1));
  const lines = rows.map((_, index) => (0.015 + X_HEIGHT + index * (X_HEIGHT + ROW_GAP + free)) * size);
  const lit = rows.findIndex((row) => row.hasLight);
  const r = (X_HEIGHT * size) / 2;
  return { size, lines, home: { x: width - r, y: lines[lit] - r, r } };
}

/** All letters of a row at their places. Each entry has the middle of the letter for the light to look at. */
export function setRow(row: Row, weights: readonly number[], frame: Frame, line: number, total: number): { d: string; x: number; half: number }[] {
  // The black of the first and last letter touches the edges of the page, not the empty space around them.
  // That space depends on the width we are looking for, so the second try is better than the first.
  const last = row.letters.length - 1;
  let left = 0;
  let right = 0;
  let width = row.widest;
  let rest = 0;
  for (let turn = 0; turn < 3; turn++) {
    ({ width, rest } = fitRow(row, weights, total / frame.size - lightRoom(row) + left + (row.hasLight ? 0 : right)));
    left = margins(row.letters[0], weights[0], width).left;
    right = margins(row.letters[last], weights[last], width).right;
  }
  const space = rest / Math.max(1, last);
  let x = -left;
  return row.letters.map((name, index) => {
    const wide = advance(name, weights[index], width);
    const result = { d: outline(name, weights[index], width, frame.size, x * frame.size, line), x: (x + wide / 2) * frame.size, half: (wide / 2) * frame.size };
    x += wide + space;
    return result;
  });
}
