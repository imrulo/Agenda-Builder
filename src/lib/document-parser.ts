import mammoth from "mammoth";

const TEXT_EXTENSIONS = [".txt", ".md", ".markdown", ".csv", ".json"];
const DOCX_EXTENSIONS = [".docx"];
const PDF_EXTENSIONS = [".pdf"];

function getExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : "";
}

async function parseTextFile(file: File): Promise<string> {
  return file.text();
}

async function parseDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

async function parsePdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    pages.push(text);
  }

  return pages.join("\n\n");
}

export async function extractTextFromFile(file: File): Promise<string> {
  const ext = getExtension(file.name);

  if (TEXT_EXTENSIONS.includes(ext)) {
    return parseTextFile(file);
  }
  if (DOCX_EXTENSIONS.includes(ext)) {
    return parseDocx(file);
  }
  if (PDF_EXTENSIONS.includes(ext)) {
    return parsePdf(file);
  }

  try {
    return await parseTextFile(file);
  } catch {
    throw new Error(
      `Unsupported file type "${ext || "unknown"}". Try .txt, .md, .docx, or .pdf.`
    );
  }
}

export const ACCEPTED_FILE_TYPES =
  ".txt,.md,.markdown,.docx,.pdf,.csv,.json";
