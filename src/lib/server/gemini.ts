import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-3.5-flash-lite" as const;

export class GeminiConfigError extends Error {
  code: string;
  status: number;

  constructor(
    message = "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to .env.local and restart the server to enable AI features.",
    code = "MISSING_API_KEY",
    status = 503
  ) {
    super(message);
    this.name = "GeminiConfigError";
    this.code = code;
    this.status = status;
  }
}

const PLACEHOLDER_KEYS = new Set([
  "your_gemini_api_key_here",
  "your_actual_gemini_api_key",
  "your_api_key_here",
]);

export function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key.length === 0 || PLACEHOLDER_KEYS.has(key.toLowerCase())) {
    return null;
  }
  return key;
}

export function isGeminiConfigured(): boolean {
  return getGeminiApiKey() !== null;
}

export function createGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new GeminiConfigError();
  }
  return new GoogleGenAI({ apiKey });
}

export function truncateDocumentForPrompt(
  text: string,
  maxChars = 48000
): { excerpt: string; wasTruncated: boolean } {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) {
    return { excerpt: trimmed, wasTruncated: false };
  }
  return {
    excerpt: trimmed.slice(0, maxChars),
    wasTruncated: true,
  };
}

export async function generateStructuredJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const ai = createGeminiClient();

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: params.systemInstruction,
    input: params.prompt,
    store: false,
    generation_config: {
      thinking_level: "minimal",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: params.schema,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    // Strip markdown code fences if any model output wrapped JSON
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  }
}
