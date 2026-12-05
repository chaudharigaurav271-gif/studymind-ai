"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  SAMPLE_MATERIALS,
  SAMPLE_RECENT_ACTIVITY,
} from "@/data/sampleData";
import {
  AiStudyPlan,
  ChatMessage,
  ExtractedDocument,
  KnowledgeMapGraph,
  MasteryLevel,
  QuizAttempt,
  SmartNote,
  SmartQuizQuestion,
  StudyActivity,
  StudyMaterial,
  TopicPerformance,
  UploadedPdfFile,
} from "@/types/study";

const STORAGE_KEY = "studymind_ai_state_v2";

interface PersistedState {
  extractedDocuments: ExtractedDocument[];
  activeDocumentId: string | null;
  materials: StudyMaterial[];
  activities: StudyActivity[];
  bookmarkedNoteIds: string[];
  aiNotesByDocId: Record<string, SmartNote>;
  aiMapsByDocId: Record<string, KnowledgeMapGraph>;
  aiQuizzesByDocId: Record<string, SmartQuizQuestion[]>;
  quizAttempts: QuizAttempt[];
  completedPlanTaskIds: string[];
  dailyStudyMinutes: number;
  aiStudyPlan: AiStudyPlan | null;
  chatByDocId: Record<string, ChatMessage[]>;
  reviewedTopicNames: string[];
}

