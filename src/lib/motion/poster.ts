import { frameOf, setRow, type Frame, type Row } from "./letters";

/**
 * The first screen. A light looks at the thin letters, and what it looks at gets heavy.
 * The line keeps its length: when one letter grows, the others make room.
 * The loop only runs while something moves. Then it sleeps, apart from a blink now and then.
 */

interface Parts {
  svg: SVGSVGElement;
  letters: SVGPathElement[];
  /** The light itself and the hole that shows the letters in the other colour. */
  circles: SVGEllipseElement[];
}

interface Letter {
  row: number;
  base: number;
  weight: number;
  x: number;
  half: number;
}

type Point = { x: number; y: number };

const HEAVY = 800;
/** How far the light reaches, as a part of the type size. */
const REACH = 0.62;
/** Letters get heavy fast and forget slowly. */
const RISE = 13;
const FALL = 1.9;
const FIRST_LOOK = 900;

export class Poster {
  private frame: Frame = { size: 1, lines: [], home: { x: 0, y: 0, r: 1 } };
  private letters: Letter[];
  private light = { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 };
  private aim: Point | null = null;
  private wide = 1;
  /** 1 is open, 0 is shut. */
  private lid = 1;
  private blinkAt = 0;
  private plan: { at: number; letter: number | null }[] = [];
  private raf = 0;
  private last = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private isVisible = true;
  /** What the eye does after it has rested. It reads once each time the screen comes into view. */
  private next: "look" | "blink" = "look";
  private cleanups: (() => void)[] = [];

  constructor(
    private parts: Parts,
    private rows: readonly Row[],
    private calm: boolean,
  ) {
    this.letters = rows.flatMap((row, index) => row.letters.map(() => ({ row: index, base: row.weight, weight: row.weight, x: 0, half: 0 })));
    this.resize();
    const sizes = new ResizeObserver(() => this.resize());
    sizes.observe(parts.svg);
    const seen = new IntersectionObserver(([entry]) => this.show(entry.isIntersecting));
    seen.observe(parts.svg);
    // A tab that was opened in the background starts when somebody looks at it.
    const turned = () => !document.hidden && this.wake();
    document.addEventListener("visibilitychange", turned);
    this.cleanups.push(
      () => sizes.disconnect(),
      () => seen.disconnect(),
      () => document.removeEventListener("visibilitychange", turned),
    );
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    for (const cleanup of this.cleanups) cleanup();
  }

  /** The visitor takes the light. Coordinates of the window. */
  follow(clientX: number, clientY: number) {
    const box = this.parts.svg.getBoundingClientRect();
    this.plan = [];
    this.aim = { x: clientX - box.left, y: clientY - box.top };
    this.wake();
  }

  /** The light goes back to its place. */
  release() {
    if (!this.aim) return;
    this.aim = null;
    this.wake();
  }

  /** A file above the page: the pupil gets wide. */
  widen(isWide: boolean) {
    this.wide = isWide ? 1.7 : 1;
    this.aim = null;
    this.plan = [];
    this.wake();
  }

  /** The middle of the light in the window. The next screen grows out of it. */
  get eye(): Point & { r: number } {
    const box = this.parts.svg.getBoundingClientRect();
    return { x: box.left + this.light.x, y: box.top + this.light.y, r: this.light.r };
  }

  private resize() {
    const { width, height } = this.parts.svg.getBoundingClientRect();
    if (!width || !height) return;
    this.parts.svg.setAttribute("viewBox", `0 0 ${width.toFixed(1)} ${height.toFixed(1)}`);
    this.frame = frameOf(this.rows, width, height);
    Object.assign(this.light, this.frame.home, { vx: 0, vy: 0, vr: 0 });
    this.drawLetters(width);
    this.drawLight();
  }

  private show(isVisible: boolean) {
    this.isVisible = isVisible;
    if (isVisible) return this.wake();
    clearTimeout(this.timer);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.next = "look";
  }

