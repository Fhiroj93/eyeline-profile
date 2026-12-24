import type { Known } from "../gaze/known";
import type { GazePage } from "../gaze/page";
import { lengthOf, levelsAt, restAt, spread, type Rest } from "../gaze/path";

/**
 * Plays the first look: a light moves over the visitor's words, and what it touches gets heavy.
 *
 * The light is a round window onto a second copy of the words in the other colours. The window moves one way and the
 * copy inside it the opposite way, so both texts stay exactly on top of each other. Only transforms change in each
 * frame. The weight of a word changes with a CSS transition when the light arrives.
 */
export interface StudioParts {
  stage: HTMLElement;
  sheet: HTMLElement;
  light: HTMLElement;
  copy: HTMLElement;
  clock: HTMLElement;
  range: HTMLInputElement;
  dots: HTMLElement[];
  /** One element for each thing they can know. */
  known: HTMLElement[];
}

interface Spot {
  x: number;
  y: number;
  size: number;
}

/** Half of the light's own size in CSS. It is scaled from there. */
const RADIUS = 100;
/** Attention from 0 to 1 as one of a few steps, so that the browser does not have to draw hundreds of weights. */
export const stepOf = (level: number): number => (level < 0.12 ? 0 : level < 0.32 ? 1 : level < 0.5 ? 2 : level < 0.7 ? 3 : level < 0.95 ? 4 : 5);

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export class Studio {
  private words: HTMLElement[][];
  private spots: Spot[] = [];
  private stageSize = { width: 0, height: 0 };
  private levels: number[];
  private light = { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 };
  private camera = { y: 0, v: 0 };
  private time = 0;
  private speed = 0;
  private rest = -1;
  private raf = 0;
  private last = 0;
  private shown = "";
  private readonly end: number;
  private sizes: ResizeObserver;

  constructor(
    private parts: StudioParts,
    private page: GazePage,
    private path: readonly Rest[],
    private known: readonly Known[],
    private onEnd: () => void,
  ) {
    this.end = lengthOf(path);
    this.words = [parts.sheet, parts.copy].map((root) => [...root.querySelectorAll<HTMLElement>(".w")]);
    this.levels = new Array<number>(page.words.length).fill(0);
    this.measure();
    this.sizes = new ResizeObserver(() => {
      if (parts.stage.clientWidth !== this.stageSize.width || parts.stage.clientHeight !== this.stageSize.height) this.measure();
    });
    this.sizes.observe(parts.stage);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.sizes.disconnect();
  }

  /** Starts from the beginning. 1 is real time. */
  play(speed = 1) {
    this.seek(0);
    this.light = { ...this.light, r: 0, vr: 0 };
    this.speed = speed;
    this.wake();
  }

  pause() {
    this.speed = 0;
  }

  /** Shows the state at a moment, for the time line. */
  seek(time: number) {
    this.speed = 0;
    this.time = clamp(time, 0, this.end);
    this.rest = restAt(this.path, this.time);
    levelsAt(this.page, this.path, this.time + 0.2).forEach((level, word) => this.setLevel(word, level, true));
    this.showTime();
    this.wake();
  }

  /** Reads the place of every word once. The width of a word is fixed, so the text never reflows while it changes its weight. */
  private measure() {
    const { stage, sheet } = this.parts;
    this.stageSize = { width: stage.clientWidth, height: stage.clientHeight };
    if (!this.stageSize.width) return;
    const [words, copies] = this.words;
    for (const word of words) word.style.width = "";
    const widths = words.map((word) => word.getBoundingClientRect().width);
    words.forEach((word, index) => {
      word.style.width = copies[index].style.width = `${widths[index].toFixed(2)}px`;
    });
    const origin = sheet.getBoundingClientRect();
    const sizes = new Map<Element, number>();
    this.spots = words.map((word) => {
      const box = word.getBoundingClientRect();
      const block = word.parentElement as HTMLElement;
      if (!sizes.has(block)) sizes.set(block, parseFloat(getComputedStyle(block).fontSize));
      return { x: box.left - origin.left + box.width / 2, y: box.top - origin.top + box.height / 2, size: sizes.get(block) ?? 16 };
    });
    this.camera.y = this.cameraGoal();
    const goal = this.lightGoal();
    this.light = { x: goal.x, y: goal.y, r: this.rest < 0 ? 0 : goal.r, vx: 0, vy: 0, vr: 0 };
    this.draw();
  }

  private get spot(): Spot | undefined {
    return this.spots[this.path[Math.max(0, this.rest)]?.word ?? 0];
  }

  private lightGoal() {
    const { width, height } = this.stageSize;
    const spot = this.spot;
    if (!spot) return { x: 0, y: 0, r: 0 };
    const r = clamp(spot.size * 2.25, 44, Math.min(width, height) * 0.25);
    // The eye takes in more letters behind the point where it rests than in front of it.
    return { x: spot.x + r * 0.16, y: spot.y, r };
  }

  private cameraGoal(): number {
    const { height } = this.stageSize;
    return Math.min(height * 0.08, height * 0.46 - (this.spot?.y ?? 0));
  }

  private setLevel(word: number, level: number, isExact = false) {
    const next = isExact ? level : Math.max(level, this.levels[word]);
    if (stepOf(next) !== stepOf(this.levels[word])) for (const list of this.words) list[word].dataset.l = String(stepOf(next));
    this.levels[word] = next;
  }

  private showTime() {
    const { clock, range, dots, known } = this.parts;
    const text = this.time.toFixed(1);
    if (text === this.shown) return;
    this.shown = text;
    clock.textContent = text;
    range.value = text;
    const word = this.page.words[this.path[Math.max(0, this.rest)]?.word ?? 0]?.text;
    range.setAttribute("aria-valuetext", `${text} seconds, the light rests on “${word}”`);
    dots.forEach((dot, index) => dot.toggleAttribute("data-on", this.path[index].at <= this.time));
    known.forEach((item, index) => {
      const at = this.known[index].at;
      item.toggleAttribute("data-on", at !== undefined && at <= this.time + 0.1);
    });
  }

  private wake() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    const dt = clamp((now - this.last) / 1000, 0.001, 0.034);
    this.last = now;
    if (this.speed) {
      this.time = Math.min(this.end, this.time + dt * this.speed);
      const rest = restAt(this.path, this.time);
      while (this.rest < rest) {
        this.rest++;
        for (const { word, level } of spread(this.page, this.path[this.rest].word)) this.setLevel(word, level);
      }
      if (this.rest === 0) for (const { word, level } of spread(this.page, this.path[0].word)) this.setLevel(word, level);
      this.showTime();
      if (this.time >= this.end) {
        this.speed = 0;
        this.onEnd();
      }
    }

    // The jump of an eye is short, the page follows slowly.
    const goal = this.lightGoal();
    const { light, camera } = this;
    const pull = this.speed && this.speed < 1 ? 260 : 620;
    const drag = 2 * Math.sqrt(pull) * 0.88;
    for (const [place, speed] of [
      ["x", "vx"],
      ["y", "vy"],
      ["r", "vr"],
    ] as const) {
      light[speed] += (pull * (goal[place] - light[place]) - drag * light[speed]) * dt;
      light[place] += light[speed] * dt;
    }
    const cameraGoal = this.cameraGoal();
    camera.v += (26 * (cameraGoal - camera.y) - 10.2 * camera.v) * dt;
    camera.y += camera.v * dt;
    this.draw();

    const isStill = Math.hypot(goal.x - light.x, goal.y - light.y, goal.r - light.r) < 0.3 && Math.hypot(light.vx, light.vy) < 2 && Math.abs(cameraGoal - camera.y) < 0.3 && Math.abs(camera.v) < 1;
    this.raf = this.speed || !isStill ? requestAnimationFrame(this.step) : 0;
  };

  private draw() {
    const { sheet, light, copy } = this.parts;
    const { x, y, r } = this.light;
    const scale = Math.max(0.001, r / RADIUS);
    const camera = Math.round(this.camera.y * 2) / 2;
    const left = sheet.offsetLeft;
    sheet.style.transform = `translate3d(0, ${camera}px, 0)`;
    light.style.transform = `translate3d(${left + x - RADIUS}px, ${camera + y - RADIUS}px, 0) scale(${scale})`;
    copy.style.transform = `translate3d(${RADIUS - x / scale}px, ${RADIUS - y / scale}px, 0) scale(${1 / scale})`;
  }
}

/** Finds the largest type size with which a text fills its box, in a few steps. */
export function fitText(element: HTMLElement, height: number, low: number, high: number) {
  for (let step = 0; step < 9; step++) {
    const middle = (low + high) / 2;
    element.style.fontSize = `${middle}px`;
    if (element.scrollHeight > height) high = middle;
    else low = middle;
  }
  // Rounded down: a hair more could push a word onto one line too many.
  element.style.fontSize = `${Math.floor(low * 4) / 4}px`;
}
