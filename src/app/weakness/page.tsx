"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Gauge,
  RefreshCw,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { SAMPLE_TOPICS_PERFORMANCE } from "@/data/sampleData";
import { useStudy } from "@/context/StudyContext";
import { MasteryLevel, TopicPerformance } from "@/types/study";

const LEVEL_META: Record<
  MasteryLevel,
  { label: string; barClass: string; borderClass: string }
> = {
  strong: {
    label: "Strong",
    barClass: "from-emerald-500 to-teal-400",
    borderClass: "border-emerald-500/25",
  },
  medium: {
    label: "Medium",
    barClass: "from-amber-500 to-yellow-400",
    borderClass: "border-amber-500/25",
  },
  weak: {
    label: "Weak",
    barClass: "from-rose-500 to-orange-400",
    borderClass: "border-rose-500/30",
  },
};

export default function WeaknessDetectorPage() {
  const {
    realTopicPerformances,
    quizAttempts,
    markTopicReviewed,
    logDemoPractice,
  } = useStudy();

  const [levelFilter, setLevelFilter] = useState<"all" | MasteryLevel>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [showSamplePreview, setShowSamplePreview] = useState(false);

  const hasRealData = realTopicPerformances.length > 0;
  const activeDataset: TopicPerformance[] = useMemo(() => {
    if (hasRealData) return realTopicPerformances;
    if (showSamplePreview) {
      return SAMPLE_TOPICS_PERFORMANCE.map((t) => ({ ...t, isSampleData: true }));
    }
    return [];
  }, [hasRealData, realTopicPerformances, showSamplePreview]);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(activeDataset.map((t) => t.subject)));
    return ["all", ...unique];
  }, [activeDataset]);

  const counts = useMemo(() => {
    return {
      strong: activeDataset.filter((t) => t.level === "strong").length,
      medium: activeDataset.filter((t) => t.level === "medium").length,
      weak: activeDataset.filter((t) => t.level === "weak").length,
    };
  }, [activeDataset]);

  const filteredTopics = useMemo(() => {
    return activeDataset.filter((t) => {
      const matchesLevel = levelFilter === "all" || t.level === levelFilter;
      const matchesSubject =
        subjectFilter === "all" || t.subject === subjectFilter;
      return matchesLevel && matchesSubject;
    });
  }, [activeDataset, levelFilter, subjectFilter]);

  return (
    <div className="space-y-6">
      <JourneyStepBar currentStep={5} compact />

      <PageHeader
        eyebrow="Step 5 of 6"
        title="AI Weakness Detector"
        description="Analyzes your actual Smart Quiz answers to calculate topic-wise performance and recommend what to revise next."
        badgeText={
          hasRealData
            ? `${quizAttempts.length} Quiz${quizAttempts.length === 1 ? "" : "zes"} Analyzed`
            : showSamplePreview
            ? "Sample Preview Mode"
            : "Waiting for Quiz Data"
        }
        action={
          <Link
            href="/study-plan"
            className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white sm:text-sm"
          >
            Next: Personal Study Plan
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {!hasRealData && !showSamplePreview && (
        <GlassCard accent="indigo" className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
            <ClipboardCheck className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-white">
            No Quiz Answers Recorded Yet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-300">
            We do not invent fake student performance scores. Take a Smart Quiz
            in Step 4 so STUDYMIND AI can analyze your real answers and highlight
            strong and weak topics.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/teach"
              className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white"
            >
              Take Smart Quiz Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setShowSamplePreview(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-3 text-xs font-semibold text-slate-300 transition hover:border-indigo-400/50 hover:text-white sm:text-sm"
            >
              <Eye className="h-4 w-4" />
              Preview Sample Diagnostics
            </button>
          </div>
        </GlassCard>
      )}

      {!hasRealData && showSamplePreview && (
        <DemoNotice
          title="Sample Diagnostics Preview"
          description="You are viewing sample topic data because no real quiz has been submitted yet. Take a quiz in Step 4 to replace this with your real performance."
        />
      )}

      {activeDataset.length > 0 && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <GlassCard hover accent="emerald" className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Strong Topics
                  </p>
                  <p className="mt-1.5 text-3xl font-bold text-white">
                    {counts.strong}
                  </p>
                  <p className="mt-1 text-xs text-emerald-300">
                    80%+ quiz accuracy
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/15 text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
            </GlassCard>

            <GlassCard hover accent="amber" className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Medium Topics
                  </p>
                  <p className="mt-1.5 text-3xl font-bold text-white">
                    {counts.medium}
                  </p>
                  <p className="mt-1 text-xs text-amber-300">
                    60%–79% quiz accuracy
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/15 text-amber-300">
                  <Gauge className="h-5 w-5" />
                </div>
              </div>
            </GlassCard>

            <GlassCard hover accent="rose" className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Weak Topics
                  </p>
                  <p className="mt-1.5 text-3xl font-bold text-white">
                    {counts.weak}
                  </p>
                  <p className="mt-1 text-xs text-rose-300">
                    Under 60% • Needs revision
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/15 text-rose-300">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Filters */}
          <GlassCard className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: `All (${activeDataset.length})` },
                    { id: "weak", label: `Weak (${counts.weak})` },
                    { id: "medium", label: `Medium (${counts.medium})` },
                    { id: "strong", label: `Strong (${counts.strong})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLevelFilter(tab.id)}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                      levelFilter === tab.id
                        ? "border-indigo-400/50 bg-indigo-500/20 text-white"
                        : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Subject:</span>
                <select
                  aria-label="Filter by subject"
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-400 focus:outline-none"
                >
                  {subjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub === "all" ? "All Subjects" : sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </GlassCard>

          {/* Topic Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredTopics.map((item) => {
              const meta = LEVEL_META[item.level];
              return (
                <GlassCard
                  key={item.id}
                  hover
                  className={`p-5 ${meta.borderClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-medium text-indigo-300/90">
                        {item.subject}
                      </span>
                      <h3 className="mt-0.5 text-base font-semibold text-white">
                        {item.topic}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.isSampleData && (
                        <StatusBadge variant="demo" label="Sample" />
                      )}
                      <StatusBadge variant={item.level} label={meta.label} dot />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Topic Performance</span>
                        <span className="font-semibold text-white">
                          {item.masteryScore}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${meta.barClass} transition-all duration-500`}
                          style={{ width: `${item.masteryScore}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-white/[0.08] border-l-2 border-l-indigo-400 bg-[#040711]/70 p-3 text-xs text-slate-300">
                    <span className="font-semibold text-indigo-300">
                      Revision Tip:{" "}
                    </span>
                    {item.recommendedAction}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-slate-500" />
                      <span>
                        {item.sessionsCount} question
                        {item.sessionsCount === 1 ? "" : "s"} •{" "}
                        {item.lastPracticed}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasRealData && (
                        <button
                          type="button"
                          onClick={() => {
                            markTopicReviewed(item.topic);
                            logDemoPractice(
                              `Reviewed weak topic: ${item.topic}`,
                              item.subject,
                              "weakness"
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Mark Reviewed
                        </button>
                      )}

                      <Link
                        href={`/teach?mode=teach&topic=${encodeURIComponent(item.topic)}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
                      >
                        Practice →
                      </Link>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </>
      )}

      {/* Real Quiz Attempt History */}
      {quizAttempts.length > 0 && (
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Completed Quiz History
              </h2>
              <p className="text-xs text-slate-400">
                Your recorded quiz scores from this browser session
              </p>
            </div>
            <StatusBadge
              variant="info"
              label={`${quizAttempts.length} Attempts`}
            />
          </div>

          <div className="mt-4 space-y-2.5">
            {quizAttempts.map((attempt) => {
              const pct = Math.round((attempt.score / attempt.total) * 100);
              return (
                <div
                  key={attempt.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {attempt.topicTitle}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {attempt.subject} • {attempt.completedAt}
                      {attempt.missedConcepts.length > 0 &&
                        ` • Missed: ${attempt.missedConcepts.join(", ")}`}
                    </div>
                  </div>
                  <StatusBadge
                    variant={pct >= 80 ? "strong" : pct >= 60 ? "medium" : "weak"}
                    label={`${attempt.score}/${attempt.total} (${pct}%)`}
                    dot
                  />
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
