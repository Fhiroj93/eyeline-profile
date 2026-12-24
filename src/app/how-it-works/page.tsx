import type { Metadata } from "next";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { LIMIT_SOURCES, LIMITS } from "@/data/limits";
import { RESEARCH } from "@/data/research";

export const metadata: Metadata = {
  title: "How it works",
  description: "The research behind the path of the light, how the scores are made, LinkedIn's text limits with the date we checked them, and what this tool cannot know.",
  alternates: { canonical: "/how-it-works" },
};

const SCORES = [
  ["Headline", "Your job in the first 65 characters 25, a fact that can be checked 20, no empty words 20, skills of the job 15, length 10, easy to scan 10."],
  ["About", "The opening 25, numbers 20, words of the job 15, a next step at the end 15, length 10, your own voice 10, no empty words 5."],
  ["Experience", "A description below each of the first three jobs 35, numbers 25, lines that start with a verb 20, clear titles 10, dates 10."],
  ["Skills", "What adverts often ask for 45, your first three 25, skills that are shown at work 20, how many you list 10."],
  ["Featured", "A link to your work 50, a piece of work with a name 30, work that shows the skills of the job 20."],
  ["Reading", "How soon the light finds your job 35, short sentences 20, short paragraphs 15, no unknown short forms 15, calm text 15."],
];

export default function HowItWorks() {
  return (
    <>
      <main id="content" tabIndex={-1} className="tone-blush">
        <Header />
        <div className="sheet-page">
          <h1>A model of a quick look.</h1>
          <p className="lead">Nobody was filmed for this. The light follows rules that researchers found when they watched people read. It shows where a hurried reader is likely to stop, not where one certain recruiter will.</p>

          <section>
            <h2>What the light knows</h2>
            <div>
              <dl>
                {RESEARCH.map(({ name, says, use, href }) => (
                  <div key={name}>
                    <dt>{use}</dt>
                    <dd>
                      {says} <a href={href}>{name}</a>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section>
            <h2>What we guessed</h2>
            <div>
              <p>The order of the parts and the time for each are our own estimate: a quarter for the headline, a bit more than a fifth for the job you have now, and the rest for your name, About, earlier jobs, school and skills.</p>
              <p>We also give job titles and names of tools some extra pull, because recruiters search for them. Real people look back and forth more than this light does.</p>
              <p>Which skills a job asks for is our own list too. When the advert in front of you says something else, trust the advert.</p>
            </div>
          </section>

          <section>
            <h2>How the scores are made</h2>
            <div>
              <p>Each part has 100 points. “Change these first” has the three changes with the most points to win. Points in the headline count twice as much there as points in Reading, because the headline is read first.</p>
              <dl>
                {SCORES.map(([name, points]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{points}</dd>
                  </div>
                ))}
              </dl>
              <p>A score cannot tell whether you are good at your job. It only tells whether a stranger can see it.</p>
            </div>
          </section>

          <section>
            <h2>LinkedIn’s limits</h2>
            <div>
              <p>
                Checked on {LIMITS.checked}. LinkedIn changes these numbers now and then, so we always write “about”: headline {LIMITS.headline} characters, of which {LIMITS.headlineInLists} show in lists. About {LIMITS.about.toLocaleString("en")}, of which {LIMITS.aboutPreview} show before “see more”. {LIMITS.jobText.toLocaleString("en")} for each job, and {LIMITS.skills} skills.
              </p>
              <ul>
                {LIMIT_SOURCES.map(({ name, says, href }) => (
                  <li key={name}>
                    <a href={href}>{name}</a>: {says}.
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section>
            <h2>What it cannot see</h2>
            <div>
              <p>Your photo, your banner, your posts and your recommendations are not in the text, so they have no score. LinkedIn’s PDF only has your top three skills. The word checks and the suggested texts only know English.</p>
            </div>
          </section>
        </div>
      </main>
      <Footer tone="olive" />
    </>
  );
}
