import { NextResponse } from "next/server";
import { GEMINI_MODEL, isGeminiConfigured } from "@/lib/server/gemini";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    configured: isGeminiConfigured(),
    model: GEMINI_MODEL,
  });
}
