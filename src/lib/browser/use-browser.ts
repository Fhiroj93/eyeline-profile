"use client";

import { useSyncExternalStore } from "react";

const never = () => () => undefined;

/** Today, or null on the server, because a page that was made earlier does not know the date. */
export function useToday(): Date | null {
  const day = useSyncExternalStore(never, () => new Date().toDateString(), () => null);
  return day ? new Date(day) : null;
}

function watch(query: string) {
  return (listener: () => void) => {
    const media = matchMedia(query);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  };
}

const CALM = "(prefers-reduced-motion: reduce)";
const watchCalm = watch(CALM);

/** True for visitors who asked their device for less motion. */
export const useCalm = (): boolean => useSyncExternalStore(watchCalm, () => matchMedia(CALM).matches, () => false);
export const isCalm = (): boolean => matchMedia(CALM).matches;
