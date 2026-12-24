"use client";

import { useEffect, useRef } from "react";
import { ROLES } from "@/data/roles";
import type { Goal, Review } from "@/lib/review";
import type { RoleChoice } from "@/lib/review/role";
import { change } from "@/lib/session/store";
import { withArticle } from "@/lib/text/words";
import { weightOf } from "./checks";

const GOALS: Record<Goal, string> = { job: "looks for a job", internship: "looks for an internship", clients: "looks for clients", none: "does not look for anything" };

/** Six words. The heavier a word, the better that part of the profile. */
export function Overview({ review, choice, goal }: { review: Review; choice: RoleChoice; goal: Goal }) {
  const { areas, first } = review;
  const list = useRef<HTMLOListElement>(null);

  // The words are there from the start, all of them thin. They take their weight when they come into view.
  useEffect(() => {
    const element = list.current;
    if (!element) return;
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && element.setAttribute("data-seen", ""), { threshold: 0.25 });
    seen.observe(element);
    return () => seen.disconnect();
  }, []);

  return (
    <section className="overview" id="report" aria-labelledby="report-title">
      <div className="for-whom">
        <h2 id="report-title">
          Checked for{" "}
          <span className="pick">
            <select aria-label="The job you want to be found for" value={choice.id} onChange={(event) => change({ choice: { ...choice, id: event.target.value } })}>
              {ROLES.map((role) => (
                <option key={role.id} value={role.id}>
                  {withArticle(role.name)}
                </option>
              ))}
              <option value="own">another job</option>
            </select>
          </span>{" "}
          who{" "}
          <span className="pick">
            <select aria-label="What you look for" value={goal} onChange={(event) => change({ goal: event.target.value as Goal })}>
              {Object.entries(GOALS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </span>
        </h2>
        {choice.id === "own" && (
          <div className="own-role">
            <label>
              Job title
              <input value={choice.title ?? ""} onChange={(event) => change({ choice: { ...choice, title: event.target.value } })} placeholder="For example: head chef" />
            </label>
            <label>
              Skills that adverts ask for, with commas
              <input value={choice.skills ?? ""} onChange={(event) => change({ choice: { ...choice, skills: event.target.value } })} placeholder="Two adverts will tell you" />
            </label>
          </div>
        )}
      </div>

      <ol ref={list} className="six" aria-label="Your profile in six parts">
        {areas.map(({ id, name, score }, place) => (
          <li key={id}>
            <a href={`#part-${id}`} style={{ "--weight": weightOf(score).fontWeight, "--stretch": weightOf(score).fontStretch, "--place": place } as React.CSSProperties}>
              {name}
              <span>
                {score}
                <span className="sr-only"> of 100</span>
              </span>
            </a>
          </li>
        ))}
      </ol>

      {first.length > 0 && (
        <div className="first">
          <h2>Change these first</h2>
          <ol>
            {first.map((check) => (
              <li key={check.id}>
                <a href={`#part-${check.area}`}>{areas.find((area) => area.id === check.area)?.name}</a>
                <p>
                  <b>{check.title}</b> {check.why}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
