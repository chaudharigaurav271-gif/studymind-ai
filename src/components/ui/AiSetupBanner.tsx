"use client";

import React from "react";
import { KeyRound, RefreshCw } from "lucide-react";
import { useStudy } from "@/context/StudyContext";

export function AiSetupBanner({ className = "" }: { className?: string }) {
  const { aiConfigured, refreshAiStatus } = useStudy();

  if (aiConfigured !== false) return null;

  return (
    <div
      role="status"
      className={`flex flex-col justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-950/30 px-4 py-3.5 text-xs text-amber-100 sm:flex-row sm:items-center sm:text-sm ${className}`}
    >
      <div className="flex items-start gap-3">
        <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <div className="leading-relaxed">
          <span className="font-semibold text-amber-200">
            Gemini API Key Missing:{" "}
          </span>
          <span className="text-amber-100/90">
            Add <code className="rounded bg-amber-950/80 px-1.5 py-0.5 font-mono text-xs">GEMINI_API_KEY=your_key</code> to{" "}
            <code className="rounded bg-amber-950/80 px-1.5 py-0.5 font-mono text-xs">.env.local</code>{" "}
            on the server and restart to enable live AI generation. Sample demo data remains available to explore.
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={refreshAiStatus}
        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/25 sm:self-auto"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Re-check Key
      </button>
    </div>
  );
}
