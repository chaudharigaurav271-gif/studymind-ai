export interface SafeFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

/**
 * Safely executes fetch and parses JSON without crashing on non-JSON
 * serverless proxy errors (e.g. Vercel 413 payload limit or 504 timeout).
 */
export async function safeFetchJson<T extends { error?: string }>(
  input: string,
  init?: RequestInit
): Promise<SafeFetchResult<T>> {
  try {
    const res = await fetch(input, init);
    const rawText = await res.text();

    let parsed: T | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as T;
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      if (res.status === 413) {
        return {
          ok: false,
          status: 413,
          data: parsed,
          error:
            "This file exceeds the 4.5 MB serverless upload limit on hosted deployments. Please compress the PDF or paste text directly.",
        };
      }
      if (res.status === 504 || res.status === 502) {
        return {
          ok: false,
          status: res.status,
          data: parsed,
          error:
            "The server took too long to finish processing. Try a shorter excerpt or retry in a moment.",
        };
      }
      return {
        ok: false,
        status: res.status,
        data: parsed,
        error:
          parsed?.error ??
          `Request failed with HTTP ${res.status}. Please try again.`,
      };
    }

    if (!parsed) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: "Server returned an unexpected non-JSON response.",
      };
    }

    return {
      ok: true,
      status: res.status,
      data: parsed,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "Network connection failed while reaching the server.",
    };
  }
}
