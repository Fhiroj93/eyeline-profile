"use client";

import { useState } from "react";
import { useAiConnect } from "@/lib/ai/session";
import type { Facts } from "@/lib/review/facts";
import { AiConnect } from "./ai-connect";
import { CopyButton } from "./copy-button";
import { report, useAssistant, type Task } from "./use-assistant";

interface Props {
  facts: Facts;
  onUse: (task: Task, text: string) => void;
}

/** The visitor's own AI. An extra for people who have a key, below everything that works without one. */
export function AiPart({ facts, onUse }: Props) {
  const connect = useAiConnect();
  const [isOpen, setOpen] = useState(false);
  const { provider, work, run, stop } = useAssistant(facts);
  const { session, models } = connect;
  const isBusy = work.state === "busy";
  const options = !session || models.some((model) => model.id === session.model) ? models : [{ id: session.model, label: session.model }, ...models];

  return (
    <section className="part" aria-labelledby="ai-title">
      <div className="part-side">
        <h2 id="ai-title">Your own AI</h2>
        <p>An extra. Everything above works without it.</p>
      </div>
      <div className="part-main ai">
        {!session && !isOpen && (
          <>
            <p>With an API key of your own, a model can write other headlines and another About. We check every version: a number, a tool or a name that is not in your text does not get through.</p>
            <button type="button" className="word" onClick={() => setOpen(true)}>
              Connect with my key
            </button>
          </>
        )}
        {!session && isOpen && <AiConnect connect={connect} onClose={() => setOpen(false)} />}
        {session && (
          <>
            <p>
              Connected to {provider}
              {options.length > 1 ? (
                <>
                  , with{" "}
                  <span className="pick">
                    <select aria-label="Model" value={session.model} onChange={(event) => connect.chooseModel(event.target.value)}>
                      {options.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.label}
                        </option>
                      ))}
                    </select>
                  </span>
                </>
              ) : (
                `, with ${session.model}`
              )}
              . Your text goes there without your name, e-mail address and links.
            </p>
            <div className="keys">
              {isBusy ? (
                <button type="button" className="word" onClick={stop}>
                  Stop
                </button>
              ) : (
                <>
                  <button type="button" className="word" onClick={() => void run("headline")}>
                    Write three headlines
                  </button>
                  <button type="button" className="word" onClick={() => void run("about")}>
                    Write my About
                  </button>
                </>
              )}
              <button
                type="button"
                className="word"
                onClick={() => {
                  stop();
                  connect.disconnect();
                }}
              >
                Forget key
              </button>
            </div>
          </>
        )}
        <p className="ai-report" role={work.state === "failed" ? "alert" : "status"}>
          {report(work)}
        </p>
        {work.state === "done" && (
          <ol className="versions">
            {work.answer.found.map(({ idea, text }) => (
              <li key={text}>
                <h3>{idea}</h3>
                {text.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                <div className="keys">
                  <CopyButton text={text} label="Copy" />
                  <button type="button" className="word" onClick={() => onUse(work.task, text)}>
                    Use it and look again
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
