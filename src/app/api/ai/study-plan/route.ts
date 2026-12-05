import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJson } from "@/lib/server/gemini";
import { handleAiRouteError } from "@/lib/server/apiResponse";
import { AiStudyPlanTask, MasteryLevel } from "@/types/study";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RawPlanResponse {
  overview: string;
  tasks: {
    dayLabel: string;
    topic: string;
    priority: MasteryLevel;
    durationMinutes: number;
    revisionTask: string;
    practiceQuestion: string;
  }[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      topics?: {
        topic: string;
        subject: string;
        masteryScore: number;
        level: MasteryLevel;
      }[];
      missedConcepts?: string[];
      dailyMinutes?: number;
      planDays?: number;
      documentTitle?: string;
    };

    const topics = body.topics ?? [];
    if (topics.length === 0) {
      return NextResponse.json(
        {
          error: "Take a quiz or add study topics before generating a personal AI study plan.",
          code: "NO_TOPICS",
        },
        { status: 400 }
      );
    }

    const dailyMinutes = Math.min(180, Math.max(15, Number(body.dailyMinutes ?? 45)));
    const planDays = Math.min(14, Math.max(2, Number(body.planDays ?? 5)));

    const schema = {
      type: "object",
      properties: {
        overview: { type: "string" },
        tasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              dayLabel: { type: "string" },
              topic: { type: "string" },
              priority: { type: "string", enum: ["weak", "medium", "strong"] },
              durationMinutes: { type: "integer" },
              revisionTask: { type: "string" },
              practiceQuestion: { type: "string" },
            },
            required: [
              "dayLabel",
              "topic",
              "priority",
              "durationMinutes",
              "revisionTask",
              "practiceQuestion",
            ],
          },
        },
      },
      required: ["overview", "tasks"],
    };

    const topicSummary = topics
      .map(
        (t) =>
          `- ${t.topic} (${t.subject}): ${t.masteryScore}% mastery [${t.level}]`
      )
      .join("\n");

    const missedText =
      body.missedConcepts && body.missedConcepts.length > 0
        ? `\nRecently missed quiz concepts: ${body.missedConcepts.join(", ")}`
        : "";

    const generated = await generateStructuredJson<RawPlanResponse>({
      systemInstruction:
        "You are STUDYMIND AI, an academic study planner for college students. Build a practical, realistic day-by-day study plan that prioritizes weak topics first, fits within the student's daily study minutes, and includes one specific practice question per day.",
      prompt: `Create a ${planDays}-day study plan (${dailyMinutes} minutes/day)${
        body.documentTitle ? ` for "${body.documentTitle}"` : ""
      }.

Student topic performance:
${topicSummary}${missedText}

Return ${planDays} daily tasks labeled "Day 1" through "Day ${planDays}".`,
      schema,
    });

    const tasks: AiStudyPlanTask[] = generated.tasks.map((t, idx) => ({
      id: `ai-plan-task-${Date.now()}-${idx + 1}`,
      ...t,
    }));

    return NextResponse.json({
      plan: {
        id: `ai-plan-${Date.now()}`,
        documentTitle: body.documentTitle,
        generatedAt: new Date().toISOString(),
        overview: generated.overview,
        tasks,
        isSampleOrRuleBased: false,
      },
    });
  } catch (err) {
    return handleAiRouteError(err, "study-plan");
  }
}
