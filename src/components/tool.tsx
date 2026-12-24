"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { DocumentError, readDocument } from "@/lib/documents/read-document";
import { flood } from "@/lib/motion/lids";
import type { Draft } from "@/lib/profile/types";
import { current, EMPTY, open, subscribe } from "@/lib/session/store";
import { Poster, type Eye } from "./poster/poster";
import type { WorkbenchProps } from "./report/workbench";
import { PasteForm } from "./start/paste-form";

interface Props {
  header: ReactNode;
  /** The sample further down. It leaves when the visitor opens a text of their own. */
  children: ReactNode;
}

const loadWorkbench = () => import("./report/workbench");

/** The first screen, the form, or the visitor's profile. One of the three is on the page. */
export function Tool({ header, children }: Props) {
  const session = useSyncExternalStore(subscribe, current, () => EMPTY);
  const [Workbench, setWorkbench] = useState<ComponentType<WorkbenchProps> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The text in the form, or null while the form is closed. */
  const [form, setForm] = useState<{ draft: Draft | null; note: string } | null>(null);
  const isBusy = useRef(false);
  const hasText = session.draft !== null;

  // Someone who reloads the page finds their text again.
  useEffect(() => {
    if (!hasText || Workbench) return;
    void loadWorkbench().then((module) => setWorkbench(() => module.Workbench));
  }, [hasText, Workbench]);

  const enter = useCallback(async (words: string, read: () => Promise<{ draft: Draft; isSample?: boolean }>, eye?: Eye) => {
    if (isBusy.current) return;
    isBusy.current = true;
    setError(null);
    setBusy(words);
    try {
      const [{ draft, isSample }, module, { isEmpty }] = await Promise.all([read(), loadWorkbench(), import("@/lib/profile/read")]);
      if (isEmpty(draft)) {
        setForm({ draft, note: "There is text in this file, but no headline, About or experience. Please paste the parts you want to look at." });
        scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      const clear = await flood(eye ?? { x: innerWidth / 2, y: innerHeight / 2, r: 30 });
      setWorkbench(() => module.Workbench);
      setForm(null);
      open(draft, isSample);
      scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(() => requestAnimationFrame(clear));
    } catch (caught) {
      setError(caught instanceof DocumentError ? caught.message : "Something went wrong while reading. Please try again, or paste your text.");
    } finally {
      isBusy.current = false;
      setBusy(null);
    }
  }, []);

  const openFile = useCallback(
    (file: File, eye: Eye) =>
      void enter(
        "Reading your file.",
        async () => {
          const [document, { toDraft }] = await Promise.all([readDocument(file), import("@/lib/profile/read")]);
          return { draft: toDraft(document) };
        },
        eye,
      ),
    [enter],
  );
  const openSample = (eye: Eye) => void enter("Opening the sample.", async () => ({ draft: (await import("@/data/sample")).SAMPLE, isSample: true }), eye);
  const openForm = () => {
    setError(null);
    setForm({ draft: null, note: "" });
    scrollTo({ top: 0, behavior: "instant" });
  };

  if (form) {
    return (
      <main id="content" tabIndex={-1}>
        <PasteForm header={header} start={form.draft ?? session.draft} note={form.note} onDone={(draft) => void enter("Reading your text.", async () => ({ draft }))} onBack={() => setForm(null)} />
      </main>
    );
  }
  if (hasText && Workbench) {
    return (
      <main id="content" tabIndex={-1}>
        <Workbench header={header} session={session} onEdit={() => setForm({ draft: session.draft, note: "" })} />
      </main>
    );
  }
  return (
    <main id="content" tabIndex={-1}>
      <Poster header={header} busy={busy} error={error} onFile={openFile} onPaste={openForm} onSample={openSample} />
      {children}
    </main>
  );
}
