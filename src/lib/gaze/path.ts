import { FIRST_LOOK } from "@/data/research";
import type { GazePage, Zone } from "./page";

/**
 * The path of the light: where it rests, when, and for how long. A model, not a measurement.
 * The same profile always gives the same path.
 */

export interface Rest {
  /** Index of the word. */
  word: number;
  /** Seconds after the start. */
  at: number;
  /** Seconds the light stays. */
  stay: number;
}

/** Our own estimate of how the first look is shared. Job title and headline come first because recruiters search by role. */
const SHARES: Record<Zone, number> = { name: 0.08, headline: 0.26, about: 0.1, job1: 0.22, job2: 0.14, job3: 0.03, school: 0.12, skills: 0.05 };
const RESTS = 27;
/** A jump between two words, in seconds. */
export const JUMP = 0.04;
/** The eye reads about eight letters to the right of the point where it rests, and four to the left. */
const RIGHT = 8;
const LEFT = 4;

/** How many times the light rests in each zone. A zone with few words passes its time on. */
function shareOut(page: GazePage): Map<Zone, number> {
  const room = new Map<Zone, number>();
  for (const { zone, from, to } of page.blocks) {
    const readable = page.words.slice(from, to).filter((word) => word.pull > 0.3).length;
    room.set(zone, (room.get(zone) ?? 0) + readable);
  }
  const zones = [...room.keys()].filter((zone) => room.get(zone));
  const most = (zone: Zone) => Math.max(1, Math.ceil((room.get(zone) ?? 0) * 0.7));
  const sum = zones.reduce((total, zone) => total + SHARES[zone], 0);
  const counts = new Map(zones.map((zone) => [zone, Math.min(most(zone), Math.max(1, Math.round((SHARES[zone] / sum) * RESTS)))]));
  let left = RESTS - [...counts.values()].reduce((total, count) => total + count, 0);
  while (left !== 0) {
    // Time that is left goes to the most important zone with room, and missing time comes from the largest.
    const open = left > 0 ? zones.filter((zone) => (counts.get(zone) ?? 0) < most(zone)) : zones.filter((zone) => (counts.get(zone) ?? 0) > 1);
    if (!open.length) break;
    const ratio = (zone: Zone) => (counts.get(zone) ?? 0) / SHARES[zone];
    const zone = open.reduce((best, item) => ((left > 0 ? ratio(item) < ratio(best) : ratio(item) > ratio(best)) ? item : best));
    counts.set(zone, (counts.get(zone) ?? 0) + Math.sign(left));
    left -= Math.sign(left);
  }
  return counts;
}

/** Picks the words with the strongest pull, not two next to each other, and later lines less often. */
function pickWords(page: GazePage, zone: Zone, count: number): number[] {
  const candidates = page.blocks
    .filter((block) => block.zone === zone)
    .flatMap((block, line) => {
      const kind = block.kind === "text" ? 0.3 : block.kind === "dates" || block.kind === "place" ? 0.28 : 0;
      return page.words.slice(block.from, block.to).map((word, index) => ({ word: block.from + index, pull: word.pull - kind - line * 0.05 - index * 0.012 }));
    })
    .filter(({ word }) => page.words[word].letters > 0);
  const picked: number[] = [];
  while (picked.length < count) {
    const rated = candidates
      .filter(({ word }) => !picked.includes(word))
      .map(({ word, pull }) => ({ word, pull: pull - (picked.some((other) => Math.abs(other - word) === 1 && page.words[other].block === page.words[word].block) ? 0.45 : 0) }));
    if (!rated.length) break;
    picked.push(rated.reduce((best, item) => (item.pull > best.pull ? item : best)).word);
  }
  return picked.sort((a, b) => a - b);
}

export function makePath(page: GazePage): Rest[] {
  const counts = shareOut(page);
  const words = [...counts].flatMap(([zone, count]) => pickWords(page, zone, count));
  if (!words.length) return [];
  const stays = words.map((index) => {
    const { letters, isNumber } = page.words[index];
    return 0.19 + Math.min(letters, 9) * 0.014 + (isNumber ? 0.03 : 0);
  });
  const jumps = JUMP * (words.length - 1);
  // A profile with very little text is read before the time is over, so the light stops early.
  const scale = Math.min(1.2, (FIRST_LOOK - jumps) / stays.reduce((sum, stay) => sum + stay, 0));
  let at = 0;
  return words.map((word, index) => {
    const rest = { word, at, stay: stays[index] * scale };
    at += rest.stay + JUMP;
    return rest;
  });
}

export const lengthOf = (path: readonly Rest[]): number => (path.length ? path[path.length - 1].at + path[path.length - 1].stay : 0);

/** What one rest gives to the words around it: 1 for the word itself, less for the ones beside it. */
export function spread(page: GazePage, word: number): { word: number; level: number }[] {
  const { block } = page.words[word];
  const { from, to } = page.blocks[block];
  const result = [{ word, level: 1 }];
  for (const [step, reach, strength] of [
    [1, RIGHT, 0.62],
    [-1, LEFT, 0.5],
  ]) {
    let distance = 1;
    for (let index = word + step; index >= from && index < to && distance < reach; index += step) {
      if (page.words[index].letters) result.push({ word: index, level: strength * (1 - (distance - 1) / reach) });
      distance += page.words[index].text.length + 1;
    }
  }
  return result;
}

/** How well each word was read up to a moment, from 0 to 1. */
export function levelsAt(page: GazePage, path: readonly Rest[], time = Infinity): number[] {
  const levels = new Array<number>(page.words.length).fill(0);
  for (const rest of path) {
    if (rest.at > time) break;
    const done = Math.min(1, (time - rest.at) / Math.max(0.01, rest.stay * 0.6));
    for (const { word, level } of spread(page, rest.word)) levels[word] = Math.max(levels[word], level * done);
  }
  return levels;
}

/** The rest that is going on at this moment, or the last one. */
export function restAt(path: readonly Rest[], time: number): number {
  let low = 0;
  let high = path.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (path[middle].at <= time) low = middle;
    else high = middle - 1;
  }
  return low;
}
