export type MaterialSourceType = "pdf" | "docx" | "pptx" | "youtube" | "text";

export type MasteryLevel = "strong" | "medium" | "weak";

export type QuizDifficulty = "easy" | "medium" | "hard";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ExtractedDocument {
  id: string;
  title: string;
  sourceType: MaterialSourceType;
  subject: string;
  fileName?: string;
  fileSize?: string;
  sizeBytes?: number;
  url?: string;
  extractedText: string;
  pages: ExtractedPage[];
  pageCount: number;
  wordCount: number;
  extractedAt: string;
  isSample: boolean;
}

export interface StudyMaterial {
  id: string;
  title: string;
  sourceType: MaterialSourceType;
  subject: string;
  fileName?: string;
  fileSize?: string;
  url?: string;
  rawTextPreview?: string;
  wordCount?: number;
  pageCount?: number;
  addedAt: string;
  isDemoSample: boolean;
}

export interface NoteDefinition {
  id: string;
  term: string;
  definition: string;
  tag?: string;
}

export interface NoteKeyPoint {
  id: string;
  title: string;
  detail: string;
}

export interface NoteExample {
  id: string;
  title: string;
  scenario: string;
  takeaway: string;
}

export interface NoteExamQuestion {
  id: string;
  question: string;
  answerHint: string;
}

export interface SmartNote {
  id: string;
  documentId?: string;
  title: string;
  subject: string;
  sourceLabel: string;
  readTime: string;
  updatedAt: string;
  isSampleData: boolean;
  simpleExplanation?: string;
  summary: string;
  definitions: NoteDefinition[];
  keyPoints: NoteKeyPoint[];
  examples: NoteExample[];
  examQuestions?: NoteExamQuestion[];
}

export interface KnowledgeNode {
  id: string;
  label: string;
  role: "core" | "subtopic" | "concept";
  mastery: MasteryLevel;
  x: number;
  y: number;
  description: string;
  keyTerms: string[];
  connections: string[];
}

export interface KnowledgeMapGraph {
  id: string;
  documentId?: string;
  subject: string;
  mainTopic: string;
  subtitle: string;
  isSampleData?: boolean;
  nodes: KnowledgeNode[];
}

export interface TopicPerformance {
  id: string;
  topic: string;
  subject: string;
  level: MasteryLevel;
  masteryScore: number;
  recallRate: number;
  sessionsCount: number;
  lastPracticed: string;
  recommendedAction: string;
  relatedNoteId: string;
  teachTopicId: string;
  isSampleData?: boolean;
}

export interface ExpectedConcept {
  id: string;
  label: string;
  keywords: string[];
}

export interface TeachTopic {
  id: string;
  topic: string;
  subject: string;
  promptQuestion: string;
  sampleStudentAttempt: string;
  expectedConcepts: ExpectedConcept[];
  sampleFeedback: {
    overallImpression: string;
    strengths: string[];
    improvements: string[];
    followUpPrompt: string;
  };
}

export interface TeachEvaluationResult {
  scorePercent: number;
  overallSummary: string;
  missingConcepts: string[];
  corrections: string[];
  simpleExplanation: string;
  improvements: string[];
  followUpQuestion: string;
}

export interface StudyActivity {
  id: string;
  title: string;
  category: "notes" | "upload" | "map" | "weakness" | "teach" | "chat" | "plan";
  subject: string;
  durationLabel: string;
  timestamp: string;
}

export interface WeeklyStudyDay {
  day: string;
  hours: number;
  topics: number;
}

export interface SmartQuizQuestion {
  id: string;
  topicId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
  difficulty?: QuizDifficulty;
}

export interface QuizAnswerDetail {
  questionId: string;
  question: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  conceptTag: string;
  explanation: string;
  difficulty?: QuizDifficulty;
}

export interface QuizAttempt {
  id: string;
  documentId?: string;
  topicId: string;
  topicTitle: string;
  subject: string;
  score: number;
  total: number;
  missedConcepts: string[];
  answers?: QuizAnswerDetail[];
  completedAt: string;
  isSample: boolean;
}

export interface UploadedPdfFile {
  id: string;
  fileName: string;
  fileSize: string;
  sizeBytes: number;
  subject: string;
  uploadedAt: string;
  file?: File;
}

export interface AiStudyPlanTask {
  id: string;
  dayLabel: string;
  topic: string;
  priority: MasteryLevel;
  durationMinutes: number;
  revisionTask: string;
  practiceQuestion: string;
}

export interface AiStudyPlan {
  id: string;
  documentTitle?: string;
  generatedAt: string;
  overview: string;
  tasks: AiStudyPlanTask[];
  isSampleOrRuleBased: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citedPages?: number[];
  unsupportedNotice?: boolean;
  timestamp: string;
  isError?: boolean;
}
