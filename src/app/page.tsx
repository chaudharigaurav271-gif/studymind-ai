"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpenText,
  Bot,
  CalendarCheck2,
  CheckCircle2,
  Lightbulb,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { useStudy } from "@/context/StudyContext";

export default function DashboardPage() {
  const {
    activeDocument,
    aiNotesByDocId,
    quizAttempts,
    realTopicPerformances,
    completedPlanTaskIds,
    activities,
    resetSessionData,
  } = useStudy();

  const latestQuiz = quizAttempts[0] ?? null;
  const weakTopics = realTopicPerformances.filter((t) => t.level === "weak");
  const strongTopics = realTopicPerformances.filter((t) => t.level === "strong");
  const topWeakTopic = [...weakTopics].sort(
    (a, b) => a.masteryScore - b.masteryScore
  )[0];

  const hasRealPerformance = realTopicPerformances.length > 0;
  const averageMastery = hasRealPerformance
    ? Math.round(
        realTopicPerformances.reduce((sum, item) => sum + item.masteryScore, 0) /
          realTopicPerformances.length
      )
    : 0;

  const totalSessions =
    quizAttempts.length +
    Object.keys(aiNotesByDocId).length +
    completedPlanTaskIds.length;

  // Determine smart "Continue Learning" destination
  const continueHref = !activeDocument
    ? "/upload"
    : !aiNotesByDocId[activeDocument.id]
    ? "/notes"
    : quizAttempts.length === 0
    ? "/teach"
    : "/study-plan";

  const continueLabel = !activeDocument
    ? "Continue: Upload Material"
    : !aiNotesByDocId[activeDocument.id]
    ? "Continue: Generate Notes"
    : quizAttempts.length === 0
    ? "Continue: Take Smart Quiz"
    : "Continue: Study Plan";

  return (
    <div className="space-y-8">
      {/* 1. Welcome Hero Section */}
      <GlassCard
        accent="indigo"
        className="relative overflow-hidden p-7 sm:p-10"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-60 w-60 rounded-full bg-violet-600/15 blur-3xl" />

        <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <StatusBadge
              variant={activeDocument ? "strong" : "demo"}
              label={
                activeDocument
                  ? `Active: ${activeDocument.fileName ?? activeDocument.title}`
                  : "Ready to Start • STUDYMIND AI"
              }
              dot
            />

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Your Personal{" "}
              <span className="gradient-text">AI Learning Brain</span>
            </h1>

            <p className="text-base font-medium leading-relaxed text-indigo-100 sm:text-lg">
              Upload your study material and let AI guide your learning.
            </p>

            <p className="text-sm leading-relaxed text-slate-400">
              Follow 6 simple steps: upload a PDF/DOCX/PPTX, extract real text,
              generate smart notes, explore topic maps, take AI quizzes, and get
              your personal study plan.
            </p>
          </div>

          <div className="flex w-full flex-col items-stretch gap-3 lg:w-auto lg:items-end">
            <Link
              href="/upload"
              className="gradient-border-btn inline-flex w-full items-center justify-center gap-3 rounded-2xl px-8 py-4.5 text-lg font-bold text-white ring-1 ring-white/15 sm:w-auto sm:px-9 sm:py-5 sm:text-xl"
            >
              <Play className="h-5 w-5 fill-white" />
              Start Learning
              <ArrowRight className="h-5 w-5" />
            </Link>

            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-end">
              <Link
                href={continueHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:border-indigo-400/50 hover:text-white"
              >
                {continueLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/chat"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
              >
                <Bot className="h-3.5 w-3.5 text-sky-300" />
                AI Study Chat
              </Link>
            </div>
          </div>
        </div>
      </GlassCard>

      <AiSetupBanner />

      {/* 2. 6-Step Main User Flow */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            6-Step Learning Journey
          </h2>
          <p className="text-xs text-slate-400">
            Start at Step 1 or click any step below.
          </p>
        </div>

        <JourneyStepBar />
      </section>

      {/* 3. AI Learning Loop & Real Student Metrics */}
      <GlassCard accent="violet" className="p-6 sm:p-7">
        <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-white sm:text-xl">
                  AI Learning Loop
                </h2>
                <StatusBadge
                  variant={hasRealPerformance ? "strong" : "neutral"}
                  label={
                    hasRealPerformance
                      ? "Live Session Metrics"
                      : "Waiting for First Quiz"
                  }
                  dot
                />
              </div>
              <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
                Tracks your actual quiz results, weak topics, revision tips, and
                progress across browser refreshes.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/study-plan"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 sm:text-sm"
            >
              <CalendarCheck2 className="h-4 w-4" />
              Personal Study Plan
            </Link>
            <button
              type="button"
              onClick={resetSessionData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-rose-500/35 hover:text-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Data
            </button>
          </div>
        </div>

        {/* 4 Connected Loop Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* Quiz Performance */}
          <div className="flex flex-col justify-between rounded-2xl border border-sky-500/25 bg-slate-950/60 p-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  1. Quiz Performance
                </span>
                <Sparkles className="h-4 w-4 text-sky-400" />
              </div>

              {latestQuiz ? (
                <>
                  <div className="mt-3 text-2xl font-bold text-white">
                    {latestQuiz.score} / {latestQuiz.total}
                    <span className="ml-2 text-xs font-medium text-sky-300">
                      ({Math.round((latestQuiz.score / latestQuiz.total) * 100)}%)
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-200">
                    {latestQuiz.topicTitle}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {quizAttempts.length} quiz
                    {quizAttempts.length === 1 ? "" : "zes"} completed
                  </p>
                </>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  No quizzes taken yet. Complete a Smart Quiz to record your real
                  score.
                </p>
              )}
            </div>

            <Link
              href="/teach"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200"
            >
              Take Smart Quiz
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Weak & Strong Topics */}
          <div className="flex flex-col justify-between rounded-2xl border border-rose-500/25 bg-slate-950/60 p-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                  2. Weak & Strong Topics
                </span>
                <AlertTriangle className="h-4 w-4 text-rose-400" />
              </div>

              {hasRealPerformance ? (
                <>
                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="text-2xl font-bold text-white">
                      {weakTopics.length} weak
                    </span>
                    <span className="text-xs font-semibold text-emerald-300">
                      {strongTopics.length} strong
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {topWeakTopic
                      ? `Priority: ${topWeakTopic.topic} (${topWeakTopic.masteryScore}%)`
                      : "All tested topics are 60%+!"}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  Weak and strong topics are calculated only from your real quiz
                  answers.
                </p>
              )}
            </div>

            <Link
              href="/weakness"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:text-rose-200"
            >
              Open Weakness Detector
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Revision Recommendation */}
          <div className="flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-slate-950/60 p-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  3. Next Revision
                </span>
                <Lightbulb className="h-4 w-4 text-amber-400" />
              </div>

              <p className="mt-3 text-sm font-semibold text-white">
                {topWeakTopic
                  ? `Revise ${topWeakTopic.topic}`
                  : activeDocument
                  ? `Review ${activeDocument.title}`
                  : "Upload your notes first"}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {topWeakTopic
                  ? topWeakTopic.recommendedAction
                  : activeDocument
                  ? "Generate Smart Notes or ask the AI Study Chatbot a question."
                  : "Drop a PDF, DOCX, or PPTX in Step 1 to unlock AI notes and quizzes."}
              </p>
            </div>

            <Link
              href="/notes"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
            >
              <BookOpenText className="h-3.5 w-3.5" />
              Open Smart Notes
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Learning Progress & Sessions */}
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-slate-950/60 p-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  4. Learning Progress
                </span>
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </div>

              <div className="mt-3 text-2xl font-bold text-white">
                {hasRealPerformance ? `${averageMastery}%` : "0%"}
                <span className="ml-2 text-xs font-medium text-emerald-300">
                  Mastery
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${averageMastery}%` }}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Activity className="h-3 w-3 text-indigo-300" />
                  {totalSessions} study sessions
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  {strongTopics.length} completed topics
                </span>
              </div>
            </div>

            <Link
              href="/study-plan"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
            >
              View Study Plan
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </GlassCard>

      {/* 4. Recent Activity */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Recent Activity</h2>
            <p className="text-xs text-slate-400">
              Your recent uploads, notes, quizzes, and study sessions
            </p>
          </div>
          <StatusBadge variant="neutral" label={`${activities.length} Events`} />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {activities.slice(0, 6).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-slate-950/45 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">
                  {item.title}
                </p>
                <p className="text-xs text-slate-400">
                  {item.subject} • {item.timestamp}
                </p>
              </div>
              <span className="shrink-0 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-300">
                {item.durationLabel}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
