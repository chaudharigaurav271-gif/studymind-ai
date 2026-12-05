import { NextRequest, NextResponse } from "next/server";
import {
  generateStructuredJson,
  truncateDocumentForPrompt,
} from "@/lib/server/gemini";
import { handleAiRouteError } from "@/lib/server/apiResponse";

export const runtime = "nodejs";
export const maxDuration = 60;

interface GeneratedNotesPayload {
  title: string;
  simpleExplanation: string;
  summary: string;
  definitions: { term: string; definition: string; tag: string }[];
  keyPoints: { title: string; detail: string }[];
  examples: { title: string; scenario: string; takeaway: string }[];
  examQuestions: { question: string; answerHint: string }[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      documentText?: string;
      title?: string;
      subject?: string;
    };

    const documentText = body.documentText?.trim() ?? "";
    if (documentText.length < 30) {
      return NextResponse.json(
        {
          error: "Not enough extracted text to generate smart notes.",
          code: "INSUFFICIENT_CONTENT",
        },
        { status: 400 }
      );
    }

    const { excerpt, wasTruncated } = truncateDocumentForPrompt(documentText);
    const docTitle = body.title?.trim() || "Uploaded Study Material";
    const subject = body.subject?.trim() || "General Studies";

    const schema = {
      type: "object",
      properties: {
        title: { type: "string" },
        simpleExplanation: { type: "string" },
        summary: { type: "string" },
        definitions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              term: { type: "string" },
              definition: { type: "string" },
              tag: { type: "string" },
            },
            required: ["term", "definition", "tag"],
          },
        },
        keyPoints: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              detail: { type: "string" },
            },
            required: ["title", "detail"],
          },
        },
        examples: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              scenario: { type: "string" },
              takeaway: { type: "string" },
            },
            required: ["title", "scenario", "takeaway"],
          },
        },
        examQuestions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              answerHint: { type: "string" },
            },
            required: ["question", "answerHint"],
          },
        },
      },
      required: [
        "title",
        "simpleExplanation",
        "summary",
        "definitions",
        "keyPoints",
        "examples",
        "examQuestions",
      ],
    };

    const generated = await generateStructuredJson<GeneratedNotesPayload>({
      systemInstruction:
        "You are STUDYMIND AI, a clear, encouraging college tutor. Generate accurate, easy-to-understand study notes strictly based on the provided study material. Never invent facts not supported by the material. Use simple English.",
      prompt: `Create structured study notes for "${docTitle}" (Subject: ${subject}).
Include:
- A short, beginner-friendly simpleExplanation (2-3 plain sentences)
- A concise summary
- 4 to 6 important definitions with short tags
- 4 to 6 key points
- 2 to 3 concrete examples grounded in the text
- 3 to 4 important exam questions with brief answer hints

STUDY MATERIAL:
${excerpt}`,
      schema,
    });

    return NextResponse.json({
      notes: {
        title: generated.title || docTitle,
        simpleExplanation: generated.simpleExplanation || "",
        summary: generated.summary || "",
        definitions: (Array.isArray(generated.definitions) ? generated.definitions : []).map((d, idx) => ({
          id: `ai-def-${idx + 1}`,
          ...d,
        })),
        keyPoints: (Array.isArray(generated.keyPoints) ? generated.keyPoints : []).map((kp, idx) => ({
          id: `ai-kp-${idx + 1}`,
          ...kp,
        })),
        examples: (Array.isArray(generated.examples) ? generated.examples : []).map((ex, idx) => ({
          id: `ai-ex-${idx + 1}`,
          ...ex,
        })),
        examQuestions: (Array.isArray(generated.examQuestions) ? generated.examQuestions : []).map((eq, idx) => ({
          id: `ai-eq-${idx + 1}`,
          ...eq,
        })),
      },
      wasTruncated,
    });
  } catch (err) {
    return handleAiRouteError(err, "notes");
  }
}
