import { NextRequest, NextResponse } from "next/server";
import {
  generateStructuredJson,
  truncateDocumentForPrompt,
} from "@/lib/server/gemini";
import { handleAiRouteError } from "@/lib/server/apiResponse";
import { TeachEvaluationResult } from "@/types/study";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      topic?: string;
      studentExplanation?: string;
      documentText?: string;
      expectedConcepts?: string[];
    };

    const topic = (body.topic?.trim() || "Study Topic").slice(0, 200);
    const studentExplanation = (body.studentExplanation?.trim() ?? "").slice(0, 20000);

    if (studentExplanation.length < 15) {
      return NextResponse.json(
        {
          error: "Please write at least 15 characters explaining the topic in your own words.",
          code: "EXPLANATION_TOO_SHORT",
        },
        { status: 400 }
      );
    }

    const docContext = body.documentText?.trim()
      ? `\n\nREFERENCE STUDY MATERIAL:\n${
          truncateDocumentForPrompt(body.documentText, 28000).excerpt
        }`
      : "";

    const expectedConcepts = Array.isArray(body.expectedConcepts)
      ? body.expectedConcepts.slice(0, 15)
      : [];
    const expectedHint =
      expectedConcepts.length > 0
        ? `\nKey concepts to check for: ${expectedConcepts.join(", ")}`
        : "";

    const schema = {
      type: "object",
      properties: {
        scorePercent: { type: "integer" },
        overallSummary: { type: "string" },
        missingConcepts: { type: "array", items: { type: "string" } },
        corrections: { type: "array", items: { type: "string" } },
        simpleExplanation: { type: "string" },
        improvements: { type: "array", items: { type: "string" } },
        followUpQuestion: { type: "string" },
      },
      required: [
        "scorePercent",
        "overallSummary",
        "missingConcepts",
        "corrections",
        "simpleExplanation",
        "improvements",
        "followUpQuestion",
      ],
    };

    const evaluation = await generateStructuredJson<TeachEvaluationResult>({
      systemInstruction:
        "You are STUDYMIND AI, a supportive college tutor using the Feynman Teach Me technique. Evaluate the student's explanation honestly, identify missing concepts or inaccuracies, give simple corrections, provide a clear 2-3 sentence simple explanation, and offer actionable improvement tips and one follow-up question.",
      prompt: `Topic: ${topic}${expectedHint}

Student's Explanation:
"${studentExplanation}"${docContext}`,
      schema,
    });

    return NextResponse.json({
      evaluation: {
        scorePercent: Math.max(0, Math.min(100, Number(evaluation.scorePercent ?? 70))),
        overallSummary: evaluation.overallSummary || "Evaluation completed.",
        missingConcepts: Array.isArray(evaluation.missingConcepts)
          ? evaluation.missingConcepts
          : [],
        corrections: Array.isArray(evaluation.corrections)
          ? evaluation.corrections
          : [],
        simpleExplanation:
          evaluation.simpleExplanation ||
          "Review the key terms from your study material and try explaining each link step by step.",
        improvements: Array.isArray(evaluation.improvements)
          ? evaluation.improvements
          : [],
        followUpQuestion:
          evaluation.followUpQuestion ||
          `Can you give one concrete example of ${topic}?`,
      },
    });
  } catch (err) {
    return handleAiRouteError(err, "teach");
  }
}
