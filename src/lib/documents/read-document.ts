import { layoutPage, type Fragment, type TextLine } from "./layout";

export { endsEarly, type TextLine } from "./layout";

/** A file or a pasted text, as lines in the order a person would read them. */
export interface ReadDocument {
  kind: "pdf" | "text";
  text: string;
  lines: TextLine[];
  links: string[];
}

export type DocumentErrorKind = "unsupported" | "word" | "password" | "empty" | "broken" | "too-large";

const ERROR_MESSAGES: Record<DocumentErrorKind, string> = {
  unsupported: "This kind of file cannot be read here. Use the PDF that LinkedIn makes, or paste your text.",
  word: "This is a Word file. Eyeline reads the PDF that LinkedIn makes. You can also copy the text out of Word and paste it.",
  password: "This PDF is locked with a password. LinkedIn's own PDF has none, so download it again or paste your text.",
  empty: "There is no text in this file. If it is a photo or a scan, use the PDF that LinkedIn makes, or paste your text.",
  broken: "This file could not be opened. It may be damaged. Download it from LinkedIn again, or paste your text.",
  "too-large": "This file is larger than 15 MB. A profile from LinkedIn is much smaller, so please check that it is the right one.",
};

export class DocumentError extends Error {
  constructor(readonly kind: DocumentErrorKind) {
    super(ERROR_MESSAGES[kind]);
    this.name = "DocumentError";
  }
}

const MAX_BYTES = 15 * 1024 * 1024;
const LIGATURES: Record<string, string> = { ﬀ: "ff", ﬁ: "fi", ﬂ: "fl", ﬃ: "ffi", ﬄ: "ffl" };

export function cleanText(text: string): string {
  return text
    .replace(/[ﬀﬁﬂﬃﬄ]/g, (letter) => LIGATURES[letter])
    .replace(/[\u00a0\u2000-\u200a\u202f]/g, " ")
    .replace(/[\u00ad\u200b\u200c\ufeff]/g, "")
    // Bullet symbols from Word and icon fonts all become one ordinary bullet.
    .replace(/[\uf0b7\uf0a7\uf0d8\u25aa\u25cf\u25e6\u2023\u2219\u25ab\u25a0\u27a2\u2756]/g, "•");
}

/** Lines of plain text. An empty line leaves a gap in "y", so the reader still sees where a new part begins. */
export function readPlainText(text: string): ReadDocument {
  const cleaned = cleanText(text).replace(/\r\n?/g, "\n");
  if (!cleaned.trim()) throw new DocumentError("empty");
  const lines = cleaned
    .split("\n")
    .map((line, index): TextLine => ({ text: line.trim(), page: 1, x: 0, y: index, right: 0, size: 11, column: 0 }))
    .filter((line) => line.text);
  return { kind: "text", text: cleaned.trim(), lines, links: cleaned.match(/https?:\/\/[^\s)>\]]+/g) ?? [] };
}

type PdfJs = typeof import("pdfjs-dist");

export async function readPdf(pdfjs: PdfJs, data: Uint8Array): Promise<ReadDocument> {
  const task = pdfjs.getDocument({ data, useSystemFonts: true });
  let pdf: Awaited<typeof task.promise>;
  try {
    pdf = await task.promise;
  } catch (error) {
    throw new DocumentError((error as Error)?.name === "PasswordException" ? "password" : "broken");
  }

  const lines: TextLine[] = [];
  const links = new Set<string>();
  try {
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const [left, , right, top] = page.getViewport({ scale: 1 }).viewBox;
      const [content, annotations] = await Promise.all([page.getTextContent(), page.getAnnotations()]);
      for (const annotation of annotations) if (typeof annotation.url === "string") links.add(annotation.url);
      const fragments: Fragment[] = [];
      for (const item of content.items) {
        if (!("str" in item) || !item.str) continue;
        const [, , c, d, x, y] = item.transform as number[];
        fragments.push({ text: cleanText(item.str), x: x - left, y: top - y, width: item.width, size: Math.hypot(c, d) || item.height || 10 });
      }
      lines.push(...layoutPage(fragments, number, right - left).lines);
      page.cleanup();
    }
  } finally {
    await task.destroy();
  }

  const text = lines.map((line) => line.text).join("\n");
  if (text.replace(/\s/g, "").length < 20) throw new DocumentError("empty");
  return { kind: "pdf", text, lines, links: [...links] };
}

interface PdfReader {
  pdfjs: PdfJs;
  /** Rejects when its second half cannot be loaded, for example because the connection is gone. */
  failed: Promise<never>;
}

let reader: Promise<PdfReader> | null = null;

/** Loads the PDF reader. Called as soon as somebody looks for a file, so that the file opens at once. */
export function prepareForPdf(): Promise<PdfReader> {
  // After a failure the next file starts again from the beginning.
  const forget = () => (reader = null);
  if (!reader) {
    reader = import("pdfjs-dist").then((pdfjs) => {
      const port = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
      pdfjs.GlobalWorkerOptions.workerPort = port;
      const failed = new Promise<never>((_, reject) => port.addEventListener("error", reject, { once: true }));
      failed.catch(forget);
      return { pdfjs, failed };
    });
    reader.catch(forget);
  }
  return reader;
}

/** Reads a PDF or a text file entirely inside the browser. The file is never uploaded. */
export async function readDocument(file: File): Promise<ReadDocument> {
  if (file.size > MAX_BYTES) throw new DocumentError("too-large");
  const name = file.name.toLowerCase();
  const data = new Uint8Array(await file.arrayBuffer());
  const isPdf = data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46;
  if (isPdf) {
    const { pdfjs, failed } = await prepareForPdf();
    return Promise.race([readPdf(pdfjs, data), failed]);
  }
  if (/\.docx?$/.test(name)) throw new DocumentError("word");
  if (/\.(txt|md|text)$/.test(name) || file.type.startsWith("text/")) return readPlainText(new TextDecoder().decode(data));
  throw new DocumentError(name.endsWith(".pdf") ? "broken" : "unsupported");
}
