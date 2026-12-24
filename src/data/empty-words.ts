/**
 * Words that take up space and say nothing. One line each: spellings, separated by "/" | why.
 * Add yours: any spelling works, capitals do not matter. The longest match wins.
 */
const LIST = `
passionate about/passionate/passion for/my passion | You cannot be the judge of this. Name what you made instead.
aspiring/wannabe/budding | It says you are not there yet. Say what you do today: study, build, practise.
enthusiast/enthusiastic | Everyone is. What did you do because of it?
motivated/highly motivated/self motivated/self-motivated/self starter/self-starter | A project nobody asked you to do proves it.
hardworking/hard working/hard-working/hard worker | Everyone writes this, so nobody believes it.
dedicated/committed/sincere/honest/punctual | People expect it. It is not a reason to choose you.
dynamic/energetic/vibrant | It has no meaning a reader could check.
results driven/results-driven/result oriented/result-oriented/results oriented/results-oriented/goal oriented/goal-oriented | Give one result. Then nobody needs this word.
team player/good team player | Name a team and what you did for it.
quick learner/fast learner/eager to learn/willing to learn/always learning/lifelong learner/continuous learner | Say what you learned last, and what you built with it.
detail oriented/detail-oriented/attention to detail/eye for detail | A clean profile shows it.
excellent communication skills/good communication skills/strong communication skills/great communicator/good communicator | Say where: a talk, a weekly call, a guide you wrote.
problem solver/problem solving/problem-solving/love solving problems/love to solve problems/solving problems/solving complex problems/solving real world problems/solving real-world problems | Which problem? Name one.
think outside the box/thinking outside the box/out of the box | The phrase is inside the box by now.
go getter/go-getter/hustler/extra mile | It is a slogan. Use the space for a fact.
strategic thinker/visionary/thought leader/guru/ninja/rockstar/wizard/evangelist | A title others may give you. From yourself it sounds loud.
innovative/cutting edge/cutting-edge/state of the art/state-of-the-art/world class/world-class | Say what is new about it.
proven track record/track record | A track record is a list of results. Show two.
leveraging/leverage/synergy/synergies/holistic | A plain word is stronger: use, together, whole.
looking for opportunities/seeking opportunities/open to opportunities/seeking new opportunities/looking for new opportunities/actively seeking opportunities/actively looking for opportunities/actively looking for/actively seeking | Say which job, where and from when.
make an impact/making an impact/make a difference/making a difference/impactful | Which difference? For whom?
tech savvy/tech-savvy/tech enthusiast/tech geek | Name three tools you use.
positive attitude/good attitude/optimistic | Pleasant, but it does not help anyone choose you.
various/several/etc/and many more/and more | Which ones? Name the two that matter most.
`;

export interface EmptyWord {
  /** As it is written in the visitor's text. */
  text: string;
  why: string;
  index: number;
}

const ENTRIES = LIST.trim()
  .split("\n")
  .flatMap((line) => {
    const [spellings, why] = line.split("|").map((part) => part.trim());
    return spellings.split("/").map((words) => ({ words, why }));
  });

const REASONS = new Map(ENTRIES.map(({ words, why }) => [words, why]));
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERN = new RegExp(`(?<![\\p{L}\\d-])(?:${[...REASONS.keys()].sort((a, b) => b.length - a.length).map(escape).join("|")})(?![\\p{L}\\d-])`, "giu");

export function findEmptyWords(text: string): EmptyWord[] {
  return [...text.matchAll(PATTERN)].map((match) => ({ text: match[0], why: REASONS.get(match[0].toLowerCase()) ?? "", index: match.index }));
}
