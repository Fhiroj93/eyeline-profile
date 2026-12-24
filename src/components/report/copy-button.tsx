"use client";

import { useEffect, useState } from "react";
import { LensButton } from "@/components/site/lens";

async function write(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and pages without https: select a hidden field and copy that.
    const field = document.createElement("textarea");
    field.value = text;
    field.style.cssText = "position:fixed;opacity:0";
    document.body.append(field);
    field.select();
    const isDone = document.execCommand("copy");
    field.remove();
    return isDone;
  }
}

interface Props {
  /** The text, or a function that makes it when it is needed. */
  text: string | (() => string);
  label: string;
  isMain?: boolean;
}

export function CopyButton({ text, label, isMain }: Props) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2200);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => setState((await write(typeof text === "string" ? text : text())) ? "done" : "failed");
  const words = state === "done" ? "Copied" : state === "failed" ? "Please copy by hand" : label;
  return (
    <>
      {isMain ? (
        <LensButton onClick={copy}>{words}</LensButton>
      ) : (
        <button type="button" className="word" onClick={copy}>
          {words}
        </button>
      )}
      <span className="sr-only" role="status">
        {state === "done" ? "Copied" : ""}
      </span>
    </>
  );
}