interface StudyContextValue {
  hydrated: boolean;
  aiConfigured: boolean | null;
  aiModel: string;
  refreshAiStatus: () => Promise<void>;
  extractedDocuments: ExtractedDocument[];
  activeDocument: ExtractedDocument | null;
  activeDocumentId: string | null;
  setActiveDocumentId: (id: string | null) => void;
  addExtractedDocument: (doc: ExtractedDocument) => void;
  removeExtractedDocument: (id: string) => void;
  materials: StudyMaterial[];
  activities: StudyActivity[];
  bookmarkedNoteIds: string[];
  aiNotesByDocId: Record<string, SmartNote>;
  aiMapsByDocId: Record<string, KnowledgeMapGraph>;
  aiQuizzesByDocId: Record<string, SmartQuizQuestion[]>;
  saveAiNote: (docId: string, note: SmartNote) => void;
  saveAiMap: (docId: string, map: KnowledgeMapGraph) => void;
  saveAiQuiz: (docId: string, questions: SmartQuizQuestion[]) => void;
  quizAttempts: QuizAttempt[];
  realTopicPerformances: TopicPerformance[];
  topicPerformances: TopicPerformance[];
  completedPlanTaskIds: string[];
  dailyStudyMinutes: number;
  aiStudyPlan: AiStudyPlan | null;
  saveAiStudyPlan: (plan: AiStudyPlan) => void;
  chatByDocId: Record<string, ChatMessage[]>;
  appendChatMessages: (docId: string, messages: ChatMessage[]) => void;
  clearChatHistory: (docId: string) => void;
  uploadedPdf: UploadedPdfFile | null;
  addDemoMaterial: (material: Omit<StudyMaterial, "id" | "addedAt" | "isDemoSample">) => string;
  removeMaterial: (id: string) => void;
  selectUploadedPdf: (pdf: Omit<UploadedPdfFile, "id" | "uploadedAt">) => UploadedPdfFile;
  clearUploadedPdf: () => void;
  toggleBookmarkNote: (noteId: string) => void;
  markTopicReviewed: (topicId: string) => void;
  logDemoPractice: (title: string, subject: string, category: StudyActivity["category"]) => void;
  recordQuizAttempt: (attempt: Omit<QuizAttempt, "id" | "completedAt" | "isSample">) => void;
  togglePlanTask: (taskId: string) => void;
  setDailyStudyMinutes: (minutes: number) => void;
  resetSessionData: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function levelFromScore(scorePercent: number): MasteryLevel {
  if (scorePercent >= 80) return "strong";
  if (scorePercent >= 60) return "medium";
  return "weak";
}

function buildRealTopicPerformances(
  attempts: QuizAttempt[],
  reviewedTopicNames: string[]
): TopicPerformance[] {
  const realAttempts = attempts.filter((a) => !a.isSample);
  if (realAttempts.length === 0) return [];

  const stats = new Map<
    string,
    {
      topic: string;
      subject: string;
      correct: number;
      total: number;
      sessions: number;
      lastPracticed: string;
      teachTopicId: string;
    }
  >();

  for (const attempt of realAttempts) {
    if (attempt.answers && attempt.answers.length > 0) {
      for (const ans of attempt.answers) {
        const key = `${attempt.subject}::${ans.conceptTag || attempt.topicTitle}`;
        const existing = stats.get(key);
        if (existing) {
          existing.correct += ans.isCorrect ? 1 : 0;
          existing.total += 1;
          existing.sessions += 1;
        } else {
          stats.set(key, {
            topic: ans.conceptTag || attempt.topicTitle,
            subject: attempt.subject,
            correct: ans.isCorrect ? 1 : 0,
            total: 1,
            sessions: 1,
            lastPracticed: attempt.completedAt,
            teachTopicId: attempt.topicId,
          });
        }
      }
    } else {
      const key = `${attempt.subject}::${attempt.topicTitle}`;
      const existing = stats.get(key);
      if (existing) {
        existing.correct += attempt.score;
        existing.total += attempt.total;
        existing.sessions += 1;
      } else {
        stats.set(key, {
          topic: attempt.topicTitle,
          subject: attempt.subject,
          correct: attempt.score,
          total: attempt.total,
          sessions: 1,
          lastPracticed: attempt.completedAt,
          teachTopicId: attempt.topicId,
        });
      }
    }
  }

  return Array.from(stats.entries()).map(([key, item], idx) => {
    const rawPercent = Math.round((item.correct / Math.max(1, item.total)) * 100);
    const isReviewed = reviewedTopicNames.includes(item.topic);
    const score = isReviewed ? Math.min(100, rawPercent + 5) : rawPercent;
    const level = levelFromScore(score);

    return {
      id: `real-perf-${idx + 1}-${key.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      topic: item.topic,
      subject: item.subject,
      level,
      masteryScore: score,
      recallRate: rawPercent,
      sessionsCount: item.sessions + (isReviewed ? 1 : 0),
      lastPracticed: isReviewed ? "Reviewed in session" : item.lastPracticed,
      recommendedAction:
        level === "weak"
          ? `Review "${item.topic}" in Smart Notes and practice explaining it in Teach Me Mode.`
          : level === "medium"
          ? `Retake a Smart Quiz on "${item.topic}" to reach 80%+ mastery.`
          : `Strong performance (${score}%). Do a quick spaced refresher before exams.`,
      relatedNoteId: "note-1",
      teachTopicId: item.teachTopicId,
      isSampleData: false,
    };
  });
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiModel, setAiModel] = useState("gemini-3.5-flash-lite");

  const [extractedDocuments, setExtractedDocuments] = useState<ExtractedDocument[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [materials, setMaterials] = useState<StudyMaterial[]>(SAMPLE_MATERIALS);
  const [activities, setActivities] = useState<StudyActivity[]>(SAMPLE_RECENT_ACTIVITY);
  const [bookmarkedNoteIds, setBookmarkedNoteIds] = useState<string[]>([]);
  const [aiNotesByDocId, setAiNotesByDocId] = useState<Record<string, SmartNote>>({});
  const [aiMapsByDocId, setAiMapsByDocId] = useState<Record<string, KnowledgeMapGraph>>({});
  const [aiQuizzesByDocId, setAiQuizzesByDocId] = useState<
    Record<string, SmartQuizQuestion[]>
  >({});
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [completedPlanTaskIds, setCompletedPlanTaskIds] = useState<string[]>([]);
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState<number>(45);
  const [aiStudyPlan, setAiStudyPlan] = useState<AiStudyPlan | null>(null);
  const [chatByDocId, setChatByDocId] = useState<Record<string, ChatMessage[]>>({});
  const [reviewedTopicNames, setReviewedTopicNames] = useState<string[]>([]);
  const [uploadedPdf, setUploadedPdf] = useState<UploadedPdfFile | null>(null);

  const refreshAiStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/status", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { configured: boolean; model?: string };
        setAiConfigured(data.configured);
        if (data.model) setAiModel(data.model);
      } else {
        setAiConfigured(false);
      }
    } catch {
      setAiConfigured(false);
    }
  }, []);

  // Load persisted state from localStorage on mount without synchronous setState in effect
  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (Array.isArray(parsed.extractedDocuments)) {
            setExtractedDocuments(parsed.extractedDocuments);
          }
          if (
            typeof parsed.activeDocumentId === "string" ||
            parsed.activeDocumentId === null
          ) {
            setActiveDocumentId(parsed.activeDocumentId ?? null);
          }
          if (Array.isArray(parsed.materials)) setMaterials(parsed.materials);
          if (Array.isArray(parsed.activities)) setActivities(parsed.activities);
          if (Array.isArray(parsed.bookmarkedNoteIds)) {
            setBookmarkedNoteIds(parsed.bookmarkedNoteIds);
          }
          if (parsed.aiNotesByDocId) setAiNotesByDocId(parsed.aiNotesByDocId);
          if (parsed.aiMapsByDocId) setAiMapsByDocId(parsed.aiMapsByDocId);
          if (parsed.aiQuizzesByDocId) setAiQuizzesByDocId(parsed.aiQuizzesByDocId);
          if (Array.isArray(parsed.quizAttempts)) setQuizAttempts(parsed.quizAttempts);
          if (Array.isArray(parsed.completedPlanTaskIds)) {
            setCompletedPlanTaskIds(parsed.completedPlanTaskIds);
          }
          if (typeof parsed.dailyStudyMinutes === "number") {
            setDailyStudyMinutes(parsed.dailyStudyMinutes);
          }
          if (parsed.aiStudyPlan !== undefined) setAiStudyPlan(parsed.aiStudyPlan);
          if (parsed.chatByDocId) setChatByDocId(parsed.chatByDocId);
          if (Array.isArray(parsed.reviewedTopicNames)) {
            setReviewedTopicNames(parsed.reviewedTopicNames);
          }
        }
      } catch {
        // Ignore corrupt localStorage and start clean
      } finally {
        setHydrated(true);
      }
    });

    fetch("/api/ai/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("status"))))
      .then((data: { configured: boolean; model?: string }) => {
        if (cancelled) return;
        setAiConfigured(data.configured);
        if (data.model) setAiModel(data.model);
      })
      .catch(() => {
        if (!cancelled) setAiConfigured(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Save state to localStorage whenever key state updates
  useEffect(() => {
    if (!hydrated) return;
    try {
      const stateToSave: PersistedState = {
        extractedDocuments,
        activeDocumentId,
        materials,
        activities,
        bookmarkedNoteIds,
        aiNotesByDocId,
        aiMapsByDocId,
        aiQuizzesByDocId,
        quizAttempts,
        completedPlanTaskIds,
        dailyStudyMinutes,
        aiStudyPlan,
        chatByDocId,
        reviewedTopicNames,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore quota exceeded errors gracefully
    }
  }, [
    hydrated,
    extractedDocuments,
    activeDocumentId,
    materials,
    activities,
    bookmarkedNoteIds,
    aiNotesByDocId,
    aiMapsByDocId,
    aiQuizzesByDocId,
    quizAttempts,
    completedPlanTaskIds,
    dailyStudyMinutes,
    aiStudyPlan,
    chatByDocId,
    reviewedTopicNames,
  ]);

  const activeDocument = useMemo(() => {
    if (!activeDocumentId) return extractedDocuments[0] ?? null;
    return (
      extractedDocuments.find((d) => d.id === activeDocumentId) ??
      extractedDocuments[0] ??
      null
    );
  }, [extractedDocuments, activeDocumentId]);

  const realTopicPerformances = useMemo(
    () => buildRealTopicPerformances(quizAttempts, reviewedTopicNames),
    [quizAttempts, reviewedTopicNames]
  );

  const addExtractedDocument = useCallback((doc: ExtractedDocument) => {
    setExtractedDocuments((prev) => [doc, ...prev]);
    setActiveDocumentId(doc.id);

    const materialEntry: StudyMaterial = {
      id: doc.id,
      title: doc.title,
      sourceType: doc.sourceType,
      subject: doc.subject,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      url: doc.url,
      rawTextPreview: doc.extractedText.slice(0, 140),
      wordCount: doc.wordCount,
      pageCount: doc.pageCount,
      addedAt: "Extracted in session • Just now",
      isDemoSample: false,
    };

    setMaterials((prev) => [materialEntry, ...prev]);
    if (doc.sourceType === "pdf" && doc.fileName) {
      setUploadedPdf({
        id: doc.id,
        fileName: doc.fileName,
        fileSize: doc.fileSize ?? "",
        sizeBytes: doc.sizeBytes ?? 0,
        subject: doc.subject,
        uploadedAt: "Just now",
      });
    }

    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title: `Extracted ${doc.sourceType.toUpperCase()}: ${doc.fileName ?? doc.title}`,
        category: "upload",
        subject: doc.subject,
        durationLabel: `${doc.wordCount} words`,
        timestamp: "Just now",
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const removeExtractedDocument = useCallback((id: string) => {
    setExtractedDocuments((prev) => prev.filter((d) => d.id !== id));
    setMaterials((prev) => prev.filter((m) => m.id !== id));
    setUploadedPdf((prev) => (prev && prev.id === id ? null : prev));
    setActiveDocumentId((prev) => (prev === id ? null : prev));
    setAiNotesByDocId((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setAiMapsByDocId((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setAiQuizzesByDocId((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setChatByDocId((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const logDemoPractice = useCallback((
    title: string,
    subject: string,
    category: StudyActivity["category"]
  ) => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title,
        category,
        subject,
        durationLabel: "Completed",
        timestamp: "Just now",
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const saveAiNote = useCallback((docId: string, note: SmartNote) => {
    setAiNotesByDocId((prev) => ({ ...prev, [docId]: note }));
    logDemoPractice(`Generated AI Smart Notes: ${note.title}`, note.subject, "notes");
  }, [logDemoPractice]);

  const saveAiMap = useCallback((docId: string, map: KnowledgeMapGraph) => {
    setAiMapsByDocId((prev) => ({ ...prev, [docId]: map }));
    logDemoPractice(
      `Generated AI Knowledge Map: ${map.mainTopic}`,
      map.subject,
      "map"
    );
  }, [logDemoPractice]);

  const saveAiQuiz = useCallback((docId: string, questions: SmartQuizQuestion[]) => {
    setAiQuizzesByDocId((prev) => ({ ...prev, [docId]: questions }));
  }, []);

  const saveAiStudyPlan = useCallback((plan: AiStudyPlan) => {
    setAiStudyPlan(plan);
    logDemoPractice("Generated Personal AI Study Plan", "Study Plan", "plan");
  }, [logDemoPractice]);

  const appendChatMessages = useCallback((docId: string, messages: ChatMessage[]) => {
    setChatByDocId((prev) => ({
      ...prev,
      [docId]: [...(prev[docId] ?? []), ...messages],
    }));
  }, []);

  const clearChatHistory = useCallback((docId: string) => {
    setChatByDocId((prev) => {
      const next = { ...prev };
      delete next[docId];
      return next;
    });
  }, []);

  const addDemoMaterial = useCallback((
    material: Omit<StudyMaterial, "id" | "addedAt" | "isDemoSample">
  ): string => {
    const id = `local-${Date.now()}`;
    const newMaterial: StudyMaterial = {
      ...material,
      id,
      addedAt: "Uploaded in session • Just now",
      isDemoSample: false,
    };

    setMaterials((prev) => [newMaterial, ...prev]);
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title: `Added ${material.sourceType.toUpperCase()}: ${material.title}`,
        category: "upload",
        subject: material.subject || "General",
        durationLabel: material.fileSize ?? "Session Input",
        timestamp: "Just now",
      },
      ...prev.slice(0, 14),
    ]);
    return id;
  }, []);

  const removeMaterial = useCallback((id: string) => {
    removeExtractedDocument(id);
  }, [removeExtractedDocument]);

  const selectUploadedPdf = useCallback((
    pdf: Omit<UploadedPdfFile, "id" | "uploadedAt">
  ): UploadedPdfFile => {
    const materialId = addDemoMaterial({
      title: pdf.fileName.replace(/\.pdf$/i, ""),
      sourceType: "pdf",
      subject: pdf.subject,
      fileName: pdf.fileName,
      fileSize: pdf.fileSize,
    });

    const savedPdf: UploadedPdfFile = {
      ...pdf,
      id: materialId,
      uploadedAt: "Just now",
    };
    setUploadedPdf(savedPdf);
    return savedPdf;
  }, [addDemoMaterial]);

  const clearUploadedPdf = useCallback(() => {
    setUploadedPdf((prev) => {
      if (prev) {
        removeExtractedDocument(prev.id);
      }
      return null;
    });
  }, [removeExtractedDocument]);

  const toggleBookmarkNote = useCallback((noteId: string) => {
    setBookmarkedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId]
    );
  }, []);

  const markTopicReviewed = useCallback((topicName: string) => {
    setReviewedTopicNames((prev) =>
      prev.includes(topicName) ? prev : [...prev, topicName]
    );
  }, []);

  const recordQuizAttempt = useCallback((
    attempt: Omit<QuizAttempt, "id" | "completedAt" | "isSample">
  ) => {
    const newAttempt: QuizAttempt = {
      ...attempt,
      id: `quiz-${Date.now()}`,
      completedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isSample: false,
    };

    setQuizAttempts((prev) => [newAttempt, ...prev]);

    const percent = Math.round((attempt.score / Math.max(1, attempt.total)) * 100);
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title: `Quiz: ${attempt.topicTitle} (${attempt.score}/${attempt.total})`,
        category: "teach",
        subject: attempt.subject,
        durationLabel: `${percent}%`,
        timestamp: "Just now",
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const togglePlanTask = useCallback((taskId: string) => {
    setCompletedPlanTaskIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId]
    );
  }, []);

  const resetSessionData = useCallback(() => {
    setExtractedDocuments([]);
    setActiveDocumentId(null);
    setMaterials(SAMPLE_MATERIALS);
    setActivities(SAMPLE_RECENT_ACTIVITY);
    setBookmarkedNoteIds([]);
    setAiNotesByDocId({});
    setAiMapsByDocId({});
    setAiQuizzesByDocId({});
    setQuizAttempts([]);
    setCompletedPlanTaskIds([]);
    setAiStudyPlan(null);
    setChatByDocId({});
    setReviewedTopicNames([]);
    setUploadedPdf(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const contextValue = useMemo<StudyContextValue>(
    () => ({
      hydrated,
      aiConfigured,
      aiModel,
      refreshAiStatus,
      extractedDocuments,
      activeDocument,
      activeDocumentId,
      setActiveDocumentId,
      addExtractedDocument,
      removeExtractedDocument,
      materials,
      activities,
      bookmarkedNoteIds,
      aiNotesByDocId,
      aiMapsByDocId,
      aiQuizzesByDocId,
      saveAiNote,
      saveAiMap,
      saveAiQuiz,
      quizAttempts,
      realTopicPerformances,
      topicPerformances: realTopicPerformances,
      completedPlanTaskIds,
      dailyStudyMinutes,
      aiStudyPlan,
      saveAiStudyPlan,
      chatByDocId,
      appendChatMessages,
      clearChatHistory,
      uploadedPdf,
      addDemoMaterial,
      removeMaterial,
      selectUploadedPdf,
      clearUploadedPdf,
      toggleBookmarkNote,
      markTopicReviewed,
      logDemoPractice,
      recordQuizAttempt,
      togglePlanTask,
      setDailyStudyMinutes,
      resetSessionData,
    }),
    [
      hydrated,
      aiConfigured,
      aiModel,
      refreshAiStatus,
      extractedDocuments,
      activeDocument,
      activeDocumentId,
      addExtractedDocument,
      removeExtractedDocument,
      materials,
      activities,
      bookmarkedNoteIds,
      aiNotesByDocId,
      aiMapsByDocId,
      aiQuizzesByDocId,
      saveAiNote,
      saveAiMap,
      saveAiQuiz,
      quizAttempts,
      realTopicPerformances,
      completedPlanTaskIds,
      dailyStudyMinutes,
      aiStudyPlan,
      saveAiStudyPlan,
      chatByDocId,
      appendChatMessages,
      clearChatHistory,
      uploadedPdf,
      addDemoMaterial,
      removeMaterial,
      selectUploadedPdf,
      clearUploadedPdf,
      toggleBookmarkNote,
      markTopicReviewed,
      logDemoPractice,
      recordQuizAttempt,
      togglePlanTask,
      resetSessionData,
    ]
  );

  return (
    <StudyContext.Provider value={contextValue}>
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) {
    throw new Error("useStudy must be used inside a StudyProvider");
  }
  return ctx;
}
