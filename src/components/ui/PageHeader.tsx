import React from "react";
import { StatusBadge } from "./StatusBadge";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  badgeText?: string;
  action?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  badgeText = "Demo Workspace",
  action,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {eyebrow && (
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300/90">
              {eyebrow}
            </span>
          )}
          <StatusBadge variant="demo" label={badgeText} dot />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          <span className="gradient-text">{title}</span>
        </h1>
        <p className="max-w-2xl text-sm text-slate-400 sm:text-base">
          {description}
        </p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
