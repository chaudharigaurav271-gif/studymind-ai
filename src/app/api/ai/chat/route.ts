import { NextRequest, NextResponse } from "next/server";
import {
  generateStructuredJson,
  truncateDocumentForPrompt,
} from "@/lib/server/gemini";
import { handleAiRouteError } from "@/lib/server/apiResponse";
import { ExtractedPage } from "@/types/study";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ChatResponsePayload {
  answer: string;
  citedPages: number[];
  isSupportedByDocument: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      question?: string;
      documentTitle?: string;
      pages?: ExtractedPage[];
      history?: { role: "user" | "assistant"; content: string }[];
    };

    const question = (body.question?.trim() ?? "").slice(0, 2000);
    const pages = Array.isArray(body.pages) ? body.pages : [];

    if (!question) {
      return NextResponse.json(
        { error: "Please enter a question.", code: "MISSING_QUESTION" },
        { status: 400 }
      );
    }

    if (pages.length === 0) {
      return NextResponse.json(
        {
          error:
            "No extracted document pages were provided. Please upload study material first.",
          code: "MISSING_DOCUMENT",
        },
        { status: 400 }
      );
    }

    const formattedPages = pages
      .map((p) => `[Page ${p.pageNumber}]\n${p.text}`)
      .join("\n\n");
    const { excerpt } = truncateDocumentForPrompt(formattedPages, 46000);

    const recentHistory = (body.history ?? [])
      .slice(-6)
      .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.content}`)
      .join("\n");

    const schema = {
      type: "object",
      properties: {
        answer: { type: "string" },
        citedPages: {
          type: "array",
          items: { type: "integer" },
        },
        isSupportedByDocument: { type: "boolean" },
      },
      required: ["answer", "citedPages", "isSupportedByDocument"],
    };

    const result = await generateStructuredJson<ChatResponsePayload>({
      systemInstruction:
        "You are STUDYMIND AI Study Chatbot. Answer student questions strictly and ONLY using the provided document pages. Use simple, friendly college-level English. Always include exact page numbers in citedPages for where the answer appears. If the document does NOT contain enough information to answer the question, set isSupportedByDocument to false, leave citedPages empty, and clearly state that the uploaded material does not cover that topic.",
      prompt: `Document: "${body.documentTitle || "Uploaded Study Material"}"

DOCUMENT CONTENT:
${excerpt}

${recentHistory ? `CONVERSATION SO FAR:\n${recentHistory}\n\n` : ""}STUDENT QUESTION:
${question}`,
      schema,
    });

    const validPageNumbers = new Set(pages.map((p) => p.pageNumber));
    const citedPages = Array.from(
      new Set(
        (result.citedPages ?? []).filter((num) => validPageNumbers.has(num))
      )
    ).sort((a, b) => a - b);

    return NextResponse.json({
      answer: result.answer,
      citedPages,
      unsupportedNotice: !result.isSupportedByDocument,
    });
  } catch (err) {
    return handleAiRouteError(err, "chat");
  }
}
