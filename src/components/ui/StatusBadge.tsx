import React from "react";
import { MasteryLevel } from "@/types/study";

interface StatusBadgeProps {
  variant: MasteryLevel | "demo" | "info" | "neutral";
  label: string;
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusBadgeProps["variant"], string> = {
  strong: "bg-emerald-500/12 text-emerald-300 border-emerald-500/30",
  medium: "bg-amber-500/12 text-amber-300 border-amber-500/30",
  weak: "bg-rose-500/12 text-rose-300 border-rose-500/30",
  demo: "bg-indigo-500/14 text-indigo-200 border-indigo-400/30",
  info: "bg-sky-500/12 text-sky-300 border-sky-400/30",
  neutral: "bg-slate-800/70 text-slate-300 border-slate-700/80",
};

const DOT_CLASSES: Record<StatusBadgeProps["variant"], string> = {
  strong: "bg-emerald-400",
  medium: "bg-amber-400",
  weak: "bg-rose-400",
  demo: "bg-indigo-400",
  info: "bg-sky-400",
  neutral: "bg-slate-400",
};

export function StatusBadge({
  variant,
  label,
  dot = false,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && (
        <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[variant]}`} />
      )}
      {label}
    </span>
  );
}
