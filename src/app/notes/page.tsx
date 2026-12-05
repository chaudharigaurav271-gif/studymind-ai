"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpenText,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  HelpCircle,
  Layers,
  Lightbulb,
  ListChecks,
  Loader2,
  RotateCw,
  Search,
  Sparkles,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { SAMPLE_SMART_NOTES } from "@/data/sampleData";
import { useStudy } from "@/context/StudyContext";
import { safeFetchJson } from "@/lib/safeFetch";
import { SmartNote } from "@/types/study";

export default function SmartNotesPage() {
  const {
    bookmarkedNoteIds,
    toggleBookmarkNote,
    extractedDocuments,
    activeDocument,
    setActiveDocumentId,
    aiNotesByDocId,
    saveAiNote,
    aiConfigured,
  } = useStudy();

  const [selectedSampleId, setSelectedSampleId] = useState(
    SAMPLE_SMART_NOTES[0].id
  );
  const [viewMode, setViewMode] = useState<"ai" | "sample">(
    activeDocument ? "ai" : "sample"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [studyMode, setStudyMode] = useState<"notes" | "flashcards">("notes");
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [masteredCardIds, setMasteredCardIds] = useState<string[]>([]);

  const aiNoteForActiveDoc = activeDocument
    ? aiNotesByDocId[activeDocument.id] ?? null
    : null;

  const activeNote: SmartNote = useMemo(() => {
    if (viewMode === "ai" && aiNoteForActiveDoc) {
      return aiNoteForActiveDoc;
    }
    return (
      SAMPLE_SMART_NOTES.find((n) => n.id === selectedSampleId) ??
      SAMPLE_SMART_NOTES[0]
    );
  }, [viewMode, aiNoteForActiveDoc, selectedSampleId]);

  const handleGenerateAiNotes = async () => {
    if (!activeDocument) return;
    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const result = await safeFetchJson<{
        notes?: {
          title: string;
          simpleExplanation: string;
          summary: string;
          definitions: SmartNote["definitions"];
          keyPoints: SmartNote["keyPoints"];
          examples: SmartNote["examples"];
          examQuestions: NonNullable<SmartNote["examQuestions"]>;
        };
        error?: string;
      }>("/api/ai/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText: activeDocument.extractedText,
          title: activeDocument.title,
          subject: activeDocument.subject,
        }),
      });

      if (!result.ok || !result.data?.notes) {
        setErrorMsg(
          result.error ?? "Failed to generate smart notes using Gemini."
        );
        return;
      }
      const generatedNotes = result.data.notes;

      const newNote: SmartNote = {
        id: `ai-note-${activeDocument.id}`,
        documentId: activeDocument.id,
        title: generatedNotes.title,
        subject: activeDocument.subject,
        sourceLabel: `AI Generated from ${activeDocument.fileName ?? activeDocument.title}`,
        readTime: `${Math.max(2, Math.ceil(activeDocument.wordCount / 220))} min source`,
        updatedAt: "Generated with Gemini AI",
        isSampleData: false,
        simpleExplanation: generatedNotes.simpleExplanation,
        summary: generatedNotes.summary,
        definitions: generatedNotes.definitions,
        keyPoints: generatedNotes.keyPoints,
        examples: generatedNotes.examples,
        examQuestions: generatedNotes.examQuestions,
      };

      saveAiNote(activeDocument.id, newNote);
      setViewMode("ai");
    } catch {
      setErrorMsg("Network error while calling /api/ai/notes.");
    } finally {
      setIsGenerating(false);
    }
  };

  const isBookmarked = bookmarkedNoteIds.includes(activeNote.id);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const flashcards = useMemo(() => {
    const cards: { id: string; tag: string; front: string; back: string }[] = [];
    activeNote.definitions.forEach((d) => {
      cards.push({
        id: `${activeNote.id}-def-${d.id}`,
        tag: d.tag ? `Definition • ${d.tag}` : "Definition",
        front: d.term,
        back: d.definition,
      });
    });
    activeNote.examQuestions?.forEach((eq) => {
      cards.push({
        id: `${activeNote.id}-eq-${eq.id}`,
        tag: "Exam Question",
        front: eq.question,
        back: eq.answerHint,
      });
    });
    activeNote.keyPoints.forEach((kp) => {
      cards.push({
        id: `${activeNote.id}-kp-${kp.id}`,
        tag: "Key Concept",
        front: kp.title,
        back: kp.detail,
      });
    });
    return cards;
  }, [activeNote]);

  const safeCardIndex =
    flashcards.length > 0 ? Math.min(cardIndex, flashcards.length - 1) : 0;
  const currentFlashcard = flashcards[safeCardIndex] ?? null;

  useEffect(() => {
    if (studyMode !== "flashcards" || flashcards.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setCardFlipped((prev) => !prev);
      } else if (e.key === "ArrowRight") {
        setCardIndex((prev) => (prev + 1) % flashcards.length);
        setCardFlipped(false);
      } else if (e.key === "ArrowLeft") {
        setCardIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
        setCardFlipped(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [studyMode, flashcards.length]);

  const filteredDefinitions = useMemo(() => {
    if (!normalizedQuery) return activeNote.definitions;
    return activeNote.definitions.filter(
      (d) =>
        d.term.toLowerCase().includes(normalizedQuery) ||
        d.definition.toLowerCase().includes(normalizedQuery)
    );
  }, [activeNote.definitions, normalizedQuery]);

  const filteredKeyPoints = useMemo(() => {
    if (!normalizedQuery) return activeNote.keyPoints;
    return activeNote.keyPoints.filter(
      (kp) =>
        kp.title.toLowerCase().includes(normalizedQuery) ||
        kp.detail.toLowerCase().includes(normalizedQuery)
    );
  }, [activeNote.keyPoints, normalizedQuery]);

  const filteredExamples = useMemo(() => {
    if (!normalizedQuery) return activeNote.examples;
    return activeNote.examples.filter(
      (ex) =>
        ex.title.toLowerCase().includes(normalizedQuery) ||
        ex.scenario.toLowerCase().includes(normalizedQuery) ||
        ex.takeaway.toLowerCase().includes(normalizedQuery)
    );
  }, [activeNote.examples, normalizedQuery]);

  const buildMarkdown = () => {
    const lines = [
      `# ${activeNote.title} (${activeNote.subject})`,
      `> ${activeNote.sourceLabel}`,
      "",
    ];

    if (activeNote.simpleExplanation) {
      lines.push("## Simple Explanation", activeNote.simpleExplanation, "");
    }

    lines.push(
      "## Summary",
      activeNote.summary,
      "",
      "## Important Definitions",
      ...activeNote.definitions.map((d) => `- **${d.term}**: ${d.definition}`),
      "",
      "## Key Points",
      ...activeNote.keyPoints.map((k) => `- **${k.title}**: ${k.detail}`),
      "",
      "## Examples",
      ...activeNote.examples.map(
        (e) => `- **${e.title}**: ${e.scenario} (Takeaway: ${e.takeaway})`
      )
    );

    if (activeNote.examQuestions && activeNote.examQuestions.length > 0) {
      lines.push(
        "",
        "## Important Exam Questions",
        ...activeNote.examQuestions.map(
          (q, idx) =>
            `${idx + 1}. **${q.question}**\n   - *Hint:* ${q.answerHint}`
        )
      );
    }

    return lines.join("\n");
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([buildMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeName = activeNote.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.download = `${safeName || "studymind-notes"}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <JourneyStepBar currentStep={2} compact />

      <PageHeader
        eyebrow="Step 2 of 6"
        title="AI Smart Notes"
        description="Generate structured study notes from your uploaded document using Gemini AI, or explore curated sample decks."
        badgeText={activeNote.isSampleData ? "Sample Note Deck" : "AI Generated Notes"}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleBookmarkNote(activeNote.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                isBookmarked
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                  : "border-slate-700/80 bg-slate-900/75 text-slate-300 hover:border-indigo-400/50 hover:text-white"
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isBookmarked ? "fill-amber-300 text-amber-300" : ""}`}
              />
              {isBookmarked ? "Saved" : "Save"}
            </button>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/75 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white sm:text-sm"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/75 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white sm:text-sm"
            >
              <Download className="h-4 w-4" />
              Download .md
            </button>

            <Link
              href="/knowledge-map"
              className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white sm:text-sm"
            >
              Next: AI Knowledge Map
              <ArrowRight className="h-4 w-4" />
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

      {/* Active Uploaded Document Generator Bar */}
      {activeDocument ? (
        <GlassCard accent="emerald" className="p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white sm:text-base">
                    Active Material: {activeDocument.fileName ?? activeDocument.title}
                  </span>
                  <StatusBadge
                    variant="strong"
                    label={`${activeDocument.wordCount} words`}
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-300">
                  {aiNoteForActiveDoc
                    ? "AI Smart Notes generated for this document. Click Regenerate to refresh."
                    : "Click Generate AI Notes to extract simple explanations, definitions, key points, and exam questions."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {extractedDocuments.length > 1 && (
                <select
                  aria-label="Select uploaded document"
                  value={activeDocument.id}
                  onChange={(e) => setActiveDocumentId(e.target.value)}
                  className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
                >
                  {extractedDocuments.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.fileName ?? doc.title}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                disabled={isGenerating || aiConfigured === false}
                onClick={handleGenerateAiNotes}
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating with Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {aiNoteForActiveDoc ? "Regenerate AI Notes" : "Generate AI Notes"}
                  </>
                )}
              </button>
            </div>
          </div>
        </GlassCard>
      ) : (
        <DemoNotice
          title="No Uploaded Document Yet"
          description="Upload a PDF, DOCX, PPTX, or paste text in Step 1 to generate AI notes from your own material. Sample decks are shown below."
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <GlassCard className="p-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter definitions, points, examples..."
                className="w-full rounded-xl border border-white/10 bg-[#040711]/75 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-1">
              {[
                { label: "Summary", href: "#section-summary" },
                { label: `Definitions (${filteredDefinitions.length})`, href: "#section-definitions" },
                { label: `Key Points (${filteredKeyPoints.length})`, href: "#section-keypoints" },
                { label: `Examples (${filteredExamples.length})`, href: "#section-examples" },
                ...(activeNote.examQuestions?.length
                  ? [{ label: `Exam Qs (${activeNote.examQuestions.length})`, href: "#section-exam" }]
                  : []),
              ].map((pill) => (
                <a
                  key={pill.href}
                  href={pill.href}
                  className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-indigo-400/45 hover:bg-indigo-500/15 hover:text-white"
                >
                  {pill.label}
                </a>
              ))}
            </div>
          </GlassCard>

          {aiNoteForActiveDoc && (
            <GlassCard className="p-4">
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Your AI Generated Notes
              </h2>
              <button
                type="button"
                onClick={() => setViewMode("ai")}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  viewMode === "ai"
                    ? "border-emerald-400/50 bg-emerald-500/15 text-white"
                    : "border-slate-800 bg-slate-950/45 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="text-sm font-semibold">{aiNoteForActiveDoc.title}</div>
                <div className="mt-1 text-xs text-emerald-300/90">
                  {aiNoteForActiveDoc.subject} • Gemini AI
                </div>
              </button>
            </GlassCard>
          )}

          <GlassCard className="p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Sample Study Decks (Demo)
            </h2>
            <div className="space-y-2.5">
              {SAMPLE_SMART_NOTES.map((note) => {
                const selected =
                  (viewMode === "sample" || !aiNoteForActiveDoc) &&
                  note.id === selectedSampleId;
                const saved = bookmarkedNoteIds.includes(note.id);
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setSelectedSampleId(note.id);
                      setViewMode("sample");
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? "border-indigo-400/50 bg-gradient-to-r from-indigo-500/20 to-violet-500/15 shadow-[0_8px_24px_-12px_rgba(99,102,241,0.6)]"
                        : "border-slate-800/80 bg-slate-950/45 hover:border-slate-700 hover:bg-slate-900/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {note.title}
                      </span>
                      {saved && (
                        <Bookmark className="h-3.5 w-3.5 shrink-0 fill-amber-300 text-amber-300" />
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span>{note.subject}</span>
                      <span>•</span>
                      <span>Sample Data</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>

        {/* Structured Notes Content */}
        <div className="space-y-6 lg:col-span-8">
          <div id="section-summary">
          <GlassCard accent="indigo" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  variant={activeNote.isSampleData ? "demo" : "strong"}
                  label={activeNote.sourceLabel}
                  dot
                />
                <span className="text-xs text-slate-400">
                  {activeNote.readTime} • {activeNote.updatedAt}
                </span>
              </div>

              <div
                role="group"
                aria-label="Study display mode"
                className="inline-flex rounded-xl border border-white/10 bg-[#040711]/75 p-1"
              >
                <button
                  type="button"
                  aria-pressed={studyMode === "notes"}
                  onClick={() => setStudyMode("notes")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    studyMode === "notes"
                      ? "bg-indigo-500 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <BookOpenText className="h-3.5 w-3.5" />
                  Read Notes
                </button>
                <button
                  type="button"
                  aria-pressed={studyMode === "flashcards"}
                  onClick={() => {
                    setStudyMode("flashcards");
                    setCardIndex(0);
                    setCardFlipped(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    studyMode === "flashcards"
                      ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  Flashcards ({flashcards.length})
                </button>
              </div>
            </div>

            <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">
              {activeNote.title}
            </h2>

            {studyMode === "flashcards" && currentFlashcard ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    Card{" "}
                    <strong className="text-white">
                      {safeCardIndex + 1} / {flashcards.length}
                    </strong>{" "}
                    •{" "}
                    <strong className="text-emerald-300">
                      {
                        flashcards.filter((c) =>
                          masteredCardIds.includes(c.id)
                        ).length
                      }
                    </strong>{" "}
                    mastered
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-slate-500">
                    Space to flip • ← / → to navigate
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setCardFlipped((prev) => !prev)}
                  className={`group flex min-h-[220px] w-full flex-col items-center justify-center rounded-2xl border p-6 text-center transition-all duration-300 sm:p-8 ${
                    cardFlipped
                      ? "border-emerald-400/40 bg-gradient-to-br from-emerald-950/35 via-[#070d1f] to-indigo-950/35"
                      : "border-indigo-400/35 bg-gradient-to-br from-indigo-950/35 via-[#060a18] to-violet-950/30 hover:border-indigo-400/60"
                  }`}
                >
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
                    {cardFlipped ? "Answer / Explanation" : currentFlashcard.tag}
                  </span>
                  <p className="mt-4 max-w-xl text-base font-semibold leading-relaxed text-white sm:text-lg">
                    {cardFlipped ? currentFlashcard.back : currentFlashcard.front}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300/90">
                    <RotateCw className="h-3.5 w-3.5" />
                    {cardFlipped ? "Click to see prompt" : "Click to reveal answer"}
                  </span>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCardIndex(
                          (prev) => (prev - 1 + flashcards.length) % flashcards.length
                        );
                        setCardFlipped(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/45 hover:text-white"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCardIndex((prev) => (prev + 1) % flashcards.length);
                        setCardFlipped(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/45 hover:text-white"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const id = currentFlashcard.id;
                      setMasteredCardIds((prev) =>
                        prev.includes(id)
                          ? prev.filter((item) => item !== id)
                          : [...prev, id]
                      );
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                      masteredCardIds.includes(currentFlashcard.id)
                        ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                        : "border-indigo-400/35 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {masteredCardIds.includes(currentFlashcard.id)
                      ? "Mastered"
                      : "Mark Mastered"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {activeNote.simpleExplanation && (
                  <div className="mt-4 rounded-2xl border border-sky-500/25 bg-sky-950/25 p-5">
                    <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                      Simple Explanation
                    </div>
                    <p className="text-sm leading-relaxed text-slate-100 sm:text-base">
                      {activeNote.simpleExplanation}
                    </p>
                  </div>
                )}

                <div className="mt-4 rounded-2xl border border-indigo-500/25 bg-indigo-950/25 p-5">
                  <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                    <Sparkles className="h-4 w-4" />
                    Short Summary
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
                    {activeNote.summary}
                  </p>
                </div>
              </>
            )}
          </GlassCard>
          </div>

          {/* Definitions */}
          <div id="section-definitions">
          <GlassCard className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300">
                  <BookOpenText className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Important Definitions
                  </h3>
                  <p className="text-xs text-slate-400">
                    Core terms to memorize
                  </p>
                </div>
              </div>
              <StatusBadge
                variant="info"
                label={`${filteredDefinitions.length} Terms`}
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {filteredDefinitions.map((def) => (
                <div
                  key={def.id}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 transition hover:border-sky-400/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-sky-200">
                      {def.term}
                    </span>
                    {def.tag && (
                      <span className="rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        {def.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {def.definition}
                  </p>
                </div>
              ))}
            </div>
          </GlassCard>
          </div>

          {/* Key Points */}
          <div id="section-keypoints">
          <GlassCard className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                  <ListChecks className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Key Points
                  </h3>
                  <p className="text-xs text-slate-400">
                    Main concepts & takeaways
                  </p>
                </div>
              </div>
              <StatusBadge
                variant="neutral"
                label={`${filteredKeyPoints.length} Points`}
              />
            </div>

            <div className="space-y-3">
              {filteredKeyPoints.map((kp, index) => (
                <div
                  key={kp.id}
                  className="flex gap-3.5 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4"
                >
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-xs font-bold text-violet-200">
                    {index + 1}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-100">
                      {kp.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {kp.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
          </div>

          {/* Worked Examples */}
          <div id="section-examples">
          <GlassCard className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
                  <Lightbulb className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Examples
                  </h3>
                  <p className="text-xs text-slate-400">
                    Concrete illustrations from the material
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3.5">
              {filteredExamples.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-4"
                >
                  <h4 className="text-sm font-semibold text-emerald-200">
                    {ex.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {ex.scenario}
                  </p>
                  <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-200">
                    <span className="font-semibold text-indigo-300">
                      Takeaway:{" "}
                    </span>
                    {ex.takeaway}
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
          </div>

          {/* Important Exam Questions */}
          {activeNote.examQuestions && activeNote.examQuestions.length > 0 && (
            <div id="section-exam">
            <GlassCard accent="violet" className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300">
                    <HelpCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Important Exam Questions
                    </h3>
                    <p className="text-xs text-slate-400">
                      Click Answer Hint to self-test before revealing
                    </p>
                  </div>
                </div>
                <StatusBadge
                  variant="info"
                  label={`${activeNote.examQuestions.length} Questions`}
                />
              </div>

              <div className="space-y-3">
                {activeNote.examQuestions.map((eq, idx) => (
                  <div
                    key={eq.id}
                    className="rounded-xl border border-white/[0.08] bg-[#040711]/70 p-4 space-y-2.5"
                  >
                    <p className="text-sm font-semibold text-white">
                      Q{idx + 1}. {eq.question}
                    </p>
                    <details className="group">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-[11px] font-semibold text-indigo-200 transition hover:bg-indigo-500/25">
                        <span>Reveal Answer Hint</span>
                      </summary>
                      <div className="mt-2.5 rounded-xl border border-indigo-500/25 bg-indigo-950/30 p-3 text-xs leading-relaxed text-indigo-100">
                        <span className="font-semibold text-indigo-300">
                          Hint:{" "}
                        </span>
                        {eq.answerHint}
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            </GlassCard>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
