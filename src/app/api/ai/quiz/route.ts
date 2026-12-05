import { NextRequest, NextResponse } from "next/server";
import {
  generateStructuredJson,
  truncateDocumentForPrompt,
} from "@/lib/server/gemini";
import { handleAiRouteError } from "@/lib/server/apiResponse";
import { QuizDifficulty } from "@/types/study";

export const runtime = "nodejs";
export const maxDuration = 60;

interface GeneratedQuizPayload {
  questions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    conceptTag: string;
    difficulty: QuizDifficulty;
  }[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      documentText?: string;
      title?: string;
      subject?: string;
      difficulty?: "mixed" | QuizDifficulty;
      count?: number;
    };

    const documentText = body.documentText?.trim() ?? "";
    if (documentText.length < 30) {
      return NextResponse.json(
        {
          error: "Not enough extracted text to generate a quiz.",
          code: "INSUFFICIENT_CONTENT",
        },
        { status: 400 }
      );
    }

    const { excerpt } = truncateDocumentForPrompt(documentText);
    const docTitle = body.title?.trim() || "Uploaded Study Material";
    const subject = body.subject?.trim() || "General Studies";
    const count = Math.min(10, Math.max(3, Number(body.count ?? 6)));
    const difficulty = body.difficulty ?? "mixed";

    const schema = {
      type: "object",
      properties: {
        questions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              options: {
                type: "array",
                items: { type: "string" },
              },
              correctIndex: { type: "integer" },
              explanation: { type: "string" },
              conceptTag: { type: "string" },
              difficulty: {
                type: "string",
                enum: ["easy", "medium", "hard"],
              },
            },
            required: [
              "question",
              "options",
              "correctIndex",
              "explanation",
              "conceptTag",
              "difficulty",
            ],
          },
        },
      },
      required: ["questions"],
    };

    const difficultyPrompt =
      difficulty === "mixed"
        ? "Mix easy, medium, and hard questions evenly."
        : `Make all questions ${difficulty} difficulty.`;

    const generated = await generateStructuredJson<GeneratedQuizPayload>({
      systemInstruction:
        "You are STUDYMIND AI. Create accurate multiple-choice quiz questions strictly grounded in the provided study material. Each question MUST have exactly 4 distinct options, a valid 0-based correctIndex (0, 1, 2, or 3), a clear conceptTag (short topic name), and a simple 1-2 sentence explanation.",
      prompt: `Generate ${count} multiple-choice questions from "${docTitle}" (Subject: ${subject}).
${difficultyPrompt}

STUDY MATERIAL:
${excerpt}`,
      schema,
    });

    const sanitized = generated.questions
      .filter((q) => Array.isArray(q.options) && q.options.length >= 4)
      .slice(0, count)
      .map((q, idx) => ({
        id: `ai-q-${Date.now()}-${idx + 1}`,
        question: q.question,
        options: q.options.slice(0, 4),
        correctIndex:
          q.correctIndex >= 0 && q.correctIndex < 4 ? q.correctIndex : 0,
        explanation: q.explanation,
        conceptTag: q.conceptTag || subject,
        difficulty: q.difficulty || "medium",
      }));

    if (sanitized.length === 0) {
      return NextResponse.json(
        {
          error: "Could not build valid 4-option questions from the response.",
          code: "INVALID_QUIZ_OUTPUT",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ questions: sanitized });
  } catch (err) {
    return handleAiRouteError(err, "quiz");
  }
}
