import { NextResponse } from "next/server";
import { GeminiConfigError } from "./gemini";

export function handleAiRouteError(err: unknown, contextLabel: string) {
  if (err instanceof GeminiConfigError) {
    return NextResponse.json(
      {
        error: err.message,
        code: err.code,
      },
      { status: err.status }
    );
  }

  console.error(`Gemini API error (${contextLabel}):`, err);
  const message =
    err instanceof Error && err.message
      ? err.message
      : "The AI service encountered an error while processing your request.";

  return NextResponse.json(
    {
      error: message,
      code: "AI_REQUEST_FAILED",
    },
    { status: 500 }
  );
}
