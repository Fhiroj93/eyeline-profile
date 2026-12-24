"use client";

import { useEffect, useRef, useState } from "react";
import { PROVIDERS } from "@/lib/ai/providers";
import { useAiSession } from "@/lib/ai/session";
import { toAiError, type AiConfig } from "@/lib/ai/types";
import type { Answer } from "@/lib/assistant/ask";
import type { Facts } from "@/lib/review/facts";
import { numberWord } from "@/lib/text/words";

export type Task = "headline" | "about";

export type Work =
  | { state: "idle" }
  | { state: "busy"; task: Task; found: number }
  | { state: "failed"; message: string }
  | { state: "done"; task: Task; answer: Answer };

/** The name people know. For an address of their own, that is the address. */
export function providerName(session: AiConfig): string {
  if (session.provider !== "custom") return PROVIDERS[session.provider].label;
  try {
    return new URL(session.baseUrl ?? "").host;
  } catch {
    return "your own server";
  }
}

/** What happens right now, or what came out, in a sentence. */
export function report(work: Work): string {
  if (work.state === "busy") return work.found > 1 ? `Working on version ${numberWord(work.found)}.` : "Reading your profile.";
  if (work.state === "failed") return `${work.message} Nothing has changed.`;
  if (work.state !== "done") return "";
  const { found, invented } = work.answer;
  const left = invented ? ` ${invented === 1 ? "One version" : `${numberWord(invented)} versions`} added facts that are not in your text, so we threw ${invented === 1 ? "it" : "them"} away.` : "";
  return (found.length ? "Here they are. Check every fact before you use one." : "None of the versions could be used. Please try again.") + left;
}

/** Runs one request at a time. */
export function useAssistant(facts: Facts) {
  const session = useAiSession();
  const [work, setWork] = useState<Work>({ state: "idle" });
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function run(task: Task) {
    if (!session) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const isCurrent = () => request.current === controller && !controller.signal.aborted;
    setWork({ state: "busy", task, found: 0 });
    try {
      // Loaded on demand, so visitors who never use AI do not download it.
      const { writeHeadlines, writeAbout } = await import("@/lib/assistant/ask");
      const answer = await (task === "headline" ? writeHeadlines : writeAbout)(session, facts, { signal: controller.signal, onFound: (found) => isCurrent() && setWork({ state: "busy", task, found }) });
      if (isCurrent()) setWork({ state: "done", task, answer });
    } catch (caught) {
      const error = toAiError(caught);
      if (request.current === controller) setWork(error.kind === "cancelled" ? { state: "idle" } : { state: "failed", message: error.message });
    }
  }

  const stop = () => {
    request.current?.abort();
    setWork({ state: "idle" });
  };
  return { provider: session && providerName(session), work, run, stop };
}
