"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { LensButton } from "@/components/site/lens";
import { PDF_HELP } from "@/data/limits";
import { useCalm } from "@/lib/browser/use-browser";
import { prepareForPdf } from "@/lib/documents/read-document";
import { TALL_ROWS, WIDE_ROWS } from "@/lib/motion/letters";
import { Poster as Engine } from "@/lib/motion/poster";
import { LettersArt } from "./letters-art";
import "./poster.css";

export interface Eye {
  x: number;
  y: number;
  r: number;
}

interface Props {
  header: ReactNode;
  /** What is going on, in words, or null. */
  busy: string | null;
  error: string | null;
  onFile: (file: File, eye: Eye) => void;
  onPaste: () => void;
  onSample: (eye: Eye) => void;
}

const TALL = "(max-width: 700px)";
function watchTall(listener: () => void) {
  const media = matchMedia(TALL);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function Poster({ header, busy, error, onFile, onPaste, onSample }: Props) {
  const isTall = useSyncExternalStore(watchTall, () => matchMedia(TALL).matches, () => false);
  const calm = useCalm();
  const art = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [isDropping, setDropping] = useState(false);

  useEffect(() => {
    const svg = art.current?.querySelector<SVGSVGElement>(isTall ? ".letters-tall" : ".letters-wide");
    if (!svg) return;
    const made = new Engine({ svg, letters: [...svg.querySelectorAll<SVGPathElement>("[data-letter]")], circles: [...svg.querySelectorAll<SVGEllipseElement>("[data-light]")] }, isTall ? TALL_ROWS : WIDE_ROWS, calm);
    engine.current = made;
    return () => {
      made.destroy();
      engine.current = null;
    };
  }, [isTall, calm]);

  const eye = (): Eye => engine.current?.eye ?? { x: innerWidth / 2, y: innerHeight / 2, r: 40 };

  // The whole window takes the file, because a file in the hand should not have to hit a target.
  useEffect(() => {
    const hasFile = (event: DragEvent) => Boolean(event.dataTransfer?.types.includes("Files"));
    const widen = (isWide: boolean) => {
      if (isWide) void prepareForPdf();
      setDropping(isWide);
      engine.current?.widen(isWide);
    };
    const over = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      if (event.type === "dragenter") widen(true);
    };
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) widen(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      widen(false);
      const file = event.dataTransfer?.files[0];
      if (file) onFile(file, eye());
    };
    addEventListener("dragenter", over);
    addEventListener("dragover", over);
    addEventListener("dragleave", leave);
    addEventListener("drop", drop);
    return () => {
      removeEventListener("dragenter", over);
      removeEventListener("dragover", over);
      removeEventListener("dragleave", leave);
      removeEventListener("drop", drop);
    };
  }, [onFile]);

  const follow = (event: PointerEvent) => engine.current?.follow(event.clientX, event.clientY);
  const choose = () => {
    void prepareForPdf();
    input.current?.click();
  };
  const isBusy = busy !== null;

  return (
    <section className="poster tone-blush" data-dropping={isDropping || undefined}>
      {header}
      <div ref={art} className="poster-art" onPointerMove={follow} onPointerDown={follow} onPointerLeave={() => engine.current?.release()} onPointerCancel={() => engine.current?.release()}>
        <LettersArt id="wide" rows={WIDE_ROWS} width={1360} height={510} />
        <LettersArt id="tall" rows={TALL_ROWS} width={358} height={372} />
        <p className="poster-drop" aria-hidden="true">
          Let go
        </p>
      </div>
      <div className="poster-foot">
        <h1>
          <b>See your LinkedIn profile</b> the way a recruiter’s eyes do.
        </h1>
        <div className="poster-ask">
          <input
            ref={input}
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onFile(file, eye());
            }}
          />
          <LensButton className="only-wide" onClick={choose} disabled={isBusy}>
            Open my PDF
          </LensButton>
          <LensButton className="only-tall" onClick={onPaste} disabled={isBusy}>
            Paste my text
          </LensButton>
          <div className="poster-more">
            <button type="button" className="word only-wide" onClick={onPaste} disabled={isBusy}>
              Paste my text
            </button>
            <button type="button" className="word only-tall" onClick={choose} disabled={isBusy}>
              Open a PDF
            </button>
            <button type="button" className="word" onClick={() => onSample(eye())} disabled={isBusy}>
              Try a sample
            </button>
          </div>
        </div>
        <p className="poster-status" role={error ? "alert" : "status"}>
          {error ?? busy}
        </p>
        <div className="poster-steps">
          <ol aria-label="How to get the PDF">
            <li>
              Open <b>your LinkedIn profile</b> on a computer.
            </li>
            <li>
              Press <b>More</b> or <b>Resources</b>, below your name.
            </li>
            <li>
              Choose <b>Save to PDF</b>, then open it here.
            </li>
          </ol>
          <p>
            Your text stays on this device. No login. <a href={PDF_HELP}>LinkedIn’s own help page</a>
          </p>
        </div>
      </div>
    </section>
  );
}
