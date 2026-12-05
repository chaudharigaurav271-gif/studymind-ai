import { NextRequest, NextResponse } from "next/server";
import {
  ExtractionError,
  extractDocxFromBuffer,
  extractPdfFromBuffer,
  extractPptxFromBuffer,
  extractYouTubeFromUrl,
} from "@/lib/server/extractDocument";
import { formatFileSize, validateStudyDocumentFile } from "@/lib/pdfUpload";
import { ExtractedDocument } from "@/types/study";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const fileEntry = formData.get("file");
      const subjectEntry = formData.get("subject");
      const subject =
        typeof subjectEntry === "string" && subjectEntry.trim()
          ? subjectEntry.trim()
          : "General Studies";

      if (!(fileEntry instanceof File)) {
        return NextResponse.json(
          { error: "No file was uploaded.", code: "MISSING_FILE" },
          { status: 400 }
        );
      }

      const validation = validateStudyDocumentFile({
        name: fileEntry.name,
        type: fileEntry.type,
        size: fileEntry.size,
      });

      if (!validation.valid || !validation.sourceType) {
        return NextResponse.json(
          {
            error: validation.error ?? "Unsupported file format.",
            code: "INVALID_FILE",
          },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await fileEntry.arrayBuffer());
      let extracted;

      if (validation.sourceType === "pdf") {
        extracted = await extractPdfFromBuffer(buffer);
      } else if (validation.sourceType === "docx") {
        extracted = await extractDocxFromBuffer(buffer);
      } else {
        extracted = await extractPptxFromBuffer(buffer);
      }

      const document: ExtractedDocument = {
        id: `doc-${Date.now()}`,
        title: fileEntry.name.replace(/\.[^/.]+$/, ""),
        sourceType: validation.sourceType,
        subject,
        fileName: fileEntry.name,
        fileSize: formatFileSize(fileEntry.size),
        sizeBytes: fileEntry.size,
        extractedText: extracted.extractedText,
        pages: extracted.pages,
        pageCount: extracted.pageCount,
        wordCount: extracted.wordCount,
        extractedAt: new Date().toISOString(),
        isSample: false,
      };

      return NextResponse.json({ document });
    }

    // JSON payload for YouTube URL or Pasted Text
    const body = (await req.json()) as {
      mode?: "youtube" | "text";
      url?: string;
      title?: string;
      text?: string;
      subject?: string;
    };

    const subject = body.subject?.trim() || "General Studies";

    if (body.mode === "youtube") {
      if (!body.url?.trim()) {
        return NextResponse.json(
          { error: "Please provide a YouTube URL.", code: "MISSING_URL" },
          { status: 400 }
        );
      }

      const extracted = await extractYouTubeFromUrl(body.url);
      const document: ExtractedDocument = {
        id: `doc-${Date.now()}`,
        title: body.title?.trim() || extracted.detectedTitle || "YouTube Lecture",
        sourceType: "youtube",
        subject,
        url: body.url.trim(),
        extractedText: extracted.extractedText,
        pages: extracted.pages,
        pageCount: extracted.pageCount,
        wordCount: extracted.wordCount,
        extractedAt: new Date().toISOString(),
        isSample: false,
      };

      return NextResponse.json({ document });
    }

    if (body.mode === "text") {
      const cleaned = (body.text ?? "").trim();
      if (cleaned.length < 30) {
        return NextResponse.json(
          {
            error: "Please paste at least 30 characters of study material.",
            code: "TEXT_TOO_SHORT",
          },
          { status: 400 }
        );
      }

      const words = cleaned.split(/\s+/).filter(Boolean).length;
      const document: ExtractedDocument = {
        id: `doc-${Date.now()}`,
        title: body.title?.trim() || "Pasted Study Notes",
        sourceType: "text",
        subject,
        extractedText: cleaned,
        pages: [{ pageNumber: 1, text: cleaned }],
        pageCount: 1,
        wordCount: words,
        extractedAt: new Date().toISOString(),
        isSample: false,
      };

      return NextResponse.json({ document });
    }

    return NextResponse.json(
      { error: "Invalid extraction request.", code: "INVALID_REQUEST" },
      { status: 400 }
    );
  } catch (err) {
    if (err instanceof ExtractionError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }

    console.error("Extraction API error:", err instanceof Error ? err.message : err);
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON payload.", code: "INVALID_JSON" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        error: "An unexpected error occurred while extracting document text.",
        code: "INTERNAL_EXTRACTION_ERROR",
      },
      { status: 500 }
    );
  }
}
