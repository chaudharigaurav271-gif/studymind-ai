# STUDYMIND AI

**Your Personal AI Learning Brain.**

STUDYMIND AI is a full-stack Next.js 16 + TypeScript + Tailwind CSS educational assistant that helps college students turn lecture PDFs, Word docs, PowerPoint decks, YouTube videos, and class notes into structured study notes, visual knowledge maps, quizzes, weakness diagnostics, personalized study plans, and page-cited Q&A.

## Core User Journey

1. **Upload Study Material (`/upload`)** — Drag and drop or browse `.pdf`, `.docx`, or `.pptx` files, extract YouTube captions, or paste raw text. Multi-page PDF extraction (`unpdf`) preserves page numbers and detects scanned image-only PDFs cleanly.
2. **Generate Smart Notes (`/notes`)** — Generates simple explanations, summaries, definitions, key points, examples, and exam questions via Gemini, with Copy and Download `.md`.
3. **Explore AI Knowledge Map (`/knowledge-map`)** — Visualizes main topics, subtopics, and concepts with clickable nodes and mastery indicators synced from quiz results.
4. **Take Smart Quiz & Teach Me Mode (`/teach`)** — Generates easy/medium/hard MCQs with a timer, scoring, and incorrect-answer review, or analyzes your own-words explanation using Gemini.
5. **Detect Weak Topics (`/weakness`)** — Calculates topic-wise performance (`Strong`, `Medium`, `Weak`) directly from actual recorded quiz answers.
6. **Generate Personal Study Plan (`/study-plan`)** — Builds a daily revision schedule prioritizing weak topics with practice questions and progress checkboxes.
7. **AI Study Chatbot (`/chat`)** — Answers questions strictly grounded in the extracted document pages and cites source page numbers.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Document Extraction:** `unpdf` (PDF), `mammoth` (DOCX), `jszip` (PPTX)
- **AI SDK:** `@google/genai` (`gemini-3.5-flash-lite` via Interactions API)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure your server-side Gemini API key in `.env.local` (already gitignored by `.env*`):
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

## Server API Routes

- `POST /api/extract` — Extracts text and page metadata from PDF, DOCX, PPTX, YouTube URLs, or pasted text.
- `GET /api/ai/status` — Reports whether `GEMINI_API_KEY` is configured on the server without exposing the key.
- `POST /api/ai/notes` — Generates structured Smart Notes from extracted text.
- `POST /api/ai/knowledge-map` — Generates concept graph nodes and connections.
- `POST /api/ai/quiz` — Generates difficulty-tagged 4-option MCQs.
- `POST /api/ai/teach` — Evaluates a student's own-words explanation.
- `POST /api/ai/study-plan` — Generates a personalized daily revision plan.
- `POST /api/ai/chat` — Grounded Q&A over extracted document pages with source page citations.
