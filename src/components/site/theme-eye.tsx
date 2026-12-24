"use client";

import { useRef } from "react";
import { isCalm } from "@/lib/browser/use-browser";
import { blink } from "@/lib/motion/lids";
import { useTheme } from "@/lib/theme";

/** An eye. It blinks, the page blinks with it, and when both are open again the light has changed. */
export function ThemeEye() {
  const { theme, setTheme } = useTheme();
  const eye = useRef<SVGGElement>(null);
  const isBusy = useRef(false);
  const next = theme === "dark" ? "light" : "dark";

  async function change() {
    if (isBusy.current) return;
    isBusy.current = true;
    if (!isCalm()) eye.current?.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.05)", offset: 0.32 }, { transform: "scaleY(1)" }], { duration: 660, easing: "ease-in-out" });
    await blink(document.body, () => void setTheme(next), "lids-page");
    isBusy.current = false;
  }

  return (
    <button type="button" className="theme-eye" onClick={change} aria-label={`Change to the ${next} theme`} suppressHydrationWarning>
      <svg viewBox="0 0 36 24" aria-hidden="true">
        <g ref={eye}>
          <path d="M2 12Q18 -8 34 12Q18 32 2 12Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="18" cy="12" r="6.6" fill="currentColor" />
        </g>
      </svg>
    </button>
  );
}
