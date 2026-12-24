import { PDFDocument, StandardFonts } from "pdf-lib";

export type Draw = [text: string, x: number, y: number, size: number];

/** Makes a real PDF from positioned lines. */
export async function makePdf(pages: Draw[][], [width, height] = [595, 842]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const draws of pages) {
    const page = pdf.addPage([width, height]);
    for (const [text, x, y, size] of draws) page.drawText(text, { x, y: height - y, size, font });
  }
  return pdf.save();
}

/** What LinkedIn's "Save to PDF" makes for a student. Name and details are made up. */
export const STUDENT_PDF: Draw[] = [
  ["Contact", 17, 45.7, 11],
  ["rohan.mehta@example.com", 17, 58.5, 9.5],
  ["www.linkedin.com/in/rohan-", 17, 71.2, 9.5],
  ["mehta-example (LinkedIn)", 17, 81.7, 9.5],
  ["Top Skills", 17, 101.2, 11],
  ["Python", 17, 114, 9.5],
  ["Microsoft Excel", 17, 126.7, 9.5],
  ["Leadership", 17, 138.7, 9.5],
  ["Languages", 17, 159, 11],
  ["English (Full Professional)", 17, 171.7, 9.5],
  ["Gujarati (Native or Bilingual)", 17, 183.7, 9.5],
  ["Certifications", 17, 204, 11],
  ["Google Data Analytics", 17, 216.7, 9.5],
  ["Certificate", 17, 227.2, 9.5],
  ["Rohan Mehta", 187.1, 50.2, 24],
  ["Student at Sabarmati University | Aspiring Data Analyst | Passionate about Data |", 187.1, 67.5, 10.5],
  ["Python | SQL | Power BI", 187.1, 79.5, 10.5],
  ["Ahmedabad, Gujarat, India", 187.1, 93.7, 10.5],
  ["Summary", 187.1, 123, 14],
  ["I am a passionate and hardworking individual looking for opportunities in the field", 187.1, 140.2, 10.5],
  ["of data analytics. I love solving problems.", 187.1, 152.2, 10.5],
  ["Experience", 187.1, 181.5, 14],
  ["Riverbend Retail", 187.1, 202.5, 11],
  ["Data Analyst Intern", 187.1, 216.7, 10.5],
  ["January 2026 - June 2026 (6 months)", 187.1, 231, 10.5],
  ["Ahmedabad", 187.1, 244.5, 10.5],
  ["Worked on sales data. Made dashboards.", 187.1, 258.7, 10.5],
  ["Sabarmati University Coding Club", 187.1, 279, 11],
  ["Event Coordinator", 187.1, 292.5, 10.5],
  ["August 2024 - May 2025 (10 months)", 187.1, 306.7, 10.5],
  ["Education", 187.1, 336, 14],
  ["Sabarmati University", 187.1, 353.2, 10.5],
  ["Bachelor of Science - BS, Statistics · (2023 - 2026)", 187.1, 367.5, 10.5],
];
