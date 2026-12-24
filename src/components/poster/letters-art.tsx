import { frameOf, setRow, type Row } from "@/lib/motion/letters";

interface Props {
  id: string;
  rows: Row[];
  /** The box it is drawn for before the engine knows the real one. */
  width: number;
  height: number;
}

/** "seen" and "unseen" as one still picture. It is in the page from the first moment, also without JavaScript. */
export function LettersArt({ id, rows, width, height }: Props) {
  const frame = frameOf(rows, width, height);
  const { x, y, r } = frame.home;
  const paths = rows.flatMap((row, index) => setRow(row, row.letters.map(() => row.weight), frame, frame.lines[index], width).map(({ d }) => d));
  return (
    <svg className={`letters letters-${id}`} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={`light-${id}`}>
          <ellipse data-light cx={x} cy={y} rx={r} ry={r} />
        </clipPath>
      </defs>
      <g fill="var(--ink)">
        <g id={`ink-${id}`}>
          {paths.map((d, index) => (
            <path key={index} d={d} data-letter />
          ))}
        </g>
      </g>
      <ellipse data-light cx={x} cy={y} rx={r} ry={r} fill="var(--ink)" />
      <g clipPath={`url(#light-${id})`}>
        <use href={`#ink-${id}`} fill="var(--ground)" />
      </g>
    </svg>
  );
}
