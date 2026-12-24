import Link from "next/link";
import { contactLinks, site } from "@/config/site";

export function Footer({ tone = "blush" }: { tone?: "blush" | "olive" }) {
  return (
    <footer className={`print tone-${tone}`}>
      <div className="print-columns">
        <p className="print-truth">Eyeline is not affiliated with LinkedIn. It never opens the site and never asks for your login. Your text stays on your device, unless you connect an AI of your own.</p>
        <div className="print-notes">
          <p>
            <b>Is this what real recruiters look at?</b> It is a model, built from published research about reading. We have no camera on anybody. Use it to find weak spots, not to measure people.
          </p>
          <p>
            <b>Do the scores decide anything?</b> No. They only sort the work, so that you know where to start.
          </p>
          <p>
            <b>LinkedIn</b> is a trademark of LinkedIn Corporation. We name it because the tool reads the PDF that you can save there.
          </p>
          <p>
            Made by {site.author.name}. Free and open source under the <a href={`${site.repo}/blob/main/LICENSE`}>MIT licence</a>.
          </p>
        </div>
        <nav className="print-links" aria-label="Contact and more pages">
          {contactLinks.map(({ label, href }) => (
            <a key={label} href={href} className="word">
              {label}
            </a>
          ))}
          <Link href="/how-it-works" className="word">
            How it works
          </Link>
          <Link href="/privacy" className="word">
            Privacy
          </Link>
          <a href={`${site.repo}/issues`} className="word">
            Report a problem
          </a>
        </nav>
      </div>
    </footer>
  );
}
