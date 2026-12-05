"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquareQuote,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { SAMPLE_QUIZ_QUESTIONS, SAMPLE_TEACH_TOPICS } from "@/data/sampleData";
import { useStudy } from "@/context/StudyContext";
import {
  QuizAnswerDetail,
  QuizDifficulty,
  SmartQuizQuestion,
  TeachEvaluationResult,
} from "@/types/study";

type QuizMode = "mcq" | "teach";

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function TeachMeContent() {
  const searchParams = useSearchParams();
  const initialTopicParam = searchParams.get("topic");
  const {
    activeDocument,
    aiQuizzesByDocId,
    saveAiQuiz,
    recordQuizAttempt,
    logDemoPractice,
    aiConfigured,
  } = useStudy();

  const initialSampleTopic =
    SAMPLE_TEACH_TOPICS.find((t) => t.id === initialTopicParam)?.id ??
    SAMPLE_TEACH_TOPICS[0].id;

  const [mode, setMode] = useState<QuizMode>("mcq");
  const [sourceChoice, setSourceChoice] = useState<"ai" | "sample">(
    activeDocument ? "ai" : "sample"
  );
  const [selectedSampleId, setSelectedSampleId] = useState(initialSampleTopic);
  const [difficulty, setDifficulty] = useState<"mixed" | QuizDifficulty>("mixed");

  // AI Quiz generation state
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  // Active Quiz answering + timer state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [showIncorrectOnly, setShowIncorrectOnly] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Teach Me Mode state
  const [teachTopicInput, setTeachTopicInput] = useState("");
  const [explanation, setExplanation] = useState("");
  const [isEvaluatingTeach, setIsEvaluatingTeach] = useState(false);
  const [teachError, setTeachError] = useState<string | null>(null);
  const [aiTeachResult, setAiTeachResult] =
    useState<TeachEvaluationResult | null>(null);

  const aiQuestionsForDoc = activeDocument
    ? aiQuizzesByDocId[activeDocument.id] ?? null
    : null;

  const activeSampleTopic =
    SAMPLE_TEACH_TOPICS.find((t) => t.id === selectedSampleId) ??
    SAMPLE_TEACH_TOPICS[0];

  const activeQuestions: SmartQuizQuestion[] = useMemo(() => {
    if (sourceChoice === "ai" && aiQuestionsForDoc && aiQuestionsForDoc.length > 0) {
      return difficulty === "mixed"
        ? aiQuestionsForDoc
        : aiQuestionsForDoc.filter((q) => (q.difficulty ?? "medium") === difficulty);
    }

    const base = SAMPLE_QUIZ_QUESTIONS.filter(
      (q) => q.topicId === activeSampleTopic.id
    );
    return base.map((q, idx) => ({
      ...q,
      difficulty:
        q.difficulty ?? (idx === 0 ? "easy" : idx === 1 ? "medium" : "hard"),
    }));
  }, [sourceChoice, aiQuestionsForDoc, difficulty, activeSampleTopic.id]);

  // Quiz timer runs while quiz mode is active and not yet submitted
  useEffect(() => {
    if (mode !== "mcq" || quizSubmitted || activeQuestions.length === 0) {
      return;
    }
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, quizSubmitted, activeQuestions.length]);

  const allAnswered =
    activeQuestions.length > 0 &&
    activeQuestions.every((q) => selectedAnswers[q.id] !== undefined);

  const answerDetails: QuizAnswerDetail[] = useMemo(() => {
    return activeQuestions.map((q) => {
      const chosen = selectedAnswers[q.id] ?? -1;
      return {
        questionId: q.id,
        question: q.question,
        options: q.options,
        selectedIndex: chosen,
        correctIndex: q.correctIndex,
        isCorrect: chosen === q.correctIndex,
        conceptTag: q.conceptTag,
        explanation: q.explanation,
        difficulty: q.difficulty,
      };
    });
  }, [activeQuestions, selectedAnswers]);

  const quizScore = answerDetails.filter((a) => a.isCorrect).length;
  const incorrectAnswers = answerDetails.filter((a) => !a.isCorrect);
  const missedConcepts = Array.from(
    new Set(incorrectAnswers.map((a) => a.conceptTag))
  );

  const handleGenerateAiQuiz = async () => {
    if (!activeDocument) return;
    setQuizError(null);
    setIsGeneratingQuiz(true);

    try {
      const res = await fetch("/api/ai/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText: activeDocument.extractedText,
          title: activeDocument.title,
          subject: activeDocument.subject,
          difficulty,
          count: 6,
        }),
      });

      const payload = (await res.json()) as {
        questions?: Omit<SmartQuizQuestion, "topicId">[];
        error?: string;
      };

      if (!res.ok || !payload.questions) {
        setQuizError(payload.error ?? "Failed to generate quiz with Gemini.");
        return;
      }

      const mapped: SmartQuizQuestion[] = payload.questions.map((q) => ({
        ...q,
        topicId: activeDocument.id,
      }));

      saveAiQuiz(activeDocument.id, mapped);
      setSourceChoice("ai");
      setSelectedAnswers({});
      setQuizSubmitted(false);
      setShowIncorrectOnly(false);
      setElapsedSeconds(0);
    } catch {
      setQuizError("Network error while calling /api/ai/quiz.");
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allAnswered) return;
    setQuizSubmitted(true);

    const isAiDoc = sourceChoice === "ai" && Boolean(activeDocument);
    recordQuizAttempt({
      documentId: isAiDoc ? activeDocument?.id : undefined,
      topicId: isAiDoc ? activeDocument!.id : activeSampleTopic.id,
      topicTitle: isAiDoc ? activeDocument!.title : activeSampleTopic.topic,
      subject: isAiDoc ? activeDocument!.subject : activeSampleTopic.subject,
      score: quizScore,
      total: activeQuestions.length,
      missedConcepts,
      answers: answerDetails,
    });
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setShowIncorrectOnly(false);
    setElapsedSeconds(0);
  };

  const handleEvaluateTeachMe = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeachError(null);
    setAiTeachResult(null);

    if (explanation.trim().length < 15) {
      setTeachError("Please write at least 15 characters in your own words.");
      return;
    }

    const topicName =
      teachTopicInput.trim() ||
      (activeDocument ? activeDocument.title : activeSampleTopic.topic);

    setIsEvaluatingTeach(true);
    try {
      const res = await fetch("/api/ai/teach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topicName,
          studentExplanation: explanation.trim(),
          documentText: activeDocument?.extractedText,
          expectedConcepts: activeDocument
            ? undefined
            : activeSampleTopic.expectedConcepts.map((c) => c.label),
        }),
      });

      const payload = (await res.json()) as {
        evaluation?: TeachEvaluationResult;
        error?: string;
      };

      if (!res.ok || !payload.evaluation) {
        setTeachError(
          payload.error ?? "Could not analyze your explanation with Gemini."
        );
        return;
      }

      setAiTeachResult(payload.evaluation);
      logDemoPractice(
        `Teach Me AI check: ${topicName} (${payload.evaluation.scorePercent}%)`,
        activeDocument?.subject ?? activeSampleTopic.subject,
        "teach"
      );
    } catch {
      setTeachError("Network error while analyzing your explanation.");
    } finally {
      setIsEvaluatingTeach(false);
    }
  };

  const wordCount = explanation.trim()
    ? explanation.trim().split(/\s+/).length
    : 0;

  const displayedQuestions =
    quizSubmitted && showIncorrectOnly
      ? activeQuestions.filter((q) => selectedAnswers[q.id] !== q.correctIndex)
      : activeQuestions;

  return (
    <div className="space-y-6">
      <JourneyStepBar currentStep={4} compact />

      <PageHeader
        eyebrow="Step 4 of 6"
        title="AI Smart Quiz & Teach Me Mode"
        description="Generate MCQs from your uploaded material or explain a topic in your own words. Every quiz updates your Weakness Detector."
        badgeText={
          sourceChoice === "ai" && aiQuestionsForDoc
            ? "AI Generated Quiz"
            : "Sample Practice"
        }
        action={
          <Link
            href="/weakness"
            className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white sm:text-sm"
          >
            Next: Detect Weak Topics
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <AiSetupBanner />

      {/* Top Mode & Source Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex self-start rounded-xl border border-slate-800 bg-slate-950/75 p-1">
          <button
            type="button"
            aria-pressed={mode === "mcq"}
            onClick={() => setMode("mcq")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === "mcq"
                ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ClipboardCheck className="h-4 w-4" />
            AI Smart Quiz
          </button>
          <button
            type="button"
            aria-pressed={mode === "teach"}
            onClick={() => setMode("teach")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === "teach"
                ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <MessageSquareQuote className="h-4 w-4" />
            Teach Me Mode
          </button>
        </div>

        {/* Difficulty & Timer Pill */}
        {mode === "mcq" && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Quiz difficulty"
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#040711]/75 p-1"
            >
              {(["mixed", "easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={difficulty === lvl}
                  onClick={() => {
                    setDifficulty(lvl);
                    handleResetQuiz();
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    difficulty === lvl
                      ? "bg-indigo-500 text-white shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#040711]/75 px-3 py-2 text-xs font-mono text-indigo-200">
              <Clock className="h-3.5 w-3.5 text-indigo-400" />
              <span>{formatElapsed(elapsedSeconds)}</span>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#040711]/75 px-3 py-2 text-xs font-medium text-slate-300">
              <span className="font-semibold text-white">
                {Object.keys(selectedAnswers).length}
              </span>{" "}
              of {activeQuestions.length} answered
            </div>

            {activeDocument && (
              <button
                type="button"
                disabled={isGeneratingQuiz || aiConfigured === false}
                onClick={handleGenerateAiQuiz}
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                {isGeneratingQuiz ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Quiz...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {aiQuestionsForDoc ? "Regenerate AI Quiz" : "Generate AI Quiz"}
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Topic/Source Selector Strip */}
      <div className="flex flex-wrap gap-2">
        {activeDocument && aiQuestionsForDoc && (
          <button
            type="button"
            onClick={() => {
              setSourceChoice("ai");
              handleResetQuiz();
            }}
            className={`rounded-xl border px-4 py-2 text-left transition ${
              sourceChoice === "ai"
                ? "border-emerald-400/55 bg-emerald-500/15 text-white"
                : "border-slate-800 bg-slate-900/65 text-slate-400 hover:text-white"
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Your Document (AI Quiz)
            </div>
            <div className="text-sm font-semibold">{activeDocument.title}</div>
          </button>
        )}

        {SAMPLE_TEACH_TOPICS.map((item) => {
          const active =
            (sourceChoice === "sample" || !aiQuestionsForDoc) &&
            item.id === activeSampleTopic.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSourceChoice("sample");
                setSelectedSampleId(item.id);
                handleResetQuiz();
              }}
              className={`rounded-xl border px-4 py-2 text-left transition ${
                active
                  ? "border-indigo-400/55 bg-gradient-to-r from-indigo-500/25 to-violet-500/20 text-white"
                  : "border-slate-800 bg-slate-900/65 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              <div className="text-[10px] font-medium uppercase tracking-wider text-indigo-300/80">
                Sample • {item.subject}
              </div>
              <div className="text-sm font-semibold">{item.topic}</div>
            </button>
          );
        })}
      </div>

      {quizError && mode === "mcq" && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{quizError}</span>
        </div>
      )}

      {/* MODE 1: Multiple Choice Smart Quiz */}
      {mode === "mcq" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleQuizSubmit} className="space-y-4 lg:col-span-8">
            {displayedQuestions.length === 0 ? (
              <GlassCard className="p-8 text-center text-sm text-slate-400">
                No questions match the selected filter.{" "}
                {showIncorrectOnly && "You got every question right!"}
              </GlassCard>
            ) : (
              displayedQuestions.map((q, idx) => {
                const chosen = selectedAnswers[q.id];
                const isCorrect = chosen === q.correctIndex;

                return (
                  <GlassCard key={q.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                        Question {idx + 1} of {displayedQuestions.length}
                      </span>
                      <div className="flex items-center gap-2">
                        {q.difficulty && (
                          <StatusBadge
                            variant={
                              q.difficulty === "easy"
                                ? "strong"
                                : q.difficulty === "medium"
                                ? "medium"
                                : "weak"
                            }
                            label={q.difficulty.toUpperCase()}
                          />
                        )}
                        <StatusBadge variant="neutral" label={q.conceptTag} />
                      </div>
                    </div>

                    <h3 className="mt-2.5 text-base font-semibold text-white">
                      {q.question}
                    </h3>

                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = chosen === optIdx;
                        const showRight =
                          quizSubmitted && optIdx === q.correctIndex;
                        const showWrong =
                          quizSubmitted && isSelected && optIdx !== q.correctIndex;
                        const letter = String.fromCharCode(65 + optIdx);

                        return (
                          <button
                            key={`${q.id}-${optIdx}`}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [q.id]: optIdx,
                              }))
                            }
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                              showRight
                                ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-100"
                                : showWrong
                                ? "border-rose-400/60 bg-rose-500/15 text-rose-100"
                                : isSelected
                                ? "border-indigo-400/60 bg-indigo-500/20 text-white shadow-[0_0_20px_-8px_rgba(99,102,241,0.5)]"
                                : "border-white/10 bg-[#040711]/60 text-slate-300 hover:border-indigo-400/35 hover:text-white"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                                  showRight
                                    ? "bg-emerald-500/25 text-emerald-200"
                                    : showWrong
                                    ? "bg-rose-500/25 text-rose-200"
                                    : isSelected
                                    ? "bg-indigo-500 text-white"
                                    : "bg-white/[0.06] text-slate-400"
                                }`}
                              >
                                {letter}
                              </span>
                              <span className="leading-snug">{opt}</span>
                            </div>
                            {showRight && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                            )}
                            {showWrong && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div
                        className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                          isCorrect
                            ? "border-emerald-500/30 bg-emerald-950/20 text-emerald-200"
                            : "border-amber-500/30 bg-amber-950/20 text-amber-100"
                        }`}
                      >
                        <span className="font-semibold">
                          {isCorrect ? "Correct: " : "Explanation: "}
                        </span>
                        {q.explanation}
                      </div>
                    )}
                  </GlassCard>
                );
              })
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleResetQuiz}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                Retake Quiz
              </button>

              {!quizSubmitted && activeQuestions.length > 0 && (
                <button
                  type="submit"
                  disabled={!allAnswered}
                  className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Sparkles className="h-4 w-4" />
                  Submit Quiz & Analyze Results
                </button>
              )}
            </div>
          </form>

          {/* Quiz Final Result Panel */}
          <div className="lg:col-span-4">
            <GlassCard accent="violet" className="sticky top-6 p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  Quiz Result
                </h3>
                <StatusBadge
                  variant={quizSubmitted ? "strong" : "neutral"}
                  label={quizSubmitted ? "Recorded" : "In Progress"}
                  dot
                />
              </div>

              {!quizSubmitted ? (
                <div className="mt-4 space-y-3">
                  <p className="text-sm text-slate-300">
                    Answer all {activeQuestions.length} questions and submit to
                    calculate your score and detect weak topics.
                  </p>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs text-slate-400">
                    Progress:{" "}
                    <span className="font-semibold text-indigo-300">
                      {Object.keys(selectedAnswers).length} /{" "}
                      {activeQuestions.length} answered
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {(() => {
                    const pct = Math.round(
                      (quizScore / Math.max(1, activeQuestions.length)) * 100
                    );
                    const circumference = 213.6;
                    const dashOffset =
                      circumference - (pct / 100) * circumference;
                    return (
                      <div className="flex items-center gap-4 rounded-2xl border border-indigo-500/30 bg-indigo-950/30 p-4">
                        <div className="relative h-20 w-20 shrink-0">
                          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                            <circle
                              cx="40"
                              cy="40"
                              r="34"
                              fill="none"
                              stroke="rgba(148, 163, 184, 0.16)"
                              strokeWidth="7"
                            />
                            <circle
                              cx="40"
                              cy="40"
                              r="34"
                              fill="none"
                              stroke="#6366F1"
                              strokeDasharray={circumference}
                              strokeDashoffset={dashOffset}
                              strokeLinecap="round"
                              strokeWidth="7"
                            />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="font-mono text-base font-bold text-white">
                              {pct}%
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                            Session Result
                          </div>
                          <div className="text-2xl font-extrabold text-white">
                            {quizScore} / {activeQuestions.length}
                          </div>
                          <div className="mt-0.5 text-xs font-mono text-slate-300">
                            Time: {formatElapsed(elapsedSeconds)}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {incorrectAnswers.length > 0 ? (
                    <div className="space-y-2.5">
                      <div className="rounded-xl border border-rose-500/25 bg-rose-950/20 p-3.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                          Topics to Review ({missedConcepts.length})
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {missedConcepts.map((c) => (
                            <StatusBadge key={c} variant="weak" label={c} />
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowIncorrectOnly((prev) => !prev)}
                        className="w-full rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/25"
                      >
                        {showIncorrectOnly
                          ? "Show All Questions"
                          : `Review Incorrect Answers (${incorrectAnswers.length})`}
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3.5 text-xs text-emerald-200">
                      100% score! Every question answered correctly.
                    </div>
                  )}

                  <div className="space-y-2 pt-2">
                    <Link
                      href="/weakness"
                      className="gradient-border-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white sm:text-sm"
                    >
                      Step 5: Detect Weak Topics
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/study-plan"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/75 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
                    >
                      Step 6: Personal Study Plan
                    </Link>
                  </div>
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}

      {/* MODE 2: AI Teach Me Mode */}
      {mode === "teach" && (
        <div className="space-y-5">
          {!activeDocument && (
            <DemoNotice
              title="Teach Me Mode"
              description="Write an explanation for any topic below and click Analyze with Gemini AI for missing concepts, corrections, and study tips."
            />
          )}

          {teachError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{teachError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <GlassCard accent="indigo" className="p-6 lg:col-span-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                    <MessageSquareQuote className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      Explain in Your Own Words
                    </h2>
                    <p className="text-xs text-slate-400">
                      Gemini will check what you missed or got wrong
                    </p>
                  </div>
                </div>
                <StatusBadge
                  variant="info"
                  label={activeDocument?.subject ?? activeSampleTopic.subject}
                />
              </div>

              <div className="mt-4">
                <label
                  htmlFor="teach-topic-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Topic You Are Explaining
                </label>
                <input
                  id="teach-topic-name"
                  type="text"
                  value={teachTopicInput}
                  onChange={(e) => setTeachTopicInput(e.target.value)}
                  placeholder={
                    activeDocument
                      ? `Default: ${activeDocument.title}`
                      : `Default: ${activeSampleTopic.topic}`
                  }
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/75 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>

              {!activeDocument && (
                <div className="mt-3 rounded-xl border border-indigo-500/25 bg-indigo-950/25 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                    Sample Guiding Question
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {activeSampleTopic.promptQuestion}
                  </p>
                </div>
              )}

              <form onSubmit={handleEvaluateTeachMe} className="mt-4 space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="teach-textarea"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                    >
                      Your Explanation
                    </label>
                    <span className="rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-indigo-200">
                      {wordCount} words
                    </span>
                  </div>
                  <textarea
                    id="teach-textarea"
                    rows={8}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Explain the topic as simply as you can in your own words..."
                    className="w-full resize-y rounded-xl border border-slate-700/80 bg-slate-950/75 p-4 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setExplanation("");
                      setAiTeachResult(null);
                      setTeachError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-400 transition hover:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear
                  </button>

                  <button
                    type="submit"
                    disabled={
                      isEvaluatingTeach ||
                      explanation.trim().length < 15 ||
                      aiConfigured === false
                    }
                    className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                  >
                    {isEvaluatingTeach ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing Explanation...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Analyze with Gemini AI
                      </>
                    )}
                  </button>
                </div>
              </form>
            </GlassCard>

            {/* AI Feedback Result Panel */}
            <GlassCard accent="violet" className="p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-violet-300" />
                  <h3 className="text-base font-semibold text-white">
                    AI Tutor Feedback
                  </h3>
                </div>
                {aiTeachResult && (
                  <StatusBadge
                    variant={
                      aiTeachResult.scorePercent >= 80
                        ? "strong"
                        : aiTeachResult.scorePercent >= 60
                        ? "medium"
                        : "weak"
                    }
                    label={`${aiTeachResult.scorePercent}% Clarity`}
                    dot
                  />
                )}
              </div>

              {!aiTeachResult ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-700/80 bg-slate-950/45 p-8 text-center">
                  <p className="text-sm text-slate-300">
                    Write your explanation on the left and click{" "}
                    <strong className="text-indigo-200">
                      Analyze with Gemini AI
                    </strong>{" "}
                    to receive missing concepts, corrections, a simple explanation,
                    and improvement tips.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl border border-violet-500/25 border-l-2 border-l-violet-400 bg-violet-950/25 p-3.5 text-xs leading-relaxed text-violet-100 sm:text-sm">
                    {aiTeachResult.overallSummary}
                  </div>

                  {aiTeachResult.missingConcepts.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
                        Missing Concepts
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {aiTeachResult.missingConcepts.map((mc) => (
                          <StatusBadge key={mc} variant="weak" label={mc} />
                        ))}
                      </div>
                    </div>
                  )}

                  {aiTeachResult.corrections.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                        Corrections
                      </h4>
                      <ul className="space-y-1.5 text-xs text-slate-200 sm:text-sm">
                        {aiTeachResult.corrections.map((c) => (
                          <li key={c} className="flex items-start gap-2">
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-3.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                      Simple Explanation
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
                      {aiTeachResult.simpleExplanation}
                    </p>
                  </div>

                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      How to Improve
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-300 sm:text-sm">
                      {aiTeachResult.improvements.map((imp) => (
                        <li key={imp} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{imp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-indigo-500/25 bg-indigo-950/25 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      <HelpCircle className="h-3.5 w-3.5" />
                      Follow-Up Check
                    </div>
                    <p className="mt-1 text-xs text-slate-200 sm:text-sm">
                      {aiTeachResult.followUpQuestion}
                    </p>
                  </div>
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeachMePage() {
  return (
    <Suspense
      fallback={
        <div className="glass-panel rounded-2xl p-8 text-sm text-slate-400">
          Loading AI Smart Quiz & Teach Me Mode...
        </div>
      }
    >
      <TeachMeContent />
    </Suspense>
  );
}
