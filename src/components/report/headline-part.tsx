"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { LIMITS } from "@/data/limits";
import { Reorder } from "@/lib/motion/reorder";
import type { AreaReview, Review } from "@/lib/review";
import { fillBlanks } from "@/lib/suggest/blanks";
import { headlineOptions, headlinePieces, joinPieces, type Piece } from "@/lib/suggest/headline";
import { Checks } from "./checks";
import { CopyButton } from "./copy-button";
import { WithBlanks } from "./with-blanks";

interface Props {
  area: AreaReview;
  review: Review;
  blanks: Record<string, string>;
  onUse: (headline: string) => void;
}

/** The part of a headline that search results show is heavy, the rest is thin. */
export function CutLine({ text, limit = LIMITS.headlineInLists }: { text: string; limit?: number }) {
  return (
    <>
      <span className="read">{text.slice(0, limit)}</span>
      {text.length > limit && <span className="unread">{text.slice(limit)}</span>}
    </>
  );
}

export function HeadlinePart({ area, review, blanks, onUse }: Props) {
  const { facts } = review;
  const { headline } = facts.profile;
  return (
    <>
      {headline && (
        <figure className="now">
          <blockquote>
            <CutLine text={headline} />
          </blockquote>
          <figcaption>Heavy: what search results and comments show, about {LIMITS.headlineInLists} characters.</figcaption>
        </figure>
      )}
      <Checks checks={area.checks} />
      <Builder key={`${facts.role.id}-${facts.role.name}-${facts.goal}-${headline}`} review={review} blanks={blanks} onUse={onUse} />
    </>
  );
}

function Builder({ review, blanks, onUse }: Omit<Props, "area">) {
  const { facts } = review;
  const pieces = useMemo(() => headlinePieces(facts), [facts]);
  const options = useMemo(() => headlineOptions(facts, pieces), [facts, pieces]);
  const [option, setOption] = useState(options[0].id);
  const [order, setOrder] = useState<string[]>(options[0].pieces);
  const list = useRef<HTMLOListElement>(null);
  const mover = useRef<Reorder | null>(null);

  useEffect(() => {
    if (!list.current) return;
    mover.current = new Reorder(list.current, setOrder);
  }, []);
  useLayoutEffect(() => mover.current?.update(order), [order]);

  const moveWithKeys = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const grip = event.currentTarget;
    mover.current?.update(order);
    mover.current?.step(id, step);
    requestAnimationFrame(() => grip.focus());
  };

  const pieceOf = (id: string) => pieces.find((piece) => piece.id === id) as Piece;
  const used = order.map(pieceOf);
  const rest = pieces.filter((piece) => !order.includes(piece.id));
  const text = fillBlanks(joinPieces(used), blanks);
  const isOver = text.length > LIMITS.headline;

  return (
    <div className="builder">
      <h3>Build a better one</h3>
      <p>
        These pieces only use facts from your text. A gap is something only you know. Drag a dot to change the order, or use the arrow keys on it.
      </p>
      <div className="choices" role="group" aria-label="Three ways to start">
        {options.map((item) => (
          <button
            key={item.id}
            type="button"
            className="word"
            aria-pressed={item.id === option}
            onClick={() => {
              setOption(item.id);
              setOrder(item.pieces);
            }}
          >
            {item.name}
          </button>
        ))}
      </div>
      <ol className="pieces" ref={list}>
        {used.map((piece, index) => {
          const start = joinPieces(used.slice(0, index)).length;
          return (
            <li key={piece.id} data-id={piece.id} data-late={start >= LIMITS.headlineInLists || undefined}>
              <button
                type="button"
                className="grip"
                aria-label={`Move: ${piece.text}. Use the arrow keys.`}
                onPointerDown={(event) => {
                  if (event.button) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  mover.current?.update(order);
                  mover.current?.grab(piece.id, event.clientY);
                }}
                onPointerMove={(event) => mover.current?.move(event.clientY)}
                onLostPointerCapture={() => mover.current?.drop()}
                onKeyDown={(event) => moveWithKeys(event, piece.id)}
              />
              <p>
                <WithBlanks text={piece.text} />
              </p>
              <span className="piece-why">{piece.label}</span>
              {used.length > 1 && (
                <button type="button" className="word" onClick={() => setOrder(order.filter((id) => id !== piece.id))} aria-label={`Leave out: ${piece.text}`}>
                  Leave out
                </button>
              )}
            </li>
          );
        })}
      </ol>
      {rest.length > 0 && (
        <p className="more-pieces">
          Add:{" "}
          {rest.map((piece) => (
            <button key={piece.id} type="button" className="word" onClick={() => setOrder([...order, piece.id])}>
              {piece.label.toLowerCase()}
            </button>
          ))}
        </p>
      )}
      <figure className="now">
        <blockquote>
          <CutLine text={text} />
        </blockquote>
        <figcaption>
          <span role="status">
            {text.length} of about {LIMITS.headline} characters.{isOver && " That is too long. Leave one piece out."}
          </span>
        </figcaption>
      </figure>
      <div className="keys">
        <CopyButton isMain text={text} label="Copy headline" />
        <button type="button" className="word" onClick={() => onUse(text)}>
          Use it and look again
        </button>
      </div>
    </div>
  );
}
