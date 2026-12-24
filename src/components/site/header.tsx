import Link from "next/link";
import { site } from "@/config/site";
import { ThemeEye } from "./theme-eye";

export function Header() {
  return (
    <header className="bar">
      <Link href="/" className="bar-name">
        {site.name}
      </Link>
      <nav aria-label="Site">
        <Link href="/how-it-works" className="word">
          How it works
        </Link>
        <a href={site.repo} className="word">
          GitHub
        </a>
        <ThemeEye />
      </nav>
    </header>
  );
}
