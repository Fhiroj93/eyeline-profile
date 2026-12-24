import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { readPdf, type ReadDocument } from "@/lib/documents/read-document";
import { makePdf, type Draw } from "./student-pdf";

export { STUDENT_PDF, type Draw } from "./student-pdf";

/** Makes a PDF and reads it back, so the tests go the same way as a visitor's file. */
export const readTestPdf = async (pages: Draw[][], size?: [number, number]): Promise<ReadDocument> => readPdf(pdfjs as never, await makePdf(pages, size));
