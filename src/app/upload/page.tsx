"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardPaste,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Sparkles,
  Trash2,
  UploadCloud,
  Youtube,
} from "lucide-react";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { GlassCard } from "@/components/ui/GlassCard";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useStudy } from "@/context/StudyContext";
import { formatFileSize, validateStudyDocumentFile } from "@/lib/pdfUpload";
import { safeFetchJson } from "@/lib/safeFetch";
import type { ExtractedDocument } from "@/types/study";

type UploadTab = "file" | "youtube" | "text";

const SUBJECT_PRESETS = [
  "Operating Systems",
  "Computer Networks",
  "Database Systems",
  "Data Structures & Algorithms",
  "Machine Learning",
  "General Studies",
];

export default function UploadPage() {
  const {
    extractedDocuments,
    activeDocument,
    setActiveDocumentId,
    addExtractedDocument,
    removeExtractedDocument,
  } = useStudy();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<UploadTab>("file");
  const [subject, setSubject] = useState("Operating Systems");
  const [isDragging, setIsDragging] = useState(false);

  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
  } | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // YouTube & Pasted Text state
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [pastedTitle, setPastedTitle] = useState("");
  const [pastedText, setPastedText] = useState("");

  // Extracted text page preview filter
  const [previewPageIndex, setPreviewPageIndex] = useState<number | "all">("all");

  const handleFileUpload = async (file: File) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setSelectedFile({ name: file.name, size: file.size });

    const validation = validateStudyDocumentFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!validation.valid) {
      setErrorMessage(validation.error ?? "Invalid file format.");
      return;
    }

    setIsExtracting(true);
    setProgressPercent(25);
    setStatusMessage(`Uploading and reading "${file.name}"...`);

    const progressTimer = window.setInterval(() => {
      setProgressPercent((prev) => (prev < 88 ? prev + 9 : prev));
    }, 220);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("subject", subject.trim() || "General Studies");

      const result = await safeFetchJson<{
        document?: ExtractedDocument;
        error?: string;
      }>("/api/extract", {
        method: "POST",
        body: formData,
      });

      if (!result.ok || !result.data?.document) {
        throw new Error(result.error ?? "Failed to extract text from file.");
      }

      const doc = result.data.document;
      setProgressPercent(100);
      addExtractedDocument(doc);
      setPreviewPageIndex("all");
      setStatusMessage(
        `Extracted ${doc.wordCount.toLocaleString()} words across ${
          doc.pageCount
        } ${doc.pageCount === 1 ? "page" : "pages"} from "${file.name}".`
      );
    } catch (err) {
      setProgressPercent(0);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not extract text from the uploaded file."
      );
    } finally {
      window.clearInterval(progressTimer);
      setIsExtracting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
    e.target.value = "";
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
  };

  const handleYoutubeExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!youtubeUrl.trim()) {
      setErrorMessage("Please paste a valid YouTube lecture URL.");
      return;
    }

    setIsExtracting(true);
    setProgressPercent(35);
    setStatusMessage("Fetching YouTube lecture transcript...");

    try {
      const result = await safeFetchJson<{
        document?: ExtractedDocument;
        error?: string;
      }>("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "youtube",
          url: youtubeUrl.trim(),
          title: youtubeTitle.trim() || undefined,
          subject: subject.trim() || "General Studies",
        }),
      });

      if (!result.ok || !result.data?.document) {
        throw new Error(
          result.error ?? "Failed to fetch captions from this YouTube video."
        );
      }

      const doc = result.data.document;
      setProgressPercent(100);
      addExtractedDocument(doc);
      setPreviewPageIndex("all");
      setYoutubeUrl("");
      setYoutubeTitle("");
      setStatusMessage(
        `Extracted ${doc.wordCount.toLocaleString()} words from "${doc.title}".`
      );
    } catch (err) {
      setProgressPercent(0);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not extract YouTube transcript."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleTextExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (pastedText.trim().length < 30) {
      setErrorMessage(
        "Please enter at least 30 characters of study material before extracting."
      );
      return;
    }

    setIsExtracting(true);
    setProgressPercent(45);
    setStatusMessage("Processing your pasted study notes...");

    try {
      const result = await safeFetchJson<{
        document?: ExtractedDocument;
        error?: string;
      }>("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "text",
          title: pastedTitle.trim() || "Pasted Study Notes",
          text: pastedText.trim(),
          subject: subject.trim() || "General Studies",
        }),
      });

      if (!result.ok || !result.data?.document) {
        throw new Error(result.error ?? "Could not process study text.");
      }

      const doc = result.data.document;
      setProgressPercent(100);
      addExtractedDocument(doc);
      setPreviewPageIndex("all");
      setPastedTitle("");
      setPastedText("");
      setStatusMessage(
        `Saved "${doc.title}" (${doc.wordCount.toLocaleString()} words).`
      );
    } catch (err) {
      setProgressPercent(0);
      setErrorMessage(
        err instanceof Error ? err.message : "Could not save study text."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const previewText =
    !activeDocument
      ? ""
      : previewPageIndex === "all"
      ? activeDocument.extractedText
      : activeDocument.pages[previewPageIndex]?.text ?? activeDocument.extractedText;

  return (
    <div className="space-y-6">
      <JourneyStepBar compact currentStep={1} />

      <PageHeader
        eyebrow="Step 1 of 6 • Smart Material Upload"
        title="Upload Study Material"
        description="Drop a PDF, Word doc (.docx), PowerPoint (.pptx), YouTube lecture link, or paste notes to extract real text."
        badgeText={
          extractedDocuments.length > 0
            ? `${extractedDocuments.length} Material(s) Ready`
            : "Waiting for Material"
        }
        action={
          activeDocument ? (
            <Link
              href="/notes"
              className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            >
              <span>Next: Generate Smart Notes</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : undefined
        }
      />

      <AiSetupBanner />

      {/* Main Stitch Upload Card */}
      <GlassCard className="p-5 sm:p-7 space-y-6" accent="indigo">
        {/* Controls Toolbar */}
        <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Study material source type"
            className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-[#040711]/70 p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "file"}
              onClick={() => {
                setTab("file");
                setErrorMessage(null);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                tab === "file"
                  ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <UploadCloud className="h-4 w-4" />
              <span>File Upload (PDF / DOCX / PPTX)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === "youtube"}
              onClick={() => {
                setTab("youtube");
                setErrorMessage(null);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                tab === "youtube"
                  ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <Youtube className="h-4 w-4" />
              <span>YouTube URL</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === "text"}
              onClick={() => {
                setTab("text");
                setErrorMessage(null);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                tab === "text"
                  ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <ClipboardPaste className="h-4 w-4" />
              <span>Paste Text</span>
            </button>
          </div>

          {/* Subject selector */}
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="subject-select"
              className="text-xs font-semibold uppercase tracking-wider text-slate-400 shrink-0"
            >
              Subject
            </label>
            <select
              id="subject-select"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-100 outline-none focus:border-indigo-400/60 sm:text-sm"
            >
              {SUBJECT_PRESETS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hidden real HTML file input connected to visible button & dropzone */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          onChange={handleInputChange}
          className="hidden"
          aria-label="Choose study document file (PDF, DOCX, or PPTX)"
        />

        {/* Tab 1: Desktop-grade Drag & Drop Upload Box */}
        {tab === "file" && (
          <div
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-10 transition-all ${
              isDragging
                ? "border-indigo-400 bg-indigo-500/15 shadow-[0_0_32px_-8px_rgba(99,102,241,0.5)]"
                : "border-indigo-500/35 bg-[#040711]/55 hover:border-indigo-400/60 hover:bg-[#060b1d]/80"
            }`}
          >
            <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
              <div className="flex flex-col items-center gap-4 text-center md:flex-row md:text-left">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-300 shadow-inner">
                  <UploadCloud className="h-8 w-8" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Drag & drop your study file here
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Supports text-based{" "}
                    <span className="font-semibold text-indigo-300">.PDF</span>,{" "}
                    <span className="font-semibold text-violet-300">.DOCX</span>, and{" "}
                    <span className="font-semibold text-sky-300">.PPTX</span> files up to 25 MB.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Or click the button to open your desktop File Explorer.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isExtracting}
                onClick={() => fileInputRef.current?.click()}
                className="gradient-border-btn inline-flex shrink-0 items-center gap-2.5 rounded-xl px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                <FolderOpen className="h-4 w-4" />
                <span>{isExtracting ? "Extracting..." : "Choose File"}</span>
              </button>
            </div>

            {selectedFile && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-indigo-300" />
                  <span className="truncate font-semibold text-white">
                    {selectedFile.name}
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-slate-300">
                  {formatFileSize(selectedFile.size)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: YouTube URL */}
        {tab === "youtube" && (
          <form onSubmit={handleYoutubeExtract} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-7">
                <label
                  htmlFor="youtube-url"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  YouTube Lecture URL
                </label>
                <input
                  id="youtube-url"
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-white/10 bg-[#040711]/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-400/60"
                />
              </div>
              <div className="md:col-span-5">
                <label
                  htmlFor="youtube-title"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Optional Title
                </label>
                <input
                  id="youtube-title"
                  type="text"
                  value={youtubeTitle}
                  onChange={(e) => setYoutubeTitle(e.target.value)}
                  placeholder="e.g., MIT Operating Systems Lecture 4"
                  className="w-full rounded-xl border border-white/10 bg-[#040711]/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-400/60"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Fetches publicly available captions/transcript from the YouTube video.
              </p>
              <button
                type="submit"
                disabled={isExtracting}
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                <Youtube className="h-4 w-4" />
                <span>{isExtracting ? "Fetching..." : "Extract Video Transcript"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Paste Study Text */}
        {tab === "text" && (
          <form onSubmit={handleTextExtract} className="space-y-4">
            <div>
              <label
                htmlFor="pasted-title"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Topic / Lecture Title
              </label>
              <input
                id="pasted-title"
                type="text"
                value={pastedTitle}
                onChange={(e) => setPastedTitle(e.target.value)}
                placeholder="e.g., Virtual Memory & Page Replacement"
                className="w-full rounded-xl border border-white/10 bg-[#040711]/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-400/60"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="pasted-text"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Study Notes or Textbook Excerpt
                </label>
                <span className="font-mono text-[11px] text-slate-400">
                  {pastedText.trim()
                    ? pastedText.trim().split(/\s+/).length
                    : 0}{" "}
                  words
                </span>
              </div>
              <textarea
                id="pasted-text"
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your syllabus excerpt, lecture transcript, or class notes here..."
                className="w-full rounded-2xl border border-white/10 bg-[#040711]/80 p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-400/60"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isExtracting}
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isExtracting ? "Saving..." : "Save & Extract Text"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Active Progress Bar & Feedback */}
        {isExtracting && (
          <div className="space-y-2 rounded-xl border border-indigo-400/25 bg-indigo-950/25 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-indigo-200">
              <span>{statusMessage ?? "Processing document..."}</span>
              <span className="font-mono">{progressPercent}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {!isExtracting && statusMessage && !errorMessage && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-950/30 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}
      </GlassCard>

      {/* Extracted Document Preview */}
      {activeDocument && (
        <GlassCard className="p-6 space-y-4">
          <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant="strong" label="Active Extraction" dot />
                <span className="rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                  {activeDocument.sourceType.toUpperCase()}
                </span>
                <span className="text-xs text-slate-400">
                  {activeDocument.subject}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-white">
                {activeDocument.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {activeDocument.pageCount}{" "}
                {activeDocument.pageCount === 1 ? "page" : "pages"} •{" "}
                {activeDocument.wordCount.toLocaleString()} words extracted
                {activeDocument.fileSize ? ` • ${activeDocument.fileSize}` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/chat"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400/40 hover:bg-sky-500/10"
              >
                <Bot className="h-4 w-4 text-sky-300" />
                <span>Ask AI Chat</span>
              </Link>
              <Link
                href="/notes"
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
              >
                <Sparkles className="h-4 w-4" />
                <span>Generate Smart Notes</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {activeDocument.pages.length > 1 && (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setPreviewPageIndex("all")}
                className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  previewPageIndex === "all"
                    ? "bg-indigo-500/25 text-indigo-200 border border-indigo-400/40"
                    : "bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:text-white"
                }`}
              >
                All Pages ({activeDocument.pageCount})
              </button>
              {activeDocument.pages.map((p, idx) => (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => setPreviewPageIndex(idx)}
                  className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    previewPageIndex === idx
                      ? "bg-indigo-500/25 text-indigo-200 border border-indigo-400/40"
                      : "bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:text-white"
                  }`}
                >
                  Page {p.pageNumber}
                </button>
              ))}
            </div>
          )}

          <div className="max-h-72 overflow-y-auto rounded-2xl border border-white/10 bg-[#040711]/85 p-4 font-mono text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
            {previewText}
          </div>
        </GlassCard>
      )}

      {/* Uploaded Study Materials Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white sm:text-lg">
            Your Study Materials ({extractedDocuments.length})
          </h2>
          <span className="text-xs text-slate-400">
            Click a card to make it active across Notes, Maps, Quiz & Chat
          </span>
        </div>

        {extractedDocuments.length === 0 ? (
          <GlassCard className="p-8 text-center">
            <FileText className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-2 text-sm font-semibold text-slate-200">
              No uploaded materials yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Upload your first PDF, DOCX, PPTX, YouTube lecture, or paste study text above.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {extractedDocuments.map((doc) => {
              const isSelected = activeDocument?.id === doc.id;
              return (
                <GlassCard
                  key={doc.id}
                  hover
                  accent={isSelected ? "indigo" : "none"}
                  className="p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-md border border-indigo-400/25 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                        {doc.sourceType}
                      </span>
                      {isSelected && (
                        <StatusBadge variant="strong" label="Active" dot />
                      )}
                    </div>
                    <h3 className="line-clamp-2 text-sm font-bold text-white">
                      {doc.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {doc.subject} • {doc.pageCount}{" "}
                      {doc.pageCount === 1 ? "page" : "pages"} •{" "}
                      {doc.wordCount.toLocaleString()} words
                      {doc.fileSize ? ` • ${doc.fileSize}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDocumentId(doc.id);
                        setPreviewPageIndex("all");
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        isSelected
                          ? "bg-indigo-500/20 text-indigo-200"
                          : "bg-white/[0.05] text-slate-200 hover:bg-indigo-500/20 hover:text-white"
                      }`}
                    >
                      {isSelected ? "Selected" : "Set Active"}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeExtractedDocument(doc.id)}
                      aria-label={`Remove ${doc.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
