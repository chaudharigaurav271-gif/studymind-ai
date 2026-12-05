"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  FileText,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
  User,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { AiSetupBanner } from "@/components/ui/AiSetupBanner";
import { useStudy } from "@/context/StudyContext";
import { safeFetchJson } from "@/lib/safeFetch";
import { ChatMessage } from "@/types/study";

const STARTER_QUESTIONS = [
  "Summarize the main concept of this document in simple words.",
  "What are the most important definitions I should remember for an exam?",
  "Give me a simple real-world example based on this material.",
];

function createChatMsgId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StudyChatbotPage() {
  const {
    extractedDocuments,
    activeDocument,
    setActiveDocumentId,
    chatByDocId,
    appendChatMessages,
    clearChatHistory,
    aiConfigured,
    logDemoPractice,
  } = useStudy();

  const [questionInput, setQuestionInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedCitation, setExpandedCitation] = useState<{
    msgId: string;
    pageNumber: number;
  } | null>(null);

  const messages: ChatMessage[] = activeDocument
    ? chatByDocId[activeDocument.id] ?? []
    : [];

  const sendQuestion = async (rawQuestion: string) => {
    if (!activeDocument || isSending) return;
    const trimmed = rawQuestion.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setQuestionInput("");

    const userMsg: ChatMessage = {
      id: createChatMsgId("msg-user"),
      role: "user",
      content: trimmed,
      timestamp: getCurrentTimeLabel(),
    };

    appendChatMessages(activeDocument.id, [userMsg]);
    setIsSending(true);

    try {
      const result = await safeFetchJson<{
        answer?: string;
        citedPages?: number[];
        unsupportedNotice?: boolean;
        error?: string;
      }>("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          documentTitle: activeDocument.fileName ?? activeDocument.title,
          pages: activeDocument.pages,
          history: [...messages, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!result.ok || !result.data?.answer) {
        const errMessage =
          result.error ?? "Failed to get an answer from AI Study Chatbot.";
        setErrorMsg(errMessage);
        appendChatMessages(activeDocument.id, [
          {
            id: createChatMsgId("msg-err"),
            role: "assistant",
            content: errMessage,
            timestamp: getCurrentTimeLabel(),
            isError: true,
          },
        ]);
        return;
      }
      const answerText = result.data.answer;
      const citedPages = result.data.citedPages ?? [];
      const unsupportedNotice = Boolean(result.data.unsupportedNotice);

      appendChatMessages(activeDocument.id, [
        {
          id: createChatMsgId("msg-ai"),
          role: "assistant",
          content: answerText,
          citedPages,
          unsupportedNotice,
          timestamp: getCurrentTimeLabel(),
        },
      ]);

      logDemoPractice(
        `Asked AI Chatbot about ${activeDocument.title}`,
        activeDocument.subject,
        "chat"
      );
    } catch {
      setErrorMsg("Network error while contacting /api/ai/chat.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Grounded Document Q&A"
        title="AI Study Chatbot"
        description="Ask questions about your uploaded material. Answers use only your extracted document pages and cite page numbers."
        badgeText={activeDocument ? "Document Grounded" : "Upload Required"}
        action={
          <Link
            href="/upload"
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 hover:text-white sm:text-sm"
          >
            <UploadCloud className="h-4 w-4" />
            Upload New Material
          </Link>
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

      {!activeDocument ? (
        <GlassCard accent="indigo" className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
            <Bot className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-white">
            Upload a Document to Chat With It
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-300">
            AI Study Chatbot answers strictly from your extracted PDF, DOCX,
            PPTX, or pasted notes and cites exact page numbers.
          </p>
          <div className="mt-6">
            <Link
              href="/upload"
              className="gradient-border-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white"
            >
              Go to Step 1: Upload Material
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Document Context Sidebar */}
          <div className="space-y-4 lg:col-span-4">
            <GlassCard className="p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <FileText className="h-4 w-4" />
                Active Document
              </div>
              <h2 className="mt-2 text-base font-bold text-white">
                {activeDocument.fileName ?? activeDocument.title}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {activeDocument.subject} • {activeDocument.pageCount}{" "}
                {activeDocument.pageCount === 1 ? "page" : "pages"} •{" "}
                {activeDocument.wordCount} words
              </p>

              {extractedDocuments.length > 1 && (
                <div className="mt-4">
                  <label
                    htmlFor="chat-doc-select"
                    className="mb-1 block text-xs text-slate-400"
                  >
                    Switch Document:
                  </label>
                  <select
                    id="chat-doc-select"
                    value={activeDocument.id}
                    onChange={(e) => setActiveDocumentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
                  >
                    {extractedDocuments.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.fileName ?? doc.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearChatHistory(activeDocument.id)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-rose-500/35 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Chat History
                </button>
              )}
            </GlassCard>

            <GlassCard className="p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Quick Starter Questions
              </h3>
              <div className="mt-3 space-y-2">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isSending || aiConfigured === false}
                    onClick={() => sendQuestion(q)}
                    className="w-full rounded-xl border border-slate-800/80 bg-slate-950/55 p-3 text-left text-xs leading-relaxed text-slate-300 transition hover:border-indigo-400/45 hover:text-white disabled:opacity-45"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Chat Thread */}
          <GlassCard
            accent="indigo"
            className="flex min-h-[540px] lg:h-[calc(100vh-200px)] flex-col justify-between p-5 lg:col-span-8"
          >
            <div className="flex-1 space-y-4 overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-white">
                    Ask anything about {activeDocument.title}
                  </h3>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
                    I will answer using only the extracted pages of your
                    uploaded document and highlight relevant page numbers.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {!isUser && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isUser
                            ? "bg-gradient-to-br from-indigo-600/45 to-violet-600/35 text-white border border-indigo-400/35 shadow-[0_6px_20px_-8px_rgba(99,102,241,0.5)]"
                            : msg.isError
                            ? "bg-rose-950/40 text-rose-200 border border-rose-500/35"
                            : "bg-[#040711]/80 text-slate-200 border border-white/10"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>

                        {!isUser && msg.citedPages && msg.citedPages.length > 0 && (
                          <div className="mt-2.5 space-y-2 border-t border-slate-800/80 pt-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-medium text-slate-400">
                                Sources (click to verify):
                              </span>
                              {msg.citedPages.map((page) => {
                                const isOpen =
                                  expandedCitation?.msgId === msg.id &&
                                  expandedCitation.pageNumber === page;
                                return (
                                  <button
                                    key={page}
                                    type="button"
                                    aria-expanded={isOpen}
                                    onClick={() =>
                                      setExpandedCitation(
                                        isOpen ? null : { msgId: msg.id, pageNumber: page }
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
                                      isOpen
                                        ? "border-sky-400 bg-sky-500/25 text-white"
                                        : "border-sky-400/30 bg-sky-500/10 text-sky-300 hover:border-sky-400/60 hover:bg-sky-500/20"
                                    }`}
                                  >
                                    <span>Page {page}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {expandedCitation?.msgId === msg.id && (() => {
                              const sourcePage = activeDocument.pages.find(
                                (p) => p.pageNumber === expandedCitation.pageNumber
                              );
                              if (!sourcePage) return null;
                              return (
                                <div className="rounded-xl border border-sky-500/25 bg-[#02050e]/90 p-3 text-xs text-slate-300">
                                  <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                                    Extracted Excerpt • Page {sourcePage.pageNumber}
                                  </div>
                                  <p className="max-h-36 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                                    {sourcePage.text.slice(0, 650)}
                                    {sourcePage.text.length > 650 ? "..." : ""}
                                  </p>
                                </div>
                              );
                            })()}
                          </div>
                        )}

                        {!isUser && msg.unsupportedNotice && (
                          <div className="mt-2 text-[11px] text-amber-300">
                            Note: Not fully covered in the uploaded document.
                          </div>
                        )}

                        <div className="mt-1.5 text-[10px] text-slate-500">
                          {msg.timestamp}
                        </div>
                      </div>

                      {isUser && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {isSending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/75 px-4 py-3 text-xs text-indigo-200">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching document pages & answering...
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(questionInput);
              }}
              className="mt-4 flex gap-2.5 border-t border-slate-800/80 pt-4"
            >
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                disabled={isSending || aiConfigured === false}
                placeholder="Ask a question about your study material..."
                className="min-w-0 flex-1 rounded-xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={
                  isSending || !questionInput.trim() || aiConfigured === false
                }
                className="gradient-border-btn inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                Ask
              </button>
            </form>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
