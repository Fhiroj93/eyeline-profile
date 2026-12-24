import type { ComponentProps } from "react";

/** The shape of an eye, stretched behind any label. */
export function LensShape() {
  return (
    <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 50Q100 -50 200 50Q100 150 0 50Z" />
    </svg>
  );
}

export function LensButton({ children, className = "", ...props }: ComponentProps<"button">) {
  return (
    <button type="button" {...props} className={`lens ${className}`}>
      <LensShape />
      <span>{children}</span>
    </button>
  );
}

export function LensLink({ children, className = "", ...props }: ComponentProps<"a">) {
  return (
    <a {...props} className={`lens ${className}`}>
      <LensShape />
      <span>{children}</span>
    </a>
  );
}