  private later(run: () => void, wait: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.isVisible && !document.hidden && run(), wait);
  }

  /** The light reads the thin word once, letter by letter, the way eyes do: rest, jump, rest. */
  private look() {
    if (this.aim) return;
    this.next = "blink";
    const thin = this.letters.flatMap((letter, index) => (letter.base < 400 ? [index] : []));
    const stops = thin.length > 5 ? [0, 2, 3, 5] : thin.map((_, index) => index).filter((index) => index !== 1);
    let at = performance.now();
    this.plan = stops.map((stop, index) => {
      const step = { at, letter: thin[stop] };
      at += 430 + (index % 2) * 90;
      return step;
    });
    this.plan.push({ at, letter: null });
    this.wake();
  }

  /** Nothing moves any more. The eye blinks from time to time. */
  private rest() {
    if (this.calm) return;
    if (this.next === "look") return this.later(() => this.look(), FIRST_LOOK);
    this.later(
      () => {
        this.blinkAt = performance.now();
        this.wake();
      },
      5200 + Math.random() * 3600,
    );
  }

  private wake() {
    if (this.raf || !this.isVisible) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    const dt = Math.min(0.034, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    while (this.plan.length > 1 && now >= this.plan[1].at) this.plan.shift();
    const planned = this.plan[0]?.letter ?? null;
    const { size, home, lines } = this.frame;
    const aim = this.aim ?? (planned === null ? home : { x: this.letters[planned].x, y: lines[this.letters[planned].row] - home.r });
    if (this.plan.length === 1 && planned === null) this.plan = [];

    const { light } = this;
    const pull = this.aim ? 210 : 330;
    const drag = 2 * Math.sqrt(pull) * 0.86;
    for (const [place, speed, goal] of [
      ["x", "vx", aim.x],
      ["y", "vy", aim.y],
      ["r", "vr", home.r * this.wide],
    ] as const) {
      light[speed] += (pull * (goal - light[place]) - drag * light[speed]) * dt;
      light[place] += light[speed] * dt;
    }
    const isStill = Math.hypot(light.vx, light.vy, light.vr) < 2 && Math.hypot(aim.x - light.x, aim.y - light.y) < 0.4;

    let isQuiet = true;
    for (const letter of this.letters) {
      if (letter.base === HEAVY) continue;
      const dx = Math.max(0, Math.abs(light.x - letter.x) - letter.half * 0.6);
      const dy = light.y - (lines[letter.row] - home.r);
      const near = Math.max(0, 1 - (dx * dx + dy * dy) / (REACH * size) ** 2) ** 2;
      const goal = letter.base + (HEAVY - letter.base) * near;
      const change = (goal - letter.weight) * (1 - Math.exp(-(goal > letter.weight ? RISE : FALL) * dt));
      letter.weight += change;
      if (Math.abs(goal - letter.weight) > 2) isQuiet = false;
      else letter.weight = goal;
    }

    const blink = (now - this.blinkAt) / 230;
    this.lid = blink >= 0 && blink < 1 ? Math.max(0.06, Math.abs(1 - Math.sin(blink * Math.PI) * 1.02)) : 1;

    this.drawLetters();
    this.drawLight();
    if (isStill && isQuiet && this.lid === 1 && !this.plan.length) {
      this.raf = 0;
      if (!this.aim) this.rest();
      return;
    }
    this.raf = requestAnimationFrame(this.step);
  };

  private drawLetters(width = this.frame.home.x + this.frame.home.r) {
    let at = 0;
    this.rows.forEach((row, index) => {
      const letters = this.letters.slice(at, at + row.letters.length);
      setRow(row, letters.map((letter) => letter.weight), this.frame, this.frame.lines[index], width).forEach(({ d, x, half }, place) => {
        letters[place].x = x;
        letters[place].half = half;
        const path = this.parts.letters[at + place];
        if (path.getAttribute("d") !== d) path.setAttribute("d", d);
      });
      at += row.letters.length;
    });
  }

  private drawLight() {
    const { x, y, r } = this.light;
    for (const circle of this.parts.circles) {
      circle.setAttribute("cx", x.toFixed(1));
      circle.setAttribute("cy", y.toFixed(1));
      circle.setAttribute("rx", r.toFixed(1));
      circle.setAttribute("ry", (r * this.lid).toFixed(1));
    }
  }
}
