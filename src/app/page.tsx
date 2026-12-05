"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpenText,
  Bot,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Network,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  UploadCloud,
} from "lucide-react";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { GlassCard } from "@/components/ui/GlassCard";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useStudy } from "@/context/StudyContext";
import type { StudyActivity } from "@/types/study";

const CATEGORY_HREF: Record<StudyActivity["category"], string> = {
  upload: "/upload",
  notes: "/notes",
  map: "/knowledge-map",
  teach: "/teach",
  weakness: "/weakness",
  plan: "/study-plan",
  chat: "/chat",
};

export default function DashboardPage() {
  const {
    aiConfigured,
    extractedDocuments,
    activeDocument,
    setActiveDocumentId,
    activities,
    aiNotesByDocId,
    aiMapsByDocId,
    quizAttempts,
    realTopicPerformances,
    completedPlanTaskIds,
    aiStudyPlan,
    resetSessionData,
  } = useStudy();

  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => {
    const totalDocs = extractedDocuments.length;
    const totalNotesCount = Object.keys(aiNotesByDocId).length;
    const totalMapsCount = Object.keys(aiMapsByDocId).length;
    const totalQuizzes = quizAttempts.length;
    const avgScore =
      totalQuizzes > 0
        ? Math.round(
            quizAttempts.reduce(
              (acc, q) => acc + Math.round((q.score / Math.max(1, q.total)) * 100),
              0
            ) / totalQuizzes
          )
        : null;

    const strongTopics = realTopicPerformances.filter(
      (t) => t.level === "strong"
    );
    const weakTopics = realTopicPerformances.filter((t) => t.level === "weak");
    const reviewedTopics = realTopicPerformances.filter(
      (t) => t.lastPracticed === "Reviewed"
    );
    const totalPlanTasks = aiStudyPlan ? aiStudyPlan.tasks.length : 0;
    const completedTasksCount = aiStudyPlan
      ? aiStudyPlan.tasks.filter((task) =>
          completedPlanTaskIds.includes(task.id)
        ).length
      : completedPlanTaskIds.length;

    const milestonesDone = [
      totalDocs > 0,
      totalNotesCount > 0,
      totalMapsCount > 0,
      totalQuizzes > 0,
      realTopicPerformances.length > 0,
      Boolean(aiStudyPlan),
    ].filter(Boolean).length;

    const progressPercent = Math.round((milestonesDone / 6) * 100);
    const studySessions = totalDocs + totalQuizzes + totalNotesCount;

    return {
      totalDocs,
      totalNotesCount,
      totalMapsCount,
      totalQuizzes,
      avgScore,
      strongTopics,
      weakTopics,
      reviewedTopics,
      totalPlanTasks,
      completedTasksCount,
      milestonesDone,
      progressPercent,
      studySessions,
    };
  }, [
    extractedDocuments.length,
    aiNotesByDocId,
    aiMapsByDocId,
    quizAttempts,
    realTopicPerformances,
    aiStudyPlan,
    completedPlanTaskIds,
  ]);

  const continueTarget = useMemo(() => {
    if (!activeDocument) {
      return {
        href: "/upload",
        label: "Continue: Upload Material",
        hint: "Step 1 • Add PDF, DOCX, PPTX, YouTube, or notes",
      };
    }
    const hasNotes = Boolean(aiNotesByDocId[activeDocument.id]);
    if (!hasNotes) {
      return {
        href: "/notes",
        label: "Continue: Generate Smart Notes",
        hint: "Step 2 • Turn extracted text into structured notes",
      };
    }
    const hasMap = Boolean(aiMapsByDocId[activeDocument.id]);
    if (!hasMap) {
      return {
        href: "/knowledge-map",
        label: "Continue: Explore Knowledge Map",
        hint: "Step 3 • Visualize concepts & relationships",
      };
    }
    if (quizAttempts.length === 0) {
      return {
        href: "/teach",
        label: "Continue: Take Smart Quiz",
        hint: "Step 4 • Test understanding & explain in your words",
      };
    }
    if (stats.weakTopics.length > 0 && !aiStudyPlan) {
      return {
        href: "/weakness",
        label: "Continue: Review Weak Topics",
        hint: `Step 5 • ${stats.weakTopics.length} weak topic(s) detected`,
      };
    }
    return {
      href: "/study-plan",
      label: "Continue: Personal Study Plan",
      hint: "Step 6 • Follow your adaptive daily schedule",
    };
  }, [
    activeDocument,
    aiNotesByDocId,
    aiMapsByDocId,
    quizAttempts.length,
    stats.weakTopics.length,
    aiStudyPlan,
  ]);

  return (
    <div className="space-y-8">
      <AiSetupBanner />

      {/* Hero Welcome Banner */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
              <span>Your Personal AI Learning Brain</span>
              <span className="text-slate-500">•</span>
              <span
                className={
                  aiConfigured ? "text-emerald-300" : "text-amber-300"
                }
              >
                {aiConfigured ? "Gemini AI Active" : "API Setup Needed"}
              </span>
            </div>

            <h1 className="gradient-text mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Upload your study material and let AI guide your learning.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Turn real PDFs, Word docs, slides, lectures, or study notes into
              clear summaries, interactive concept maps, adaptive quizzes,
              weakness insights, and a personal revision plan in minutes.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/upload"
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white"
              >
                <UploadCloud className="h-4 w-4" />
                <span>Start Learning</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href={continueTarget.href}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-slate-100 transition hover:border-indigo-400/40 hover:bg-indigo-500/15"
              >
                <Flame className="h-4 w-4 text-violet-300" />
                <span>{continueTarget.label}</span>
              </Link>

              <Link
                href="/chat"
                className="inline-flex items-center gap-2 rounded-xl border border-transparent px-4 py-3.5 text-sm font-medium text-sky-300 transition hover:border-sky-400/30 hover:bg-sky-500/10"
              >
                <Bot className="h-4 w-4" />
                <span>Ask AI Chatbot</span>
              </Link>
            </div>
            <p className="mt-2.5 text-xs text-slate-400">
              {continueTarget.hint}
            </p>
          </div>

          {/* Right: Active Workspace Snapshot */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#050916]/75 p-5 shadow-inner">
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  Active Study Workspace
                </span>
                <StatusBadge
                  variant={activeDocument ? "strong" : "neutral"}
                  label={activeDocument ? "Ready" : "Waiting for Upload"}
                  dot
                />
              </div>

              {activeDocument ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/25 to-violet-500/25 border border-indigo-400/30 text-indigo-200">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-white">
                        {activeDocument.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {activeDocument.sourceType.toUpperCase()} •{" "}
                        {activeDocument.pageCount}{" "}
                        {activeDocument.pageCount === 1 ? "page" : "pages"} •{" "}
                        {activeDocument.wordCount.toLocaleString()} words
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
                      <div className="text-lg font-bold text-white">
                        {aiNotesByDocId[activeDocument.id]
                          ? aiNotesByDocId[activeDocument.id].keyPoints.length
                          : 0}
                      </div>
                      <div className="text-[11px] text-slate-400">Key Points</div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
                      <div className="text-lg font-bold text-white">
                        {aiMapsByDocId[activeDocument.id]?.nodes.length ?? 0}
                      </div>
                      <div className="text-[11px] text-slate-400">Map Nodes</div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
                      <div className="text-lg font-bold text-white">
                        {stats.totalQuizzes}
                      </div>
                      <div className="text-[11px] text-slate-400">Quizzes</div>
                    </div>
                  </div>

                  {extractedDocuments.length > 1 && (
                    <div>
                      <label
                        htmlFor="dash-doc-switch"
                        className="mb-1 block text-[11px] font-medium text-slate-400"
                      >
                        Switch Active Material
                      </label>
                      <select
                        id="dash-doc-switch"
                        value={activeDocument.id}
                        onChange={(e) => setActiveDocumentId(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-400/60"
                      >
                        {extractedDocuments.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            {doc.title} ({doc.wordCount} words)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-3 text-center py-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      No study material loaded yet
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Upload a PDF, DOCX, PPTX, YouTube lecture, or paste notes to
                      unlock all 6 AI study tools.
                    </p>
                  </div>
                  <Link
                    href="/upload"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                  >
                    <span>Upload First Document</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6-Step Learning Journey */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white sm:text-xl">
              6-Step AI Learning Journey
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Follow the guided pipeline from raw lecture material to daily mastery.
            </p>
          </div>
          <span className="rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-200">
            {stats.milestonesDone} / 6 Steps Completed
          </span>
        </div>
        <JourneyStepBar />
      </section>

      {/* Real Performance Metrics Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-5" hover accent="indigo">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Study Sessions
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-white">
            {stats.studySessions}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {stats.totalDocs} material(s) • {stats.totalNotesCount} AI notes
          </p>
        </GlassCard>

        <GlassCard className="p-5" hover accent="violet">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Completed Topics
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-white">
            {stats.reviewedTopics.length + stats.completedTasksCount}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {stats.reviewedTopics.length} topics reviewed •{" "}
            {stats.completedTasksCount}
            {stats.totalPlanTasks > 0 ? `/${stats.totalPlanTasks}` : ""} plan tasks
          </p>
        </GlassCard>

        <GlassCard className="p-5" hover accent="blue">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quiz Performance
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300">
              <Trophy className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-white">
            {stats.avgScore !== null ? `${stats.avgScore}%` : "—"}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {stats.totalQuizzes > 0
              ? `Average across ${stats.totalQuizzes} completed quiz(zes)`
              : "Take a Smart Quiz to record your real score"}
          </p>
        </GlassCard>

        <GlassCard
          className="p-5"
          hover
          accent={stats.weakTopics.length > 0 ? "rose" : "emerald"}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Strong & Weak Topics
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-emerald-300">
              {stats.strongTopics.length}
            </span>
            <span className="text-xs text-slate-500">strong</span>
            <span className="text-slate-600">/</span>
            <span className="text-3xl font-extrabold text-rose-300">
              {stats.weakTopics.length}
            </span>
            <span className="text-xs text-slate-500">weak</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {realTopicPerformances.length > 0
              ? "Calculated from your actual quiz answers"
              : "Complete a quiz to detect weak concepts"}
          </p>
        </GlassCard>
      </section>

      {/* Progress & Mastery + Recent Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Overall Learning Progress + Strong/Weak Topics */}
        <GlassCard className="p-6 lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">
                Overall Learning Progress
              </h2>
              <p className="text-xs text-slate-400">
                Real completion across your 6-step study workflow
              </p>
            </div>
            <span className="text-lg font-extrabold text-indigo-300">
              {stats.progressPercent}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-900/90 border border-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400 transition-all duration-500"
              style={{ width: `${stats.progressPercent}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
            {[
              { label: "Material Uploaded", done: stats.totalDocs > 0, href: "/upload", icon: UploadCloud },
              { label: "Smart Notes Ready", done: stats.totalNotesCount > 0, href: "/notes", icon: BookOpenText },
              { label: "Knowledge Map Built", done: stats.totalMapsCount > 0, href: "/knowledge-map", icon: Network },
              { label: "Quiz Completed", done: stats.totalQuizzes > 0, href: "/teach", icon: Trophy },
              { label: "Weakness Analyzed", done: realTopicPerformances.length > 0, href: "/weakness", icon: Activity },
              { label: "Study Plan Created", done: Boolean(aiStudyPlan), href: "/study-plan", icon: CalendarCheck2 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition ${
                    item.done
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-indigo-400/30 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {realTopicPerformances.length > 0 && (
            <div className="border-t border-white/[0.07] pt-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Focus Recommendations
                </span>
                <Link
                  href="/weakness"
                  className="text-indigo-300 hover:text-indigo-200"
                >
                  View Breakdown →
                </Link>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {stats.weakTopics.slice(0, 4).map((t) => (
                  <StatusBadge
                    key={t.topic}
                    variant="weak"
                    label={`${t.topic} (${t.masteryScore}%)`}
                  />
                ))}
                {stats.strongTopics.slice(0, 3).map((t) => (
                  <StatusBadge
                    key={t.topic}
                    variant="strong"
                    label={`${t.topic} (${t.masteryScore}%)`}
                  />
                ))}
              </div>
            </div>
          )}
        </GlassCard>

        {/* Recent Activity */}
        <GlassCard className="p-6 lg:col-span-7 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
            <div>
              <h2 className="text-base font-bold text-white">
                Recent Learning Activity
              </h2>
              <p className="text-xs text-slate-400">
                Real uploads, generated notes, quizzes, and study actions
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-slate-300">
                {activities.length} events
              </span>
              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetSessionData();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/30"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-slate-400 transition hover:border-rose-500/35 hover:text-rose-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Session
                </button>
              )}
            </div>
          </div>

          {activities.length > 0 ? (
            <div className="mt-4 space-y-2.5">
              {activities.slice(0, 6).map((act) => (
                <Link
                  key={act.id}
                  href={CATEGORY_HREF[act.category] ?? "/"}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 transition hover:border-indigo-400/35 hover:bg-indigo-500/10"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300 group-hover:bg-indigo-500/25">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white group-hover:text-indigo-200">
                        {act.title}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-400">
                        {act.subject} • {act.durationLabel}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    {act.timestamp}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-slate-400">
                <Clock className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-200">
                No study activity recorded yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Your uploads, AI notes, quiz results, and study plans will
                appear here automatically.
              </p>
            </div>
          )}
        </GlassCard>
      </section>
    </div>
  );
}
