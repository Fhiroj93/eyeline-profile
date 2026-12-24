import type { Metadata } from "next";
import { Header } from "@/components/site/header";
import { LensLink } from "@/components/site/lens";

export const metadata: Metadata = { title: "Nothing to see here" };

export default function NotFound() {
  return (
    <main id="content" tabIndex={-1} className="tone-blush lost">
      <Header />
      <div className="sheet-page">
        <h1>
          This page stays <span>unseen.</span>
        </h1>
        <p className="lead">The address may have a typing mistake, or the page is gone.</p>
        <LensLink href="/">Go to the start</LensLink>
      </div>
    </main>
  );
}
