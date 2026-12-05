import { NextResponse } from "next/server";
import { GeminiConfigError } from "./gemini";

function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]")
    .replace(/AQ\.[0-9A-Za-z_-]{16,}/g, "[REDACTED_TOKEN]");
}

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

  if (err instanceof SyntaxError) {
    return NextResponse.json(
      {
        error: "Invalid JSON payload received.",
        code: "INVALID_JSON",
      },
      { status: 400 }
    );
  }

  const rawMessage = err instanceof Error ? err.message : String(err ?? "");
  const safeMessage = redactSecrets(rawMessage);
  console.error(`Gemini API error (${contextLabel}):`, safeMessage);

  const normalized = safeMessage.toLowerCase();
  if (
    normalized.includes("api_key_invalid") ||
    normalized.includes("api key not valid") ||
    normalized.includes("permission_denied") ||
    normalized.includes("401") ||
    normalized.includes("403")
  ) {
    return NextResponse.json(
      {
        error:
          "The configured GEMINI_API_KEY was rejected by Gemini API. Check your key in .env.local and restart.",
        code: "INVALID_API_KEY",
      },
      { status: 503 }
    );
  }

  if (
    normalized.includes("429") ||
    normalized.includes("resource_exhausted") ||
    normalized.includes("quota") ||
    normalized.includes("rate limit")
  ) {
    return NextResponse.json(
      {
        error:
          "Gemini API rate limit reached. Please wait a moment and try again.",
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  return NextResponse.json(
    {
      error:
        "The AI service could not complete this request right now. Please try again in a moment.",
      code: "AI_REQUEST_FAILED",
    },
    { status: 500 }
  );
}
