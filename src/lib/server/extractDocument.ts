import JSZip from "jszip";
import mammoth from "mammoth";
import { extractText, getDocumentProxy, inspectPages } from "unpdf";
import type { ExtractedPage } from "../../types/study";

export class ExtractionError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status = 422) {
    super(message);
    this.name = "ExtractionError";
    this.code = code;
    this.status = status;
  }
}

export interface DocumentExtractionOutput {
  pages: ExtractedPage[];
  extractedText: string;
  pageCount: number;
  wordCount: number;
  detectedTitle?: string;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function cleanWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractPdfFromBuffer(
  buffer: Buffer
): Promise<DocumentExtractionOutput> {
  if (!buffer || buffer.length === 0) {
    throw new ExtractionError(
      "The uploaded PDF file is empty (0 bytes).",
      "EMPTY_PDF",
      400
    );
  }

  // Basic PDF header check (allow small leading whitespace/BOM before %PDF-)
  const headerSnippet = buffer.subarray(0, 1024).toString("latin1");
  if (!headerSnippet.includes("%PDF-")) {
    throw new ExtractionError(
      "This file does not have a valid PDF signature (%PDF-). It may be corrupted or not a real PDF.",
      "CORRUPTED_PDF",
      422
    );
  }

  let totalPages = 0;
  let rawPageTexts: string[] = [];
  let pageInspections: { textLength: number; imageCount: number; imageCoverage: number }[] =
    [];

  try {
    const uint8 = new Uint8Array(buffer);
    const pdfProxy = await getDocumentProxy(uint8);

    const extracted = await extractText(pdfProxy, { mergePages: false });
    totalPages = extracted.totalPages;
    rawPageTexts = Array.isArray(extracted.text)
      ? extracted.text
      : [String(extracted.text ?? "")];

    try {
      const inspected = await inspectPages(pdfProxy);
      pageInspections = inspected.pages;
    } catch {
      // Optional scan inspection fallback if image decoders are not needed
      pageInspections = [];
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("password")) {
      throw new ExtractionError(
        "This PDF is password-protected. Please unlock it before uploading.",
        "ENCRYPTED_PDF",
        422
      );
    }
    throw new ExtractionError(
      "Could not parse this PDF file. It appears to be corrupted or uses an unsupported PDF structure.",
      "CORRUPTED_PDF",
      422
    );
  }

  if (totalPages === 0) {
    throw new ExtractionError(
      "This PDF contains 0 pages and has no readable content.",
      "EMPTY_PDF",
      422
    );
  }

  const pages: ExtractedPage[] = rawPageTexts.map((txt, index) => ({
    pageNumber: index + 1,
    text: cleanWhitespace(txt),
  }));

  const nonWhitespaceChars = pages
    .map((p) => p.text.replace(/\s+/g, ""))
    .join("").length;

  const hasHighImageCoverage =
    pageInspections.length > 0 &&
    pageInspections.some((p) => p.imageCount > 0 && p.imageCoverage >= 0.25);

  if (nonWhitespaceChars < 20 || (nonWhitespaceChars < 40 && hasHighImageCoverage)) {
    throw new ExtractionError(
      "This PDF appears to be scanned or image-based (no selectable text was found). OCR is not supported yet — please upload a text-based PDF, DOCX, PPTX, or paste your text directly.",
      "SCANNED_PDF_OCR_UNSUPPORTED",
      422
    );
  }

  const combinedText = pages
    .filter((p) => p.text.length > 0)
    .map((p) => `[Page ${p.pageNumber}]\n${p.text}`)
    .join("\n\n");

  return {
    pages,
    extractedText: combinedText,
    pageCount: totalPages,
    wordCount: countWords(combinedText),
  };
}

export async function extractDocxFromBuffer(
  buffer: Buffer
): Promise<DocumentExtractionOutput> {
  if (!buffer || buffer.length === 0) {
    throw new ExtractionError(
      "The uploaded DOCX file is empty (0 bytes).",
      "EMPTY_DOCUMENT",
      400
    );
  }

  try {
    const result = await mammoth.extractRawText({ buffer });
    const cleaned = cleanWhitespace(result.value ?? "");

    if (cleaned.replace(/\s+/g, "").length < 10) {
      throw new ExtractionError(
        "No readable text was found inside this Word document.",
        "EMPTY_DOCUMENT",
        422
      );
    }

    return {
      pages: [{ pageNumber: 1, text: cleaned }],
      extractedText: cleaned,
      pageCount: 1,
      wordCount: countWords(cleaned),
    };
  } catch (err) {
    if (err instanceof ExtractionError) throw err;
    throw new ExtractionError(
      "Could not read this DOCX file. Please verify it is a valid .docx document.",
      "CORRUPTED_DOCX",
      422
    );
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
}

export async function extractPptxFromBuffer(
  buffer: Buffer
): Promise<DocumentExtractionOutput> {
  if (!buffer || buffer.length === 0) {
    throw new ExtractionError(
      "The uploaded PPTX file is empty (0 bytes).",
      "EMPTY_DOCUMENT",
      400
    );
  }

  try {
    const zip = await JSZip.loadAsync(buffer);
    const slidePaths = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        return numA - numB;
      });

    if (slidePaths.length === 0) {
      throw new ExtractionError(
        "No slides were found inside this PowerPoint file.",
        "EMPTY_DOCUMENT",
        422
      );
    }

    const pages: ExtractedPage[] = [];
    const maxSlides = Math.min(slidePaths.length, 250);

    for (let i = 0; i < maxSlides; i++) {
      const xml = await zip.files[slidePaths[i]].async("text");
      const matches = [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)];
      const slideText = cleanWhitespace(
        matches.map((m) => decodeXmlEntities(m[1])).join(" ")
      );

      pages.push({
        pageNumber: i + 1,
        text: slideText,
      });
    }

