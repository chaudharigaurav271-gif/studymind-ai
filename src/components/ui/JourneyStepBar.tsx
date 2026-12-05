"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpenText,
  CalendarCheck2,
  MessageSquareQuote,
  Network,
  UploadCloud,
} from "lucide-react";

export const LEARNING_JOURNEY_STEPS = [
  {
    step: 1,
    href: "/upload",
    title: "Upload Study Material",
    shortTip: "Drop PDF, slides, video link, or text",
    icon: UploadCloud,
  },
  {
    step: 2,
    href: "/notes",
    title: "Generate Smart Notes",
    shortTip: "Read simple summaries & key terms",
    icon: BookOpenText,
  },
  {
    step: 3,
    href: "/knowledge-map",
    title: "Explore AI Knowledge Map",
    shortTip: "See how main topics connect",
    icon: Network,
  },
  {
    step: 4,
    href: "/teach",
    title: "Take Smart Quiz",
    shortTip: "Answer questions or teach it back",
    icon: MessageSquareQuote,
  },
  {
    step: 5,
    href: "/weakness",
    title: "Detect Weak Topics",
    shortTip: "Find topics that need extra focus",
    icon: Activity,
  },
  {
    step: 6,
    href: "/study-plan",
    title: "Generate Personal Study Plan",
    shortTip: "Get a daily revision schedule",
    icon: CalendarCheck2,
  },
];

interface JourneyStepBarProps {
  currentStep?: number;
  compact?: boolean;
}

export function JourneyStepBar({
  currentStep,
  compact = false,
}: JourneyStepBarProps) {
  if (compact) {
    return (
      <div className="glass-panel rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {LEARNING_JOURNEY_STEPS.map((item, idx) => {
            const isCurrent = currentStep === item.step;
            return (
              <React.Fragment key={item.href}>
                <Link
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    isCurrent
                      ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                      : "bg-slate-900/60 text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                      isCurrent
                        ? "bg-white/20 text-white"
                        : "bg-slate-800 text-indigo-300"
                    }`}
                  >
                    {item.step}
                  </span>
                  <span>{item.title}</span>
                </Link>
                {idx < LEARNING_JOURNEY_STEPS.length - 1 && (
                  <ArrowRight className="hidden h-3.5 w-3.5 text-slate-600 xl:inline" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {LEARNING_JOURNEY_STEPS.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="glass-panel glass-panel-hover group flex flex-col justify-between rounded-2xl p-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-6 items-center justify-center rounded-full border border-indigo-400/30 bg-indigo-500/20 px-2 text-[11px] font-bold text-indigo-200">
                  Step {item.step}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/80 text-indigo-300 transition group-hover:bg-indigo-500/20 group-hover:text-white">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <h3 className="mt-3 text-sm font-semibold leading-snug text-white group-hover:text-indigo-200">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {item.shortTip}
              </p>
            </div>
            <div className="mt-3 flex items-center gap-1 text-xs font-medium text-indigo-300 opacity-85 transition group-hover:translate-x-0.5 group-hover:opacity-100">
              <span>Start step</span>
              <ArrowRight className="h-3 w-3" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
