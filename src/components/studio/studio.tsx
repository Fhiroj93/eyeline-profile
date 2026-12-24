"use client";

import { Fragment, memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useCalm } from "@/lib/browser/use-browser";
import type { Known } from "@/lib/gaze/known";
import type { GazePage } from "@/lib/gaze/page";
import { lengthOf, levelsAt, type Rest } from "@/lib/gaze/path";
import { makeLids, openUp, shut } from "@/lib/motion/lids";
import { fitText, stepOf, Studio as Engine } from "@/lib/motion/studio";
import { capitalise, joinWords } from "@/lib/text/words";
import "./studio.css";

interface Props {
  header?: ReactNode;
  title: ReactNode;
  /** Stands beside the title. */
  aside?: ReactNode;
  page: GazePage;
  path: Rest[];
  known: Known[];
  /** "now" for the visitor's own text, "seen" for the sample further down the page. */
  start: "now" | "seen";
  /** What stands below the result. */
  children?: ReactNode;
}

type Phase = "wait" | "look" | "done";

/** The words in the order of the profile. They are in the page twice: once as text, once inside the light. */
const Words = memo(function Words({ page }: { page: GazePage }) {
  return page.blocks.map((block) => (
    <p key={block.from} className={`b b-${block.kind}`}>
      {page.words.slice(block.from, block.to).map((word, index) => (
        <Fragment key={index}>
          <span className="w">{word.text}</span>{" "}
        </Fragment>
      ))}
    </p>
  ));
});