    const nonEmptyPages = pages.filter((p) => p.text.length > 0);
    if (nonEmptyPages.length === 0) {
      throw new ExtractionError(
        "This PowerPoint presentation contains no readable text across its slides.",
        "EMPTY_DOCUMENT",
        422
      );
    }

    const combined = nonEmptyPages
      .map((p) => `[Slide ${p.pageNumber}]\n${p.text}`)
      .join("\n\n");

    return {
      pages: nonEmptyPages,
      extractedText: combined,
      pageCount: slidePaths.length,
      wordCount: countWords(combined),
    };
  } catch (err) {
    if (err instanceof ExtractionError) throw err;
    throw new ExtractionError(
      "Could not read this PPTX file. Please verify it is a valid .pptx presentation.",
      "CORRUPTED_PPTX",
      422
    );
  }
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    let candidateId: string | null = null;

    if (host === "youtu.be" || host === "www.youtu.be") {
      candidateId = parsed.pathname.replace(/^\/+/, "").split("/")[0]?.trim() || null;
    } else if (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      if (parsed.pathname.startsWith("/shorts/") || parsed.pathname.startsWith("/embed/")) {
        candidateId = parsed.pathname.split("/")[2]?.trim() || null;
      } else {
        candidateId = parsed.searchParams.get("v")?.trim() || null;
      }
    }

    if (!candidateId || !/^[a-zA-Z0-9_-]{6,20}$/.test(candidateId)) {
      return null;
    }
    return candidateId;
  } catch {
    return null;
  }
}

function isAllowedCaptionTrackUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "www.youtube.com" ||
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host.endsWith(".googlevideo.com")
    );
  } catch {
    return false;
  }
}

export async function extractYouTubeFromUrl(
  rawUrl: string
): Promise<DocumentExtractionOutput> {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) {
    throw new ExtractionError(
      "Please enter a valid YouTube URL (e.g., https://www.youtube.com/watch?v=... or https://youtu.be/...).",
      "INVALID_YOUTUBE_URL",
      400
    );
  }

  let title: string | undefined;
  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (oembedRes.ok) {
      const oembedData = (await oembedRes.json()) as { title?: string };
      title = oembedData.title;
    }
  } catch {
    // Ignore oEmbed failure; continue attempting captions
  }

  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!watchRes.ok) {
      throw new Error(`HTTP ${watchRes.status}`);
    }

    const html = await watchRes.text();
    const captionMatch = html.match(/"captionTracks":(\[[\s\S]*?\])/);
    if (!captionMatch) {
      throw new ExtractionError(
        "No public captions or transcript were found for this YouTube video. Please paste the lecture transcript into the Text Input tab instead.",
        "YOUTUBE_CAPTIONS_UNAVAILABLE",
        422
      );
    }

    const tracks = JSON.parse(captionMatch[1]) as {
      baseUrl?: string;
      languageCode?: string;
    }[];
    const preferredTrack =
      tracks.find((t) => t.languageCode?.startsWith("en")) ?? tracks[0];

    if (!preferredTrack?.baseUrl || !isAllowedCaptionTrackUrl(preferredTrack.baseUrl)) {
      throw new ExtractionError(
        "No usable caption track was found for this YouTube video. Please paste the transcript into the Text Input tab.",
        "YOUTUBE_CAPTIONS_UNAVAILABLE",
        422
      );
    }

    const captionRes = await fetch(preferredTrack.baseUrl, {
      signal: AbortSignal.timeout(8000),
    });
    if (!captionRes.ok) {
      throw new ExtractionError(
        "Could not download captions for this YouTube video. Please paste the transcript text instead.",
        "YOUTUBE_CAPTIONS_UNAVAILABLE",
        422
      );
    }

    const captionXml = await captionRes.text();
    const segments = [...captionXml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)];
    const transcript = cleanWhitespace(
      segments.map((m) => decodeXmlEntities(m[1]).replace(/\n/g, " ")).join(" ")
    );

    if (transcript.length < 30) {
      throw new ExtractionError(
        "The downloaded YouTube transcript was empty. Please paste the lecture text directly.",
        "YOUTUBE_CAPTIONS_UNAVAILABLE",
        422
      );
    }

    return {
      pages: [{ pageNumber: 1, text: transcript }],
      extractedText: transcript,
      pageCount: 1,
      wordCount: countWords(transcript),
      detectedTitle: title,
    };
  } catch (err) {
    if (err instanceof ExtractionError) throw err;
    throw new ExtractionError(
      "Could not fetch captions for this YouTube URL (the video may lack public captions or network access is restricted). Please paste the transcript in the Paste Text tab.",
      "YOUTUBE_CAPTIONS_UNAVAILABLE",
      422
    );
  }
}
