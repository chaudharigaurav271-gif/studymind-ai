import React from "react";
import { Info } from "lucide-react";

interface DemoNoticeProps {
  title?: string;
  description: string;
  className?: string;
}

export function DemoNotice({
  title = "Sample / Demo Data Preview",
  description,
  className = "",
}: DemoNoticeProps) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-indigo-500/25 bg-indigo-950/35 px-4 py-3 text-xs sm:text-sm text-indigo-100/90 backdrop-blur-md ${className}`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
      <div className="leading-relaxed">
        <span className="font-semibold text-indigo-200">{title}: </span>
        <span className="text-slate-300">{description}</span>
      </div>
    </div>
  );
}
