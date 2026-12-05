"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpenText,
  Bot,
  BrainCircuit,
  CalendarCheck2,
  KeyRound,
  LayoutDashboard,
  Menu,
  MessageSquareQuote,
  Network,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useStudy } from "@/context/StudyContext";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    description: "AI Learning Loop & start",
    icon: LayoutDashboard,
    step: null,
  },
  {
    href: "/upload",
    label: "Upload Study Material",
    description: "PDF, DOCX, PPTX, YouTube, Text",
    icon: UploadCloud,
    step: 1,
  },
  {
    href: "/notes",
    label: "Generate Smart Notes",
    description: "AI notes, terms & questions",
    icon: BookOpenText,
    step: 2,
  },
  {
    href: "/knowledge-map",
    label: "AI Knowledge Map",
    description: "Visual topic connections",
    icon: Network,
    step: 3,
  },
  {
    href: "/teach",
    label: "Smart Quiz & Teach Me",
    description: "MCQs & explain in own words",
    icon: MessageSquareQuote,
    step: 4,
  },
  {
    href: "/weakness",
    label: "Detect Weak Topics",
    description: "Real quiz performance",
    icon: Activity,
    step: 5,
  },
  {
    href: "/study-plan",
    label: "Personal Study Plan",
    description: "Daily AI revision schedule",
    icon: CalendarCheck2,
    step: 6,
  },
  {
    href: "/chat",
    label: "AI Study Chatbot",
    description: "Ask questions with citations",
    icon: Bot,
    step: null,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { aiConfigured, activeDocument, realTopicPerformances } = useStudy();
  const weakTopicCount = realTopicPerformances.filter((t) => t.level === "weak").length;

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const renderSidebarStatusCards = () => (
    <div className="space-y-2.5">
      {activeDocument && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-3 py-2 text-[11px]">
          <div className="flex items-center justify-between gap-2 font-semibold text-emerald-300">
            <span>Active Material</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </div>
          <div className="mt-0.5 truncate text-slate-200">
            {activeDocument.fileName ?? activeDocument.title}
          </div>
          <div className="text-slate-400">
            {activeDocument.pageCount} {activeDocument.pageCount === 1 ? "page" : "pages"} •{" "}
            {activeDocument.wordCount} words
          </div>
        </div>
      )}

      <div
        className={`rounded-xl border p-3.5 ${
          aiConfigured === true
            ? "border-indigo-500/25 bg-gradient-to-br from-indigo-950/60 to-slate-900/80"
            : "border-amber-500/25 bg-amber-950/25"
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-indigo-100">
          <span className="flex items-center gap-2">
            {aiConfigured === true ? (
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
            )}
            {aiConfigured === null
              ? "Checking Gemini AI..."
              : aiConfigured
              ? "Gemini AI Connected"
              : "Gemini API Key Needed"}
          </span>
          {aiConfigured === true && (
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
          {aiConfigured
            ? "Server-side Gemini API is ready for notes, maps, quizzes & chat."
            : "Add GEMINI_API_KEY in .env.local to unlock live AI features."}
        </p>
      </div>
    </div>
  );

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1.5" aria-label="Primary Navigation">
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
        const Icon = item.icon;
        const showWeakBadge = item.href === "/weakness" && weakTopicCount > 0;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-all duration-200 ${
              isActive
                ? "border border-indigo-400/30 bg-indigo-500/15 text-white shadow-[0_6px_22px_-8px_rgba(99,102,241,0.55)]"
                : "border border-transparent text-slate-400 hover:border-white/10 hover:bg-white/[0.04] hover:text-slate-100"
            }`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isActive
                  ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm"
                  : "bg-slate-900/80 text-slate-400 group-hover:bg-indigo-500/15 group-hover:text-indigo-300"
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5 text-sm font-medium">
                <div className="flex items-center gap-1.5 truncate">
                  {item.step !== null && (
                    <span className="text-[11px] font-bold text-indigo-300/90">
                      {item.step}.
                    </span>
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
                {showWeakBadge && (
                  <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/20 px-1.5 text-[10px] font-bold text-rose-300">
                    {weakTopicCount}
                  </span>
                )}
              </div>
              <div className="truncate text-[11px] text-slate-500 group-hover:text-slate-400">
                {item.description}
              </div>
            </div>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="studymind-backdrop relative min-h-screen text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/[0.08] bg-[#050916]/90 backdrop-blur-2xl lg:flex">
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-500 shadow-[0_0_24px_-4px_rgba(99,102,241,0.75)]">
            <BrainCircuit className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-[0.08em] text-white">
              STUDYMIND AI
            </div>
            <div className="text-[11px] text-indigo-300/85">
              Your Personal AI Learning Brain
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5">
          <div className="mb-2.5 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Learning Flow
          </div>
          {renderNavLinks()}
        </div>

        <div className="border-t border-white/[0.07] p-4">
          {renderSidebarStatusCards()}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#050916]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-500">
            <BrainCircuit className="h-4.5 w-4.5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-[0.06em] text-white">
              STUDYMIND AI
            </div>
            <div className="text-[10px] text-indigo-300/80">
              Your Personal AI Learning Brain
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/70 text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-40 lg:hidden"
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 flex-col border-r border-slate-800 bg-[#060a18] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600">
                  <BrainCircuit className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-bold tracking-wider text-white">
                  STUDYMIND AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setMobileOpen(false))}
            </div>
            <div className="mt-3 border-t border-white/[0.07] pt-3">
              {renderSidebarStatusCards()}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-72">
        <main className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}