/** The same words as one block of type. What was read is heavy and wide, the rest is a hair. */
function Picture({ page, path }: { page: GazePage; path: Rest[] }) {
  const text = useRef<HTMLParagraphElement>(null);
  const levels = levelsAt(page, path);
  useLayoutEffect(() => {
    const element = text.current;
    const box = element?.parentElement;
    if (!element || !box) return;
    let last = "";
    const fit = () => {
      const size = `${box.clientWidth} ${box.clientHeight}`;
      if (size === last) return;
      last = size;
      const isPhone = matchMedia("(max-width: 860px)").matches;
      if (isPhone) element.style.fontSize = "";
      else fitText(element, box.clientHeight, 12, 64);
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(box);
    return () => sizes.disconnect();
  }, [page]);
  return (
    <div className="picture" aria-hidden="true">
      <p ref={text}>
        {page.words.map((word, index) => (
          <Fragment key={index}>
            <span data-l={stepOf(levels[index])}>{word.text}</span>{" "}
          </Fragment>
        ))}
      </p>
    </div>
  );
}

function sentences(known: Known[]): string {
  const early = known.filter((item) => item.at !== undefined && item.at <= 3).map((item) => item.label);
  const late = known.filter((item) => item.at !== undefined && item.at > 3).map((item) => item.label);
  const never = known.filter((item) => item.at === undefined).map((item) => item.label);
  return [
    early.length ? `After 3 seconds they know ${joinWords(early)}.` : "After 3 seconds they do not know much yet.",
    late.length ? `${capitalise(joinWords(late))} ${late.length === 1 ? "comes" : "come"} later.` : "",
    never.length ? `They leave without ${joinWords(never, "or")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function Studio({ header, title, aside, page, path, known, start, children }: Props) {
  const calm = useCalm();
  const root = useRef<HTMLElement>(null);
  const engine = useRef<Engine | null>(null);
  const [chosen, setPhase] = useState<Phase>("wait");
  const [isSlow, setSlow] = useState(false);
  // Without motion the result is there at once. The time line still walks through it.
  const phase: Phase = calm && chosen === "wait" ? "done" : chosen;
  const seconds = lengthOf(path);
  // The sample stands below the first screen, which has the heading of the page.
  const Title = start === "now" ? "h1" : "h2";

  useEffect(() => {
    const section = root.current;
    if (!section || !path.length) return;
    const find = <T extends HTMLElement>(name: string) => section.querySelector(`[data-part="${name}"]`) as T;
    const stage = find("stage");
    const lids = makeLids(stage);
    let isGone = false;
    const finish = async () => {
      if (!calm) await shut(lids);
      if (isGone) return;
      setPhase("done");
      await new Promise((done) => setTimeout(done, 140));
      if (!isGone && !calm) await openUp(lids);
    };
    const parts = { stage, sheet: find("sheet"), light: find("light"), copy: find("copy"), clock: find("clock"), range: find<HTMLInputElement>("range") };
    let made: Engine | null = null;
    let seen: IntersectionObserver | null = null;
    // The words are measured with the real typeface, not with the one that stands in for it.
    void document.fonts.ready.then(() => {
      if (isGone) return;
      made = new Engine({ ...parts, dots: [...section.querySelectorAll<HTMLElement>("[data-dot]")], known: [...section.querySelectorAll<HTMLElement>("[data-known]")] }, page, path, known, () => void finish());
      engine.current = made;
      if (calm) return made.seek(seconds);
      const run = () => {
        setPhase("look");
        made?.play(1);
      };
      if (start === "now") return run();
      seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          seen?.disconnect();
          run();
        },
        { threshold: 0.55 },
      );
      seen.observe(stage);
    });
    return () => {
      isGone = true;
      seen?.disconnect();
      made?.destroy();
      lids.remove();
      engine.current = null;
    };
  }, [page, path, known, start, calm, seconds]);

  const play = (slow: boolean) => {
    setSlow(slow);
    setPhase("look");
    // The sheet has to be back on the page before the light can find the words.
    requestAnimationFrame(() => engine.current?.play(slow ? 0.35 : 1));
  };

  const count = path.length;
  return (
    <section ref={root} className="studio tone-olive" data-phase={phase} aria-labelledby={`studio-${start}`}>
      {header}
      <div className="studio-title">
        <Title id={`studio-${start}`} tabIndex={-1}>
          {title}
        </Title>
        {aside}
      </div>
      <div className="stage" data-part="stage">
        <div className="stage-text" aria-hidden="true">
          <div className="sheet" data-part="sheet">
            <Words page={page} />
          </div>
          <div className="light" data-part="light">
            <div className="sheet" data-part="copy">
              <Words page={page} />
            </div>
          </div>
        </div>
        {phase === "done" && (
          <div className="result">
            <div className="result-count" role="status">
              <p className="result-number">
                <b>{count}</b>
                <span>
                  of {page.total.toLocaleString("en")} words got the light.
                </span>
              </p>
              <p>{sentences(known)}</p>
              {children}
            </div>
            <Picture page={page} path={path} />
          </div>
        )}
      </div>
      <div className="desk">
        <p className="clock">
          <span data-part="clock">0.0</span> seconds
        </p>
        <div className="known-row">
          <span className="known-intro" id={`known-${start}`}>
            They know
          </span>
          <ul className="known" aria-labelledby={`known-${start}`}>
            {known.map(({ id, label }) => (
              <li key={id} data-known>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="track">
          <div className="track-dots" aria-hidden="true">
            {path.map(({ at, stay }) => (
              <i key={at} data-dot style={{ insetInlineStart: `${((at + stay / 2) / seconds) * 100}%`, scale: (stay * 3.4).toFixed(2) }} />
            ))}
          </div>
          <input
            type="range"
            data-part="range"
            min={0}
            max={seconds.toFixed(1)}
            step={0.1}
            defaultValue={0}
            aria-label="Move the light through the time"
            onChange={(event) => {
              setPhase("look");
              engine.current?.seek(Number(event.target.value));
            }}
          />
        </div>
        <div className="desk-keys">
          <button type="button" className="word" onClick={() => play(false)}>
            {phase === "wait" ? "Start" : "Again"}
          </button>
          <button type="button" className="word" aria-pressed={isSlow} onClick={() => play(true)}>
            Slower
          </button>
          <a className="word" href="/how-it-works">
            A model, not a recording
          </a>
        </div>
      </div>
    </section>
  );
}
