import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { frameOf, setRow, WIDE_ROWS } from "@/lib/motion/letters";

export const alt = "The words “seen” in very heavy letters and “unseen” in very thin ones, with a round light between them. See your LinkedIn profile the way a recruiter’s eyes do.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Read when the file loads, so that the picture is made once during the build and not for every visitor.
const fontOf = (name: string) => readFileSync(join(process.cwd(), "src/app/fonts", name));
const heavy = fontOf("share-heavy.ttf");
const light = fontOf("share-light.ttf");

const INK = "#3f4019";
const GROUND = "#f6c9cf";
const ART = { width: 1104, height: 432 };

/** The first screen as a still picture, with the light on its way through the thin word. */
export default function OpengraphImage() {
  const frame = frameOf(WIDE_ROWS, ART.width, ART.height);
  const weights = WIDE_ROWS.map((row, line) => row.letters.map((_, index) => (line === 1 ? [160, 420, 800, 560, 190, 100][index] : row.weight)));
  const rows = WIDE_ROWS.map((row, index) => setRow(row, weights[index], frame, frame.lines[index], ART.width));
  const letters = rows.flat().map(({ d }) => d);
  const { r } = frame.home;
  const spot = { x: rows[1][2].x, y: frame.lines[1] - r };
  const circle = `M${spot.x - r} ${spot.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: GROUND, color: INK, fontFamily: "Anek" }}>
      <svg width={ART.width} height={ART.height} viewBox={`0 0 ${ART.width} ${ART.height}`} style={{ position: "absolute", left: 48, top: 44 }}>
        <defs>
          <clipPath id="light">
            <path d={circle} />
          </clipPath>
        </defs>
        {letters.map((d, index) => (
          <path key={index} d={d} fill={INK} />
        ))}
        <path d={circle} fill={INK} />
        <g clipPath="url(#light)">
          {letters.map((d, index) => (
            <path key={index} d={d} fill={GROUND} />
          ))}
        </g>
      </svg>
      <div style={{ position: "absolute", left: 48, right: 48, bottom: 40, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 44, lineHeight: 1.05, letterSpacing: "-0.012em" }}>
          <span style={{ fontWeight: 700 }}>See your LinkedIn profile</span>
          <span style={{ fontWeight: 300 }}>the way a recruiter’s eyes do.</span>
        </div>
        <span style={{ fontWeight: 700, fontSize: 32 }}>Eyeline</span>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Anek", data: heavy, weight: 700 },
        { name: "Anek", data: light, weight: 300 },
      ],
    },
  );
}
