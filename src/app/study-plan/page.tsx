"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenText,
  CalendarCheck2,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  HelpCircle,
  Loader2,
  MessageSquareQuote,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { SAMPLE_TOPICS_PERFORMANCE } from "@/data/sampleData";
import { useStudy } from "@/context/StudyContext";
import { safeFetchJson } from "@/lib/safeFetch";
import { AiStudyPlan } from "@/types/study";

export default function PersonalStudyPlanPage() {
  const {
    activeDocument,
    realTopicPerformances,
    quizAttempts,
    completedPlanTaskIds,
    togglePlanTask,
    dailyStudyMinutes,
    setDailyStudyMinutes,
    aiStudyPlan,
    saveAiStudyPlan,
    aiConfigured,
    logDemoPractice,
  } = useStudy();

  const [planDays, setPlanDays] = useState<3 | 5 | 7>(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasRealQuizData = realTopicPerformances.length > 0;
  const sourceTopics = hasRealQuizData
    ? realTopicPerformances
    : SAMPLE_TOPICS_PERFORMANCE;

  const missedConcepts = useMemo(() => {
    const all = quizAttempts.flatMap((a) => a.missedConcepts);
    return Array.from(new Set(all));
  }, [quizAttempts]);

  // Rule-based preview when AI plan hasn't been generated yet
  const fallbackPlan: AiStudyPlan = useMemo(() => {
    const sorted = [...sourceTopics].sort(
      (a, b) => a.masteryScore - b.masteryScore
    );
    const slice = sorted.slice(0, planDays);

    return {
      id: `fallback-${planDays}-${dailyStudyMinutes}-${hasRealQuizData ? "real" : "sample"}`,
      documentTitle: activeDocument?.title,
      generatedAt: "Preview",
      overview: hasRealQuizData
        ? "Ordered from your lowest-scoring quiz topics to your strongest topics. Click Generate AI Study Plan for custom Gemini tasks and practice questions."
        : "Sample preview schedule. Take a quiz in Step 4 and click Generate AI Study Plan to personalize this with Gemini AI.",
      isSampleOrRuleBased: true,
      tasks: slice.map((item, idx) => ({
        id: `preview-${item.id}-${planDays}`,
        dayLabel: `Day ${idx + 1}`,
        topic: item.topic,
        priority: item.level,
        durationMinutes:
          item.level === "weak"
            ? dailyStudyMinutes
            : item.level === "medium"
            ? Math.max(20, Math.round(dailyStudyMinutes * 0.75))
            : Math.max(15, Math.round(dailyStudyMinutes * 0.5)),
        revisionTask: item.recommendedAction,
        practiceQuestion: `Explain "${item.topic}" in 3 simple sentences without looking at your notes.`,
      })),
    };
  }, [sourceTopics, planDays, dailyStudyMinutes, hasRealQuizData, activeDocument?.title]);

  const activePlan = aiStudyPlan ?? fallbackPlan;

  const completedInPlan = activePlan.tasks.filter((task) =>
    completedPlanTaskIds.includes(task.id)
  ).length;

  const completionPercent = Math.round(
    (completedInPlan / Math.max(1, activePlan.tasks.length)) * 100
  );

  const handleExportPlan = () => {
    const lines = [
      `# Personal Study Plan${activePlan.documentTitle ? ` — ${activePlan.documentTitle}` : ""}`,
      `> ${activePlan.overview}`,
      `> Progress: ${completedInPlan}/${activePlan.tasks.length} tasks (${completionPercent}%)`,
      "",
      ...activePlan.tasks.map((task) => {
        const done = completedPlanTaskIds.includes(task.id) ? "x" : " ";
        return [
          `## [${done}] ${task.dayLabel}: ${task.topic} (${task.durationMinutes} min • ${task.priority.toUpperCase()})`,
          `- **Revision Task:** ${task.revisionTask}`,
          `- **Practice Question:** ${task.practiceQuestion}`,
          "",
        ].join("\n");
      }),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "studymind-study-plan.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleGenerateAiPlan = async () => {
    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const result = await safeFetchJson<{
        plan?: AiStudyPlan;
        error?: string;
      }>("/api/ai/study-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topics: sourceTopics.map((t) => ({
            topic: t.topic,
            subject: t.subject,
            masteryScore: t.masteryScore,
            level: t.level,
          })),
          missedConcepts,
          dailyMinutes: dailyStudyMinutes,
          planDays,
          documentTitle: activeDocument?.title,
        }),
      });

      if (!result.ok || !result.data?.plan) {
        setErrorMsg(
          result.error ?? "Failed to generate personal AI study plan."
        );
        return;
      }

      saveAiStudyPlan(result.data.plan);
    } catch {
      setErrorMsg("Network error while calling /api/ai/study-plan.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <JourneyStepBar currentStep={6} compact />

      <PageHeader
        eyebrow="Step 6 of 6"
        title="Personal AI Study Plan"
        description="Build a day-by-day revision schedule prioritized around your weakest topics and latest quiz results."
        badgeText={
          aiStudyPlan
            ? "Gemini AI Study Plan"
            : hasRealQuizData
            ? "Quiz-Based Preview"
            : "Sample Preview"
        }
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isGenerating || aiConfigured === false}
              onClick={handleGenerateAiPlan}
              className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Plan...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {aiStudyPlan ? "Update AI Study Plan" : "Generate AI Study Plan"}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportPlan}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white sm:text-sm"
            >
              <Download className="h-4 w-4" />
              Export .md
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white sm:text-sm"
            >
              <RefreshCw className="h-4 w-4" />
              Dashboard
            </Link>
          </div>
        }
      />

      <AiSetupBanner />

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!aiStudyPlan && (
        <DemoNotice
          title={hasRealQuizData ? "Rule-Based Preview" : "Sample Schedule Preview"}
          description={activePlan.overview}
        />
      )}

      {/* Controls + Progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard accent="indigo" className="p-6 lg:col-span-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Customize Study Pace
              </h2>
              <p className="text-xs text-slate-400">
                {hasRealQuizData
                  ? `Using your real quiz performance (${realTopicPerformances.length} topics analyzed)`
                  : "Using sample baseline topics until you complete a Smart Quiz in Step 4"}
              </p>
            </div>
            <StatusBadge
              variant="info"
              label={`${completedInPlan} / ${activePlan.tasks.length} Done`}
            />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Study Window
              </span>
              <div className="flex gap-2">
                {([3, 5, 7] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setPlanDays(days)}
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      planDays === days
                        ? "border-indigo-400/55 bg-indigo-500/20 text-white"
                        : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white"
                    }`}
                  >
                    {days} Days
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Daily Study Time
              </span>
              <div className="flex gap-2">
                {[30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyStudyMinutes(mins)}
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      dailyStudyMinutes === mins
                        ? "border-violet-400/55 bg-violet-500/20 text-white"
                        : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white"
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>
          </div>

          {aiStudyPlan && (
            <div className="mt-4 rounded-xl border border-indigo-500/25 border-l-2 border-l-indigo-400 bg-indigo-950/25 p-3.5 text-xs leading-relaxed text-indigo-100">
              <span className="font-semibold text-indigo-300">
                AI Plan Strategy:{" "}
              </span>
              {aiStudyPlan.overview}
            </div>
          )}
        </GlassCard>

        <GlassCard accent="violet" className="flex flex-col justify-between p-6 lg:col-span-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
                <CalendarCheck2 className="h-4 w-4" />
                Plan Completion
              </div>
              <div className="mt-2 text-3xl font-bold text-white">
                {completionPercent}%
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Check off tasks below. Progress saves automatically.
              </p>
            </div>
            <ProgressRing
              value={completionPercent}
              size={76}
              strokeWidth={7}
              label={`${completedInPlan}/${activePlan.tasks.length}`}
            />
          </div>

          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Daily Tasks */}
      <div className="space-y-3">
        {activePlan.tasks.map((task) => {
          const isDone = completedPlanTaskIds.includes(task.id);
          return (
            <GlassCard
              key={task.id}
              hover
              className={`p-5 ${
                isDone ? "border-emerald-500/35 bg-emerald-950/10" : ""
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      togglePlanTask(task.id);
                      if (!isDone) {
                        logDemoPractice(
                          `Completed ${task.dayLabel}: ${task.topic}`,
                          "Study Plan",
                          "plan"
                        );
                      }
                    }}
                    aria-label={`Mark ${task.topic} as ${isDone ? "incomplete" : "complete"}`}
                    className="mt-0.5 shrink-0 text-indigo-300 transition hover:scale-105"
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                    ) : (
                      <Circle className="h-6 w-6 text-slate-500 hover:text-indigo-300" />
                    )}
                  </button>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs font-bold text-indigo-200">
                        {task.dayLabel}
                      </span>
                      <StatusBadge
                        variant={task.priority}
                        label={
                          task.priority === "weak"
                            ? "High Priority (Weak)"
                            : task.priority === "medium"
                            ? "Medium Priority"
                            : "Quick Refresh"
                        }
                        dot
                      />
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        {task.durationMinutes} min
                      </span>
                    </div>

                    <h3
                      className={`text-base font-semibold ${
                        isDone ? "text-slate-400 line-through" : "text-white"
                      }`}
                    >
                      {task.topic}
                    </h3>

                    <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {task.revisionTask}
                    </p>

                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/55 px-3.5 py-2.5 text-xs text-indigo-200">
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-300">
                        <HelpCircle className="h-3.5 w-3.5" />
                        Practice Question:{" "}
                      </span>
                      {task.practiceQuestion}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
                  <Link
                    href="/notes"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/75 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
                  >
                    <BookOpenText className="h-3.5 w-3.5" />
                    Notes
                  </Link>
                  <Link
                    href={`/teach?mode=teach&topic=${encodeURIComponent(task.topic)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30 hover:text-white"
                  >
                    <MessageSquareQuote className="h-3.5 w-3.5" />
                    Practice
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
