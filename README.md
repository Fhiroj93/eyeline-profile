# Eyeline

See your LinkedIn profile the way a recruiter's eyes do. A light moves over your own words for 7.4 seconds. What it touches gets heavy, the rest stays thin. Then you see what to change, and why.

| Light | Dark |
| --- | --- |
| ![The first screen: the word seen in very heavy letters, the word unseen in very thin ones, and a round light](docs/light.png) | ![The same screen in the dark theme, while the light reads the thin word](docs/dark.png) |

**Try it:** https://eyeline-profile.vercel.app (free, no account, your text stays on your device)

Not affiliated with LinkedIn. Eyeline never opens LinkedIn and never asks for your login. You bring the text yourself.

## What it does

- Reads the PDF that LinkedIn makes ("Save to PDF"), a whole profile page that you copy and paste, or single parts.
- Plays the first look: where the light rests, for how long, and what a stranger knows after three seconds. You can move through the time by hand.
- Checks six parts for the job you want: headline, About, experience, skills, Featured, and how easy the text is to read. Each note quotes your own words and gives a reason.
- Builds a better headline from pieces that you can move, and a draft for About. Both only use facts from your text. Where a fact is missing there is a gap that you fill.
- Shows which skills are proven in your text, which are only words in a list, and which ones adverts ask for.
- Suggests three small projects for your role and what to pin in Featured.
- With your own API key (Google Gemini, OpenAI, Anthropic or any compatible server) a model writes other headlines and another About. Versions with facts that are not in your text are thrown away. Everything else works without a key.

## How it works

Everything runs in the browser. There is no server code.

1. `src/lib/documents` turns the PDF into lines, and `src/lib/profile` finds the parts, jobs, schools and dates.
2. `src/lib/gaze` gives every word a pull and lays a path of rests through the page. Long words, numbers, job titles and the start of a line pull more. The rules come from published reading research, listed with links in `src/data/research.ts`.
3. `src/lib/review` runs the checks, and `src/lib/suggest` writes the headline and About.
4. `src/lib/motion` moves the light. It is a round window onto a second copy of the words in the other colours.

**It is a model, not a recording.** Nobody was filmed. The order of the parts and the time for each are our own estimate, and the site says so. The page [How it works](https://eyeline-profile.vercel.app/how-it-works) has the sources, the scores and LinkedIn's text limits with the date we checked them.

## Privacy

Your text is never uploaded, there are no cookies and no analytics. It stays in the open tab and is gone when you close it. If you connect an AI, the browser talks straight to that provider, without your name, e-mail address and links. The details are on the [privacy page](https://eyeline-profile.vercel.app/privacy).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/Fhiroj93/eyeline-profile.git
cd eyeline-profile
corepack enable        # makes pnpm available
pnpm install
pnpm dev               # open http://localhost:3000
```

There are no environment variables to set. Before you send a change, run `pnpm check` (lint, types, unit tests, build). The browser tests run with `pnpm build` and then `pnpm e2e`.

## Put up your own copy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Fhiroj93/eyeline-profile)

The name, the links and the address are in `src/config/site.ts`.

## Where things are

```
src/app             pages, styles, fonts, social image
src/components      first screen, studio, form, report
src/data            limits, research, roles, skills, empty words
src/lib/documents   reads PDF files and pasted text
src/lib/profile     finds jobs, schools, dates and skills
src/lib/gaze        the path of the light
src/lib/review      the checks and the scores
src/lib/suggest     headline and About from your own facts
src/lib/motion      letters, light, lids
src/lib/ai          talks to the AI providers, with your key
src/lib/assistant   the two AI actions, and the check for invented facts
tests               unit tests
e2e                 four browser tests
```

## Good first contributions

- A role that is missing, in `src/data/roles`. One block with titles, skills, example lines and project ideas.
- An empty phrase that you are tired of, with a reason, in `src/data/empty-words.ts`.
- A PDF that was read wrongly. Open an issue with the lines around the mistake. Please change names first.
- Anything from the [roadmap](ROADMAP.md).

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to send a change.

## Licence and author

[MIT](LICENSE). The typeface is [Anek Latin](https://github.com/EkType/Anek), free under the [SIL Open Font License](src/app/fonts/OFL.txt).

Made by [Fhiroj Shaik](https://github.com/Fhiroj93): [free AI courses](https://learn-with-fhiroj-courses.netlify.app/), [YouTube](https://www.youtube.com/@lwf_123f), [Instagram](https://www.instagram.com/learn.with.fhiroj/), [email](mailto:fhirojshaik231@gmail.com).
