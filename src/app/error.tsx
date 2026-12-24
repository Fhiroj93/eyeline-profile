"use client";

import { LensButton } from "@/components/site/lens";
import { site } from "@/config/site";

/** Shown when a part of the site stops working. The visitor's text is still only on their device. */
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main id="content" tabIndex={-1} className="tone-blush lost">
      <div className="sheet-page">
        <h1>
          Something went <span>dark.</span>
        </h1>
        <p className="lead">Your text has not left this device. Trying again often helps. If it does not, please tell us what you did just before.</p>
        <LensButton onClick={retry}>Try again</LensButton>{" "}
        <a className="word" href={`${site.repo}/issues`}>
          Report a problem
        </a>
      </div>
    </main>
  );
}
