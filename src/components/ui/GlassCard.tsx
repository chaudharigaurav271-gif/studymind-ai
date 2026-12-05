import React from "react";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  accent?: "none" | "indigo" | "violet" | "blue" | "amber" | "rose" | "emerald";
}

const ACCENT_MAP: Record<NonNullable<GlassCardProps["accent"]>, string> = {
  none: "",
  indigo: "border-indigo-500/25 shadow-[0_0_32px_-14px_rgba(99,102,241,0.45)]",
  violet: "border-violet-500/25 shadow-[0_0_32px_-14px_rgba(139,92,246,0.45)]",
  blue: "border-sky-500/25 shadow-[0_0_32px_-14px_rgba(56,189,248,0.4)]",
  amber: "border-amber-500/25 shadow-[0_0_32px_-14px_rgba(245,158,11,0.35)]",
  rose: "border-rose-500/25 shadow-[0_0_32px_-14px_rgba(244,63,94,0.35)]",
  emerald: "border-emerald-500/25 shadow-[0_0_32px_-14px_rgba(16,185,129,0.35)]",
};

export function GlassCard({
  children,
  className = "",
  hover = false,
  accent = "none",
}: GlassCardProps) {
  return (
    <div
      className={`glass-panel rounded-2xl ${
        hover ? "glass-panel-hover" : ""
      } ${ACCENT_MAP[accent]} ${className}`}
    >
      {children}
    </div>
  );
}
