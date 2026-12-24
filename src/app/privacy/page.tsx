import type { Metadata } from "next";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Your profile never leaves your browser. What this site keeps, what it does not, and what happens when you connect your own AI.",
  alternates: { canonical: "/privacy" },
};

const POINTS = [
  { title: "Your text", text: "Your PDF or your pasted text is read by your own browser. Nothing is uploaded. There is no account and no database, so there is nothing we could look at." },
  { title: "What stays in the tab", text: "Your text and your answers stay in this browser tab, so that a reload does not lose them. They are gone when you close the tab, or when you press “Start with another profile”." },
  { title: "What your browser remembers", text: "One thing: whether you like the page light or dark. No cookies, no analytics, no adverts." },
  { title: "LinkedIn", text: "This site never opens LinkedIn and never asks for your login. You bring the text yourself. We are not affiliated with LinkedIn." },
  {
    title: "Your own AI",
    text: "Only if you connect one, your browser sends your text straight to the provider you chose, without your name, e-mail address and links. From there on the rules of that provider count, so read them first. We never see your API key. It is gone when you reload, or when you close the tab if you ticked “Remember”. “Forget key” removes it at once.",
  },
];

export default function Privacy() {
  return (
    <>
      <main id="content" tabIndex={-1} className="tone-blush">
        <Header />
        <div className="sheet-page">
          <h1>Your text stays with you.</h1>
          {POINTS.map(({ title, text }) => (
            <section key={title}>
              <h2>{title}</h2>
              <div>
                <p>{text}</p>
              </div>
            </section>
          ))}
          <section>
            <h2>The host</h2>
            <div>
              <p>
                The site is hosted by Vercel. Like every web host, it sees technical data such as your IP address when your browser asks for a page. We do not use it. The code is public, so you can <a href={site.repo}>check all of this</a>. If something is unclear, <a href={`mailto:${site.author.email}`}>write to us</a>.
              </p>
            </div>
          </section>
        </div>
      </main>
      <Footer tone="olive" />
    </>
  );
}
