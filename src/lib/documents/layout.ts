import { joinBrokenAddresses } from "./addresses";

/** Turns loose pieces of PDF text into lines in the order a person would read them. */

export interface Fragment {
  text: string;
  /** Distance from the left edge of the page, in points. */
  x: number;
  /** Distance from the top edge of the page, in points. */
  y: number;
  width: number;
  size: number;
}

export interface TextLine {
  text: string;
  page: number;
  x: number;
  y: number;
  right: number;
  size: number;
  /** 0 for the main or left column, 1 for the right column. */
  column: number;
}

interface Segment {
  text: string;
  x: number;
  /** Its own height: the columns of a page do not share their lines. */
  y: number;
  right: number;
  size: number;
}

interface Row {
  segments: Segment[];
}

function toRows(fragments: Fragment[]): Row[] {
  const sorted = [...fragments].sort((a, b) => a.y - b.y || a.x - b.x);
  const groups: { y: number; items: Fragment[] }[] = [];
  for (const fragment of sorted) {
    const group = groups.at(-1);
    if (group && Math.abs(fragment.y - group.y) <= Math.max(2, fragment.size * 0.45)) group.items.push(fragment);
    else groups.push({ y: fragment.y, items: [fragment] });
  }

  return groups.map(({ items }) => {
    const segments: Segment[] = [];
    for (const item of items.sort((a, b) => a.x - b.x)) {
      const last = segments.at(-1);
      const gap = last ? item.x - last.right : Infinity;
      const right = item.x + item.width;
      if (!last || gap > Math.max(18, item.size * 2.2)) {
        segments.push({ text: item.text, x: item.x, y: item.y, right, size: item.size });
        continue;
      }
      const needsSpace = gap > item.size * 0.16 && !/\s$/.test(last.text) && !/^\s/.test(item.text);
      last.text += (needsSpace ? " " : "") + item.text;
      last.right = Math.max(last.right, right);
      last.size = Math.max(last.size, item.size);
    }
    return { segments: segments.map((segment) => ({ ...segment, text: segment.text.replace(/\s+/g, " ").trim() })).filter((segment) => segment.text) };
  });
}

/** Finds where a second column starts, or null for a page with one column. */
function findColumn(rows: Row[], pageWidth: number): number | null {
  const segments = rows.flatMap((row) => row.segments);
  const starts = segments.filter((segment) => segment.x > pageWidth * 0.18 && segment.x < pageWidth * 0.8);
  let best: Segment[] = [];
  for (const candidate of starts) {
    const aligned = starts.filter((segment) => Math.abs(segment.x - candidate.x) <= 4);
    if (aligned.length > best.length) best = aligned;
  }
  // Very little text in the second column is still a column when nothing crosses it: a profile can be short.
  if (best.length < 4) return null;

  const x = Math.min(...best.map((segment) => segment.x));
  let left = 0;
  let right = 0;
  let crossing = 0;
  for (const segment of segments) {
    if (segment.x >= x - 4) right += segment.text.length;
    else if (segment.right <= x + 2) left += segment.text.length;
    else crossing += segment.text.length;
  }
  const total = left + right + crossing;
  return left < total * 0.02 || right < total * 0.12 || crossing > total * 0.3 ? null : x;
}

export function layoutPage(fragments: Fragment[], page: number, pageWidth: number): { lines: TextLine[]; columns: 1 | 2 } {
  const rows = toRows(fragments.filter((fragment) => fragment.text.trim())).filter((row) => row.segments.length);
  const columnX = findColumn(rows, pageWidth);
  const line = (segments: Segment[], column: number): TextLine => ({
    text: segments.map((segment) => segment.text).join("  "),
    page,
    x: segments[0].x,
    y: segments[0].y,
    right: Math.max(...segments.map((segment) => segment.right)),
    size: Math.max(...segments.map((segment) => segment.size)),
    column,
  });
  if (columnX === null) return { lines: joinBrokenAddresses(rows.map((row) => line(row.segments, 0))), columns: 1 };

  const lines: TextLine[] = [];
  let leftBand: TextLine[] = [];
  let rightBand: TextLine[] = [];
  const flush = () => {
    lines.push(...leftBand, ...rightBand);
    leftBand = [];
    rightBand = [];
  };
  for (const row of rows) {
    if (row.segments.some((segment) => segment.x < columnX - 4 && segment.right > columnX + 6)) {
      flush();
      lines.push(line(row.segments, 0));
      continue;
    }
    const left = row.segments.filter((segment) => segment.x < columnX - 4);
    const right = row.segments.filter((segment) => segment.x >= columnX - 4);
    if (left.length) leftBand.push(line(left, 0));
    if (right.length) rightBand.push(line(right, 1));
  }
  flush();
  return { lines: joinBrokenAddresses(lines), columns: 2 };
}

/** Would the first word of the next line have fitted behind this one? Then the line ended there on purpose. */
export function endsEarly(line: TextLine, next: TextLine, edge: number, room = 1.15): boolean {
  const letter = (line.right - line.x) / Math.max(1, line.text.length);
  return edge - line.right > (next.text.split(/\s/)[0].length + 1) * letter * room;
}
