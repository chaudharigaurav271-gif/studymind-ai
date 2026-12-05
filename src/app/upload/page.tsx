"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FileType2,
  Link2,
  Loader2,
  Presentation,
  Sparkles,
  Trash2,
  Type,
  UploadCloud,
  Youtube,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { JourneyStepBar } from "@/components/ui/JourneyStepBar";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { useStudy } from "@/context/StudyContext";
import { formatFileSize, validateStudyDocumentFile } from "@/lib/pdfUpload";
import { MaterialSourceType } from "@/types/study";

type UploadTab = "file" | "youtube" | "text";

export default function UploadMaterialPage() {
  const {
    extractedDocuments,
    activeDocument,
    setActiveDocumentId,
    addExtractedDocument,
    removeExtractedDocument,
    materials,
    removeMaterial,
  } = useStudy();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [activeTab, setActiveTab] = useState<UploadTab>("file");
  const [isDragging, setIsDragging] = useState(false);
  const [subject, setSubject] = useState("Machine Learning");
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Extraction progress state
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [extractStatusLabel, setExtractStatusLabel] = useState("");
  const [pendingFileName, setPendingFileName] = useState<string | null>(null);
  const [pendingFileSize, setPendingFileSize] = useState<string | null>(null);

  // YouTube tab state
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeTitle, setYoutubeTitle] = useState("");

  // Pasted text tab state
  const [textTitle, setTextTitle] = useState("");
  const [pastedText, setPastedText] = useState("");

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
      }
    };
  }, []);

  const stopProgressTimer = () => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  };

  const openFilePicker = () => {
    if (isExtracting) return;
    fileInputRef.current?.click();
  };

  const handleFileSelection = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    setErrorBanner(null);
    setFeedbackBanner(null);

    if (fileList.length > 1) {
      setErrorBanner("Please upload one document at a time.");
      return;
    }

    const file = fileList[0];
    const validation = validateStudyDocumentFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!validation.valid) {
      setErrorBanner(validation.error ?? "Unsupported file.");
      return;
    }

    const formattedSize = formatFileSize(file.size);
    setIsExtracting(true);
    setPendingFileName(file.name);
    setPendingFileSize(formattedSize);
    setExtractProgress(18);
    setExtractStatusLabel("Uploading & reading file...");

    stopProgressTimer();
    progressTimerRef.current = setInterval(() => {
      setExtractProgress((prev) => {
        if (prev >= 86) return prev;
        if (prev >= 55) setExtractStatusLabel("Extracting text from pages...");
        return prev + 10;
      });
    }, 180);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("subject", subject);

      const response = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        document?: Parameters<typeof addExtractedDocument>[0];
        error?: string;
      };

      stopProgressTimer();

      if (!response.ok || !payload.document) {
        setIsExtracting(false);
        setExtractProgress(0);
        setPendingFileName(null);
        setPendingFileSize(null);
        setErrorBanner(
          payload.error ?? `Could not extract text from "${file.name}".`
        );
        return;
      }

      setExtractProgress(100);
      setExtractStatusLabel("Extraction complete!");
      addExtractedDocument(payload.document);

      setTimeout(() => {
        setIsExtracting(false);
        setExtractProgress(0);
        setPendingFileName(null);
        setPendingFileSize(null);
        setFeedbackBanner(
          `Extracted ${payload.document!.wordCount} words across ${payload.document!.pageCount} ${
            payload.document!.pageCount === 1 ? "page" : "pages"
          } from "${payload.document!.fileName ?? payload.document!.title}".`
        );
      }, 240);
    } catch {
      stopProgressTimer();
      setIsExtracting(false);
      setExtractProgress(0);
      setPendingFileName(null);
      setPendingFileSize(null);
      setErrorBanner(
        "Network or server error while extracting document text. Please try again."
      );
    }
  };

  const handleYouTubeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setFeedbackBanner(null);

    if (!youtubeUrl.trim()) {
      setErrorBanner("Please enter a YouTube URL.");
      return;
    }

    setIsExtracting(true);
    setPendingFileName(youtubeTitle.trim() || youtubeUrl.trim());
    setPendingFileSize("YouTube Captions");
    setExtractProgress(35);
    setExtractStatusLabel("Fetching YouTube video captions...");

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "youtube",
          url: youtubeUrl.trim(),
          title: youtubeTitle.trim(),
          subject,
        }),
      });

      const payload = (await response.json()) as {
        document?: Parameters<typeof addExtractedDocument>[0];
        error?: string;
      };

      if (!response.ok || !payload.document) {
        setIsExtracting(false);
        setExtractProgress(0);
        setPendingFileName(null);
        setPendingFileSize(null);
        setErrorBanner(
          payload.error ?? "Could not extract captions from this YouTube URL."
        );
        return;
      }

      setExtractProgress(100);
      addExtractedDocument(payload.document);
      setIsExtracting(false);
      setExtractProgress(0);
      setPendingFileName(null);
      setPendingFileSize(null);
      setYoutubeUrl("");
      setYoutubeTitle("");
      setFeedbackBanner(
        `Extracted ${payload.document.wordCount} words from YouTube video "${payload.document.title}".`
      );
    } catch {
      setIsExtracting(false);
      setExtractProgress(0);
      setPendingFileName(null);
      setPendingFileSize(null);
      setErrorBanner("Failed to reach extraction endpoint for YouTube URL.");
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setFeedbackBanner(null);

    const trimmed = pastedText.trim();
    if (trimmed.length < 30) {
      setErrorBanner("Please paste at least 30 characters of study material.");
      return;
    }

    setIsExtracting(true);
    setExtractProgress(50);
    setExtractStatusLabel("Processing pasted study notes...");

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "text",
          title: textTitle.trim(),
          text: trimmed,
          subject,
        }),
      });

      const payload = (await response.json()) as {
        document?: Parameters<typeof addExtractedDocument>[0];
        error?: string;
      };

      if (!response.ok || !payload.document) {
        setIsExtracting(false);
        setExtractProgress(0);
        setErrorBanner(payload.error ?? "Could not save pasted text.");
        return;
      }

      setExtractProgress(100);
      addExtractedDocument(payload.document);
      setIsExtracting(false);
      setExtractProgress(0);
      setTextTitle("");
      setPastedText("");
      setFeedbackBanner(
        `Prepared "${payload.document.title}" (${payload.document.wordCount} words) for AI study tools.`
      );
    } catch {
      setIsExtracting(false);
      setExtractProgress(0);
      setErrorBanner("Failed to process pasted text.");
    }
  };

  const sourceBadge = (type: MaterialSourceType) => {
    switch (type) {
      case "pdf":
        return {
          label: "PDF",
          icon: FileText,
          color: "text-rose-300 bg-rose-500/15 border-rose-500/30",
        };
      case "docx":
        return {
          label: "DOCX",
          icon: FileType2,
          color: "text-sky-300 bg-sky-500/15 border-sky-500/30",
        };
      case "pptx":
        return {
          label: "PPTX",
          icon: Presentation,
          color: "text-amber-300 bg-amber-500/15 border-amber-500/30",
        };
      case "youtube":
        return {
          label: "YOUTUBE",
          icon: Youtube,
          color: "text-red-300 bg-red-500/15 border-red-500/30",
        };
      case "text":
        return {
          label: "TEXT",
          icon: Type,
          color: "text-violet-300 bg-violet-500/15 border-violet-500/30",
        };
    }
  };

  const wordCount = pastedText.trim() ? pastedText.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-6">
      <JourneyStepBar currentStep={1} compact />

      <PageHeader
        eyebrow="Step 1 of 6"
        title="Upload & Extract Study Material"
        description="Upload a PDF, Word doc (.docx), or PowerPoint (.pptx), paste a YouTube URL, or paste your class notes. We extract the real text for Gemini AI."
        badgeText={
          extractedDocuments.length > 0
            ? `${extractedDocuments.length} Extracted`
            : "Ready to Upload"
        }
        action={
          <Link
            href="/notes"
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-2.5 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/25 hover:text-white"
          >
            Go to Smart Notes
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <AiSetupBanner />

      {feedbackBanner && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/35 px-4 py-3 text-sm text-emerald-200 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{feedbackBanner}</span>
          </div>
          <Link
            href="/notes"
            className="gradient-border-btn inline-flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate Smart Notes
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3.5 text-sm text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Main Full-Width Upload Card */}
      <GlassCard accent="indigo" className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap self-start rounded-xl border border-slate-800 bg-slate-950/70 p-1">
            {[
              { id: "file" as const, label: "PDF / DOCX / PPTX", icon: FileText },
              { id: "youtube" as const, label: "YouTube URL", icon: Youtube },
              { id: "text" as const, label: "Paste Text", icon: Type },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setErrorBanner(null);
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <label
              htmlFor="subject-select"
              className="text-xs font-medium text-slate-400 sm:text-sm"
            >
              Subject:
            </label>
            <select
              id="subject-select"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-200 focus:border-indigo-400 focus:outline-none sm:text-sm"
            >
              <option value="Machine Learning">Machine Learning</option>
              <option value="Molecular Biology">Molecular Biology</option>
              <option value="Macroeconomics">Macroeconomics</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Organic Chemistry">Organic Chemistry</option>
              <option value="General Studies">General Studies</option>
            </select>
          </div>
        </div>

        {/* Tab 1: PDF / DOCX / PPTX Real Upload & Extraction */}
        {activeTab === "file" && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-200">
                  <FileText className="h-3.5 w-3.5" /> PDF (.pdf)
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-200">
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Word (.docx)
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200">
                  <Presentation className="h-3.5 w-3.5" /> Slides (.pptx)
                </span>
              </div>
              <span className="text-xs text-slate-400">
                Max size: 25 MB • Real multi-page text extraction
              </span>
            </div>

            <input
              id="study-file-input"
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              aria-label="Choose PDF, DOCX, or PPTX file"
              onChange={(e) => {
                handleFileSelection(e.target.files);
                e.currentTarget.value = "";
              }}
              className="sr-only"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={openFilePicker}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !isExtracting) {
                  e.preventDefault();
                  openFilePicker();
                }
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setIsDragging(false);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                if (!isExtracting) {
                  handleFileSelection(e.dataTransfer.files);
                }
              }}
              className={`group flex min-h-[200px] cursor-pointer flex-col items-center justify-between gap-6 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all duration-200 md:flex-row md:px-10 md:py-10 md:text-left ${
                isDragging
                  ? "border-indigo-400 bg-indigo-500/15 shadow-[0_0_40px_-10px_rgba(99,102,241,0.6)]"
                  : "border-slate-700/80 bg-slate-950/45 hover:border-indigo-400/50 hover:bg-indigo-950/20"
              }`}
            >
              <div className="flex flex-col items-center gap-5 md:flex-row md:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-300 transition group-hover:scale-105">
                  {isExtracting ? (
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-300" />
                  ) : (
                    <UploadCloud className="h-8 w-8" />
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {isExtracting
                      ? extractStatusLabel
                      : isDragging
                      ? "Drop your study file here"
                      : "Drag and drop your PDF, DOCX, or PPTX file here"}
                  </h3>
                  <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-400 sm:text-sm">
                    Drag directly from Windows File Explorer, or click{" "}
                    <strong className="text-slate-200">Choose File</strong> to
                    browse your computer. Scanned image-only PDFs are detected
                    automatically.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-center gap-2 md:items-end">
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={(e) => {
                    e.stopPropagation();
                    openFilePicker();
                  }}
                  className="gradient-border-btn inline-flex items-center gap-2.5 rounded-xl px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  <FileText className="h-4 w-4" />
                  Choose File
                </button>
                <span className="text-[11px] text-slate-500">
                  PDF, DOCX, or PPTX
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: YouTube URL */}
        {activeTab === "youtube" && (
          <form onSubmit={handleYouTubeSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="yt-title"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
                >
                  Lecture Title (Optional)
                </label>
                <input
                  id="yt-title"
                  type="text"
                  value={youtubeTitle}
                  onChange={(e) => setYoutubeTitle(e.target.value)}
                  placeholder="e.g., CS229 Backpropagation Lecture"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="yt-url"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
                >
                  YouTube Video URL
                </label>
                <div className="relative">
                  <Link2 className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    id="yt-url"
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-400">
                Attempts to fetch public captions from the video. If captions are unavailable, use Paste Text.
              </p>
              <button
                type="submit"
                disabled={isExtracting}
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Youtube className="h-4 w-4" />
                Extract Video Captions
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Pasted Text */}
        {activeTab === "text" && (
          <form onSubmit={handleTextSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="paste-title"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
              >
                Topic / Note Title
              </label>
              <input
                id="paste-title"
                type="text"
                value={textTitle}
                onChange={(e) => setTextTitle(e.target.value)}
                placeholder="e.g., Cellular Respiration Lecture Notes"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="paste-content"
                  className="text-xs font-medium uppercase tracking-wider text-slate-400"
                >
                  Study Material Text
                </label>
                <span className="text-xs text-slate-500">
                  {wordCount} words • {pastedText.length} chars
                </span>
              </div>
              <textarea
                id="paste-content"
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your textbook chapter, lecture transcript, or study notes here..."
                className="w-full resize-y rounded-xl border border-slate-700/80 bg-slate-950/70 p-4 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="submit"
                disabled={isExtracting}
                className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Type className="h-4 w-4" />
                Save & Prepare Text
              </button>
            </div>
          </form>
        )}

        {/* Extraction Progress Bar */}
        {isExtracting && (
          <div
            aria-live="polite"
            className="mt-5 rounded-2xl border border-indigo-500/30 bg-indigo-950/30 p-4"
          >
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <div className="flex min-w-0 items-center gap-2.5">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-300" />
                <span className="truncate font-medium text-white">
                  {pendingFileName ?? "Extracting document..."}
                </span>
                {pendingFileSize && (
                  <span className="shrink-0 text-xs text-slate-400">
                    ({pendingFileSize})
                  </span>
                )}
              </div>
              <span className="font-mono text-xs font-semibold text-indigo-200">
                {extractProgress}%
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400 transition-all duration-150"
                style={{ width: `${extractProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Active Extracted Document Preview */}
        {activeDocument && !isExtracting && (
          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-white">
                    {activeDocument.fileName ?? activeDocument.title}
                  </span>
                  <StatusBadge variant="strong" label="Text Extracted" dot />
                  {activeDocument.fileSize && (
                    <StatusBadge variant="neutral" label={activeDocument.fileSize} />
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {activeDocument.subject} • {activeDocument.pageCount}{" "}
                  {activeDocument.pageCount === 1 ? "page" : "pages"} •{" "}
                  {activeDocument.wordCount} words extracted
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => removeExtractedDocument(activeDocument.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
                >
                  <Bot className="h-3.5 w-3.5" />
                  Ask AI Chat
                </Link>
                <Link
                  href="/notes"
                  className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white sm:text-sm"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate Smart Notes
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold uppercase tracking-wider">
                  Extracted Text Preview
                </span>
                <span>
                  Showing {Math.min(1800, activeDocument.extractedText.length)} of{" "}
                  {activeDocument.extractedText.length} characters
                </span>
              </div>
              <pre className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800/90 bg-slate-950/80 p-4 font-mono text-xs leading-relaxed text-slate-200">
                {activeDocument.extractedText.slice(0, 1800)}
                {activeDocument.extractedText.length > 1800 ? "\n\n... [truncated in preview; full text is saved for AI]" : ""}
              </pre>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Bottom: Extracted Materials & Sample Library */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Your Study Materials
            </h2>
            <p className="text-xs text-slate-400">
              Select any extracted document to make it active across Smart Notes,
              Knowledge Map, Quiz & Chatbot.
            </p>
          </div>
          <StatusBadge variant="neutral" label={`${materials.length} Items`} />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {materials.map((item) => {
            const meta = sourceBadge(item.sourceType);
            const Icon = meta.icon;
            const isExtracted = extractedDocuments.some((d) => d.id === item.id);
            const isActive = activeDocument?.id === item.id;

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (isExtracted) setActiveDocumentId(item.id);
                }}
                className={`rounded-xl border p-3.5 transition ${
                  isExtracted ? "cursor-pointer" : ""
                } ${
                  isActive
                    ? "border-emerald-400/50 bg-emerald-950/20"
                    : "border-slate-800/80 bg-slate-950/50 hover:border-indigo-400/30"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-100">
                        {item.fileName ?? item.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{item.subject}</span>
                        {item.fileSize && <span>• {item.fileSize}</span>}
                        {item.wordCount && <span>• {item.wordCount} words</span>}
                        {item.pageCount && <span>• {item.pageCount}p</span>}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StatusBadge
                          variant={
                            isActive
                              ? "strong"
                              : item.isDemoSample
                              ? "demo"
                              : "info"
                          }
                          label={
                            isActive
                              ? "Active Document"
                              : item.isDemoSample
                              ? "Sample Data"
                              : "Extracted"
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeMaterial(item.id);
                    }}
                    aria-label={`Remove ${item.fileName ?? item.title}`}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
