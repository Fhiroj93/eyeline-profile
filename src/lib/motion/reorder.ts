import { isCalm } from "../browser/use-browser";

/** Moves an entry of a list with the pointer or the arrow keys. The others slide to their new places. */
export class Reorder {
  private tops = new Map<string, number>();
  private order: readonly string[] = [];
  private drag: { id: string; pointer: number; top: number } | null = null;

  constructor(
    private list: HTMLElement,
    private onChange: (order: string[]) => void,
  ) {}

  /** Call this after every change of the list, when the entries stand at their new places. */
  update(order: readonly string[]) {
    this.order = order;
    const now = new Map<string, number>();
    for (const item of [...this.list.children] as HTMLElement[]) {
      const id = item.dataset.id ?? "";
      const old = this.tops.get(id);
      now.set(id, item.offsetTop);
      if (old !== undefined && old !== item.offsetTop && this.drag?.id !== id && !isCalm()) {
        item.animate([{ transform: `translateY(${old - item.offsetTop}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.16,1,.3,1)" });
      }
    }
    this.tops = now;
  }

  grab(id: string, pointer: number) {
    const item = this.find(id);
    if (!item) return;
    this.drag = { id, pointer, top: item.offsetTop };
    item.dataset.dragged = "";
  }

  move(pointer: number) {
    const item = this.drag && this.find(this.drag.id);
    if (!this.drag || !item) return;
    const offset = pointer - this.drag.pointer - (item.offsetTop - this.drag.top);
    item.style.transform = `translateY(${offset}px)`;
    const middle = item.offsetTop + offset + item.offsetHeight / 2;
    const above = item.previousElementSibling as HTMLElement | null;
    const below = item.nextElementSibling as HTMLElement | null;
    if (above && middle < above.offsetTop + above.offsetHeight / 2) this.step(this.drag.id, -1);
    else if (below && middle > below.offsetTop + below.offsetHeight / 2) this.step(this.drag.id, 1);
  }

  drop() {
    const item = this.drag && this.find(this.drag.id);
    this.drag = null;
    if (!item) return;
    const from = item.style.transform;
    item.style.transform = "";
    delete item.dataset.dragged;
    if (from && !isCalm()) item.animate([{ transform: from }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" });
  }

  step(id: string, step: number) {
    const next = [...this.order];
    const from = next.indexOf(id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= next.length) return;
    [next[from], next[to]] = [next[to], next[from]];
    this.order = next;
    this.onChange(next);
  }

  private find(id: string): HTMLElement | undefined {
    return ([...this.list.children] as HTMLElement[]).find((item) => item.dataset.id === id);
  }
}
