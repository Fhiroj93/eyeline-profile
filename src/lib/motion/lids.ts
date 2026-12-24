import { isCalm } from "../browser/use-browser";

/** Eyelids: a dark sheet with a hole in the shape of an eye. The hole gets smaller until it is shut. */

const NS = "http://www.w3.org/2000/svg";

/** 0 is shut, 1 is so wide open that nothing of the lids is left on the screen. */
export function lidPath(openness: number): string {
  const height = openness * 86;
  return `M0 0H100V100H0ZM-42 50Q50 ${(50 - 2 * height).toFixed(2)} 142 50Q50 ${(50 + 2 * height).toFixed(2)} -42 50Z`;
}

/** Puts lids into an element. They are open and cost nothing until they move. */
export function makeLids(host: Element, className = ""): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", `lids ${className}`);
  const path = document.createElementNS(NS, "path");
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("d", lidPath(1));
  svg.append(path);
  svg.style.display = "none";
  host.append(svg);
  return svg;
}

function move(svg: SVGSVGElement, from: number, to: number, time: number, ease: (part: number) => number): Promise<void> {
  const path = svg.firstElementChild as SVGPathElement;
  svg.style.display = "";
  return new Promise((done) => {
    const start = performance.now();
    const step = (now: number) => {
      const part = Math.min(1, Math.max(0, (now - start) / time));
      path.setAttribute("d", lidPath(from + (to - from) * ease(part)));
      if (part < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

export const shut = (svg: SVGSVGElement, time = 210) => move(svg, 1, 0, time, (part) => part * part);
export async function openUp(svg: SVGSVGElement, time = 520): Promise<void> {
  await move(svg, 0, 1, time, (part) => 1 - (1 - part) ** 3);
  svg.style.display = "none";
}

const nextPaint = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/** Shuts the lids, changes something behind them, and opens them again. */
export async function blink(host: Element, change: () => void, className = ""): Promise<void> {
  if (isCalm()) return change();
  const lids = makeLids(host, className);
  await shut(lids);
  change();
  await nextPaint();
  await openUp(lids);
  lids.remove();
}

/** A pupil that grows until it fills the window. The next screen has its colour, so it can be taken away without a jump. */
export async function flood(eye: { x: number; y: number; r: number }): Promise<() => void> {
  if (isCalm()) return () => undefined;
  const disc = document.createElement("div");
  disc.className = "flood";
  document.body.append(disc);
  const far = Math.hypot(Math.max(eye.x, innerWidth - eye.x), Math.max(eye.y, innerHeight - eye.y));
  const at = (r: number) => `translate(${eye.x}px, ${eye.y}px) scale(${r / 100})`;
  await disc.animate([{ transform: at(Math.max(4, eye.r)) }, { transform: at(far * 1.02) }], { duration: 560, easing: "cubic-bezier(.7,0,.3,1)", fill: "forwards" }).finished;
  return () => disc.remove();
}
