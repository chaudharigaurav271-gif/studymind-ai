# DESIGN.md — STUDYMIND AI

> **Your Personal AI Learning Brain.**  
> Design system, component specification, layout architecture, accessibility standards, and UX content guidelines for the **STUDYMIND AI** web application.

---

## 1. Overview

### Purpose & Scope
**STUDYMIND AI** is a full-stack AI-powered study assistant web application built with **Next.js 16**, **TypeScript**, **Tailwind CSS v4**, **Lucide React**, and server-side **Google Gemini API** integration (`@google/genai`). It transforms raw study materials (PDF, DOCX, PPTX, YouTube lecture transcripts, or pasted text) into structured study notes, interactive visual concept maps, adaptive MCQs, self-explanation feedback, real quiz-based weakness diagnostics, personalized revision plans, and page-cited document chat.

### Target Users & Platform
| Attribute | Specification |
| --- | --- |
| **Primary Users** | College students, exam-prep learners, self-paced technical learners |
| **Secondary Users** | Hackathon evaluators, instructors reviewing AI study workflows |
| **Platform** | Responsive web application (desktop-first productivity shell + full mobile browser support) |
| **Visual Tone** | Dark obsidian-navy (`#040711` / `#0a0d1d`), indigo-violet-sky gradients, modern glassmorphism, beginner-friendly English labels |
| **Product Principles** | **5-Second Clarity:** Dashboard explains where to start immediately. **Honest AI:** Never fake extracted content, quiz metrics, or AI answers without an active `GEMINI_API_KEY`; label sample/demo data explicitly. |

### Core User Journeys
1. **Primary 6-Step Learning Loop**:
   `Upload Material (/upload)` → `Generate Smart Notes (/notes)` → `Explore Knowledge Map (/knowledge-map)` → `Smart Quiz & Teach Me (/teach)` → `Detect Weak Topics (/weakness)` → `Personal Study Plan (/study-plan)`
2. **Contextual Document Q&A Journey**:
   `Upload Material (/upload)` → `AI Study Chatbot (/chat)` (grounded strictly in extracted pages with `Page N` citations).
3. **Quick Resume Journey**:
   `Dashboard (/)` evaluates live session state (`activeDocument`, generated notes/maps, quiz attempts, weak topics, plan tasks) and surfaces a single `Continue Learning` destination.

---

## 2. Visual Language

### Color Palette
All surfaces derive from a deep obsidian/navy base layered with subtle frosted glass and indigo-violet-sky accents.

| Token Role | Hex / Value | Usage |
| --- | --- | --- |
| **Background Obsidian** | `#040711` | Primary viewport canvas, inner input wells, monospace preview boxes |
| **Background Navy** | `#0a0d1d` | Elevated panel gradient stop and ambient mesh mid-tone |
| **Sidebar / Chrome Base** | `rgba(5, 9, 22, 0.90)` | Desktop fixed sidebar & mobile header with `backdrop-blur` |
| **Glass Surface** | `rgba(255, 255, 255, 0.042)` → `rgba(8, 12, 28, 0.80)` | `.glass-panel` cards, step bars, workspace containers |
| **Glass Hairline Border** | `rgba(255, 255, 255, 0.09)` / `rgba(148, 163, 184, 0.14)` | Card edges, subtle dividers, neutral pills |
| **Primary Accent (Indigo)** | `#6366f1` | Primary gradient start, active step pill, key focus highlights, chart stroke |
| **Secondary Accent (Violet)** | `#8b5cf6` | Primary gradient midpoint, Knowledge Map edges, Teach Me / Plan accents |
| **Tertiary Accent (Sky Blue)** | `#38bdf8` | Explanations box, map edge gradient end, chatbot quick links |
| **Text Primary** | `#f1f5f9` / `#ffffff` | Headings, active labels, card titles, selected answers |
| **Text Secondary** | `#cbd5e1` (`slate-300`) | Body paragraphs, summaries, definitions, task descriptions |
| **Text Muted** | `#94a3b8` (`slate-400`) / `#64748b` (`slate-500`) | Helper subtitles, timestamps, metadata, placeholders |
| **Success / Strong Mastery** | `#10b981` (`emerald-500`) / `#34d399` (`emerald-400`) | Correct quiz options, `Strong` mastery (≥80%), completed checklist steps |
| **Warning / Medium Mastery** | `#f59e0b` (`amber-500`) / `#fcd34d` (`amber-300`) | `Medium` mastery (60%–79%), API key setup banner, sample demo notices |
| **Error / Weak Mastery** | `#f43f5e` (`rose-500`) / `#fda4af` (`rose-300`) | Validation errors, incorrect quiz choices, `Weak` topics (<60%), remove hover |

### Typography Scale
Fonts are defined offline-safe in CSS (`--font-sans` and `--font-mono` in `src/app/globals.css`) with no runtime Google Fonts network dependency so builds succeed in isolated environments.

- **Sans-Serif (`--font-sans`)**: `"Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif`
- **Monospace (`--font-mono`)**: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`

| Style Role | Font Stack | Size (Mobile → Desktop) | Weight | Tracking / Line Height | Usage |
| --- | --- | --- | --- | --- | --- |
| **Hero Display (`H1` Home)** | `--font-sans` | `30px` → `42px` | `800` (ExtraBold) | `-0.025em` / `1.12` | Dashboard hero headline (`.gradient-text`) |
| **Page Title (`H1`)** | `--font-sans` | `24px` → `30px` | `700` (Bold) | `-0.025em` / `1.2` | `PageHeader` titles across feature pages |
| **Section Heading (`H2`)** | `--font-sans` | `18px` → `20px` | `700` (Bold) | `-0.01em` / `1.3` | Major card section headers & Node Inspector title |
| **Card Title (`H3` / `H4`)** | `--font-sans` | `14px` → `16px` | `600` (SemiBold) | `0em` / `1.35` | Task titles, definition terms, KPI headers |
| **Body Copy** | `--font-sans` | `14px` (`text-sm`) → `16px` (`sm:text-base`) | `400` | `0em` / `1.6` | Summaries, explanations, feedback prose |
| **UI Label / Micro Copy** | `--font-sans` | `12px` (`text-xs`) | `500`–`600` | `0.01em` / `1.4` | Badges, buttons, helper tips, breadcrumbs |
| **Eyebrow / Section Tag** | `--font-sans` | `10px`–`12px` | `600` | `0.16em`–`0.18em` uppercase | Sidebar section label (`LEARNING FLOW`), step eyebrow |
| **Telemetry & Code Preview** | `--font-mono` | `11px`–`12px` | `400`–`700` | `0em` / `1.5` | Extracted text preview, quiz timer (`08:42`), word counts, SVG % |

### Spacing Scale (4px Base Grid)
| Token / Class | Value | Standard Usage |
| --- | --- | --- |
| `0.5` / `1` | `2px` / `4px` | Fine icon-to-text gap adjustments |
| `1.5` / `2` | `6px` / `8px` | Pill badge padding, compact button rows (`gap-2`) |
| `3` / `3.5` | `12px` / `14px` | List item vertical stack, option card padding (`p-3.5`) |
| `4` | `16px` | Compact card padding (`p-4`), form grid gap, mobile horizontal page padding |
| `5` | `20px` | Metric card padding (`p-5`), nested panel padding |
| `6` | `24px` | Standard `GlassCard` padding (`p-6`), desktop section gap (`space-y-6` / `gap-6`) |
| `8` / `10` | `32px` / `40px` | Page vertical spacing (`space-y-8`), desktop container padding (`lg:px-10 lg:py-8`), hero card padding |

### Border Radius Scale
| Token / Class | Radius | Usage |
| --- | --- | --- |
| `rounded-md` | `6px` | Compact tags, inline code spans, day labels |
| `rounded-lg` | `8px` | Icon squares, toolbar zoom controls, secondary mini-actions |
| `rounded-xl` | `12px` | Primary/secondary buttons, inputs, selects, nav items, sub-cards |
| `rounded-2xl` | `16px` | Standard `GlassCard`, drag-and-drop zone, chat bubbles, textareas |
| `rounded-3xl` | `24px` | Hero welcome banner on Dashboard |
| `rounded-full` | `9999px` | `StatusBadge`, step circles, progress bars, topic chips |

### Shadows & Surface Elevation
| Token / Utility | Definition | Usage |
| --- | --- | --- |
| **`.glass-panel`** | Linear gradient (`rgba(255,255,255,0.042)` → `rgba(8,12,28,0.8)`), `backdrop-filter: blur(18px)`, `1px solid rgba(255,255,255,0.09)`, `0 12px 36px -12px rgba(2,6,23,0.78)` + inner top highlight | Primary card container surface |
| **`.glass-panel-hover:hover`** | `translateY(-2px)`, border `rgba(129,140,248,0.34)`, shadow `0 20px 44px -16px rgba(2,6,23,0.88), 0 0 28px -8px rgba(99,102,241,0.24)` | Clickable cards, material tiles, daily plan tasks |
| **`.gradient-border-btn`** | `linear-gradient(135deg, #6366f1 0%, #8b5cf6 52%, #3b82f6 100%)`, shadow `0 8px 24px -6px rgba(99,102,241,0.5)` | Primary CTA buttons |
| **Card Accents (`GlassCard`)** | Colored `25%` border + `0 0 32px -14px <accent-rgba>` (`indigo`, `violet`, `blue`, `amber`, `rose`, `emerald`) | Semantic emphasis (active upload, KPI cards, quiz result, error/weak cards) |
| **`.canvas-grid`** | `#040711` (`72%`) over 24px dot matrix + 48px hairline grid | AI Knowledge Map interactive SVG stage |

---

## 3. Components

All UI icons come from `lucide-react` (`14px`–`20px` stroke icons). Every interactive control defines explicit **Default, Hover, Focus, Disabled, and Error** states.

### Buttons
| Variant | Visual Spec | Default | Hover | Focus | Disabled | Error / Destructive |
| --- | --- | --- | --- | --- | --- | --- |
| **Primary Gradient CTA** | `.gradient-border-btn`, `rounded-xl px-5 py-2.5 text-sm font-semibold text-white` | Indigo-Violet-Blue gradient + soft shadow | `translateY(-1px)`, `brightness(1.08)`, deeper violet glow | Browser default or `focus-visible:outline-2 focus-visible:outline-indigo-400` | `opacity-45` / `opacity-60`, `cursor-not-allowed`, no hover lift | Pair with inline alert banner above/below form |
| **Secondary Glass Button** | `border border-white/15 bg-white/[0.04] rounded-xl px-4 py-2.5 text-slate-200` | Translucent slate glass | `border-indigo-400/40 bg-indigo-500/15 text-white` | `focus:border-indigo-400 focus:outline-none` | `opacity-45`, pointer muted | — |
| **Segmented Control Pill** | Container: `rounded-xl border border-white/10 bg-[#040711]/75 p-1` | Active: gradient or `bg-indigo-500 text-white`; Inactive: `text-slate-400` | Inactive: `hover:text-white hover:bg-white/[0.05]` | Keyboard focus outline | N/A | — |
| **Destructive / Remove Action** | Ghost button (`text-slate-400 rounded-lg px-2.5 py-1.5`) | Subtle slate icon + label | `border-rose-500/30 bg-rose-500/10 text-rose-300` | Visible focus border | `opacity-45` | `border-rose-500/40 bg-rose-950/30 text-rose-200` |

### Inputs, File Dropzone & Forms
| Component | Default | Hover | Focus | Disabled | Error |
| --- | --- | --- | --- | --- | --- |
| **Text / Search / URL Input** | `rounded-xl border border-white/10 bg-[#040711]/80 px-4 py-3 text-sm text-white placeholder:text-slate-500` | Border subtly brightens | `focus:border-indigo-400/60 focus:outline-none` | `disabled:opacity-50` | Adjacent `role="alert"` rose banner explaining fix |
| **Textarea (`Paste Text`, `Teach Me`)** | `rounded-2xl border border-white/10 bg-[#040711]/80 p-4 text-sm leading-relaxed` + live word counter | Border brightens | `focus:border-indigo-400/60 focus:outline-none` | `disabled:opacity-50` | Submit disabled below minimum length (`<15` or `<25` chars) |
| **Select Dropdown (`Subject`, `Doc Switch`)** | `rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2 text-xs/sm text-slate-100` | `hover:border-white/25` | `focus:border-indigo-400/60 focus:outline-none` | `disabled:opacity-50` | — |
| **Drag & Drop File Zone + Native `<input type="file">`** | Hidden native `<input>` triggered by visible `"Choose File"` CTA; `border-2 border-dashed border-indigo-500/35 bg-[#040711]/55` | `hover:border-indigo-400/60`; active drag-over switches to `border-indigo-400 bg-indigo-500/15` + glow | Focused CTA button opens Windows/OS File Explorer | Button disabled & progress bar shown during extraction | Inline `AlertCircle` rose alert for empty, >25 MB, bad MIME, corrupted, or scanned OCR-unsupported PDFs |
| **Task Toggle Checkbox (`Study Plan`)** | Unchecked `Circle` (`text-slate-500`); Checked `CheckCircle2` (`text-emerald-400`) | `scale-105 text-indigo-300` | Keyboard focusable `<button>` with `aria-label` | — | — |

### Cards & Interactive Tiles
| Component | Anatomy | States |
| --- | --- | --- |
| **`GlassCard`** | Rounded-2xl container supporting `hover?: boolean` and `accent?: "none" \| "indigo" \| "violet" \| "blue" \| "amber" \| "rose" \| "emerald"` | Default glass → Hover lift (`-2px`) when `hover` enabled → Semantic glow border via `accent` |
| **KPI Metric Card (`Dashboard`)** | Uppercase label, right icon badge (`36px`), `text-3xl font-extrabold` number, honest sub-label | Hover lift + indigo/violet/blue/emerald-or-rose accent |
| **Quiz MCQ Option Card (`Teach`)** | 2-column desktop grid (`A`–`D` monospace square badge + answer copy + status icon) | Default (`border-white/10`) → Hover (`border-indigo-400/35`) → Selected (`border-indigo-400/60 bg-indigo-500/20`) → Submitted Correct (`emerald`) / Incorrect (`rose`) / Disabled post-submit |
| **Knowledge Map SVG Nodes** | Rounded rect cards / central radial core node inside pan/zoomable SVG `<svg viewBox="0 0 820 520">` | Default mastery stroke (`emerald`/`amber`/`rose`) → Selected dashed halo ring → Click updates Node Inspector panel |

### Tables & Structured Lists
STUDYMIND AI avoids dense fixed-width HTML `<table>` layouts so mobile viewports never require horizontal scrolling for core reading. Structured records render as responsive stacked list cards or 2-column grids:
- **Page-by-Page Preview Selector (`/upload`)**: Horizontal scrollable pill bar (`no-scrollbar`) switching monospace text viewport between `All Pages` and `Page N`.
- **Quiz Attempt History (`/weakness`) & Recent Activity (`/`)**: Single-column clickable cards with title, metadata (`subject • score/duration`), and relative timestamp.
- **Daily Plan Task Rows (`/study-plan`)**: Left circular completion toggle + badge cluster (`Day N`, Priority `StatusBadge`, clock duration) + embedded `Practice Question` callout + right `Notes` / `Quiz` deep links.

### Modals, Drawers & Banners
| Overlay / Feedback | Behavior & States |
| --- | --- |
| **Mobile Slide-Over Drawer (`AppShell`)** | Shown below `lg` (`<1024px`) on menu button click. Full-height backdrop (`bg-black/70 backdrop-blur-sm`) closes on click-outside, `Close` button, or route navigation; renders `w-72` left navigation panel. |
| **Collapsible Answer Hint (`Notes`)** | Native HTML `<details>`/`<summary>` toggle (`Reveal Answer Hint`) inside Exam Question cards; zero layout shift, accessible via keyboard `Enter`/`Space`. |
| **`AiSetupBanner`** | Conditional warning banner (`role="status"`, amber accent) rendered only when `/api/ai/status` reports `GEMINI_API_KEY` is missing; includes `Re-check Key` button. |
| **`DemoNotice`** | Informational amber/indigo callout clearly marking sample baseline decks/maps/topics when user data has not yet been created. |

### Navigation Architecture
| Element | Behavior |
| --- | --- |
| **Desktop Sidebar (`AppShell`)** | Fixed left column `w-72` (`288px`) visible at `lg+` (`≥1024px`). Displays brand lockup (`STUDYMIND AI`), numbered 1–6 workflow routes + `Home` + `AI Study Chatbot`, weak-topic count badge on Step 5, `Active Material` pill card, and `Gemini AI Connected` live pulse footer. Active state uses `border-indigo-400/30 bg-indigo-500/15 text-white`. |
| **Mobile Top Header (`AppShell`)** | Sticky top bar (`lg:hidden`) with compact brand mark and `40px × 40px` hamburger toggle button. |
| **`JourneyStepBar`** | Two variants: `compact` (horizontal scrollable connected 6-step bar on Steps 1–6, showing emerald `Check` icon for completed steps `< currentStep`, gradient active pill for `currentStep`, slate pills for upcoming steps) and `grid` (6-column clickable step overview cards on Dashboard). |

---

## 4. Layout

### Application Shell & Grid System
- **Outer Shell**: `.studymind-backdrop` full-height dark canvas (`min-h-screen`), offset by `lg:pl-72` on desktop so main content sits beside the fixed sidebar.
- **Content Container**: `max-w-7xl` (`1280px`) centered with responsive gutters: `px-4 py-6 sm:px-6 lg:px-10 lg:py-8`.
- **Workspace Split Pattern**: Asymmetric `12`-column CSS grid (`grid-cols-1 lg:grid-cols-12 gap-6`) balancing primary workspaces (`7` or `8` columns) against context inspectors/result summaries (`4` or `5` columns).

### Breakpoints
| Breakpoint | Min Width | Layout Changes |
| --- | --- | --- |
| **Base (Mobile)** | `<640px` | Single-column stacks (`grid-cols-1`), sticky mobile top header, slide-over nav drawer, horizontal scrolling compact `JourneyStepBar` |
| **`sm`** | `640px` | 2-column grids for definitions, MCQ options, metrics, and compact action bars |
| **`md`** | `768px` | 2–3 column uploaded material cards and filter toolbars align horizontally |
| **`lg`** | `1024px` | Fixed `288px` desktop sidebar replaces mobile header (`lg:hidden` hidden); 12-column split workspaces activate (`/teach`, `/study-plan`, `/chat`, `/notes`, `/`) |
| **`xl`** | `1280px` | Full 6-column `JourneyStepBar` strip on Dashboard; 4-column KPI cards; 8/4 split on `/knowledge-map` canvas & inspector |

### Page Templates (All 8 Routes)
| Route | Page | Primary Layout Pattern |
| --- | --- | --- |
| `/` | Dashboard | Hero Banner (`7/5` split) → 6-Step Journey Strip → 4 KPI Cards → Overall Progress (`5`) + Recent Activity (`7`) |
| `/upload` | Upload Study Material | Compact Step Bar → Full-width Tabbed Dropzone Card → Extracted Preview Box → 3-Col Uploaded Materials Grid |
| `/notes` | AI Smart Notes | Compact Step Bar → Generator Banner → Left Search/Anchor/Decks Sidebar (`4`) + Right Structured Sections (`8`) |
| `/knowledge-map` | AI Knowledge Map | Compact Step Bar → Header Map Switchers → Left `.canvas-grid` SVG Stage (`8`) + Right Node Inspector (`4`) |
| `/teach` | Quiz & Teach Me | Compact Step Bar → Mode Toggle + Difficulty/Timer Bar → Quiz Questions (`8`) & Result Gauge (`4`) **OR** Split Teach Input (`6`) + Feedback (`6`) |
| `/weakness` | Weakness Detector | Compact Step Bar → 3 Summary Cards (`Strong`/`Medium`/`Weak`) → Filter Bar → 2-Col Topic Cards → Quiz History |
| `/study-plan` | Personal Study Plan | Compact Step Bar → Pace Config (`8`) & Completion Ring (`4`) → Actionable Daily Revision Task Stack |
| `/chat` | AI Study Chatbot | Header → Left Document Context & Starter Questions (`4`) + Right Fixed-Height Scrollable Chat Thread (`8`) |

---

## 5. Accessibility

| Requirement | Implementation Standard |
| --- | --- |
| **Color Contrast (WCAG 2.1 AA)** | Body text uses `#f1f5f9` / `#cbd5e1` on `#040711`–`#0a0d1d` backgrounds (contrast > `11:1`). Muted text stops at `#94a3b8` (`~7:1` on `#040711`). Gradient primary buttons pair `#ffffff` text against `#6366f1`/`#8b5cf6` (`≥4.5:1`). |
| **Non-Color Indicators** | Mastery levels and quiz outcomes never rely on color alone: `StatusBadge` combines dot + text label (`Strong`, `Medium`, `Weak`, `Sample`), MCQ results pair green/rose tint with `CheckCircle2` / `XCircle` icons and letter prefixes (`A`–`D`). |
| **Keyboard Navigation** | All interactive actions use native `<button>`, `<a href>` (`next/link`), `<select>`, `<input>`, or `<details>` elements. Hidden file inputs (`type="file"`) are explicitly triggered via focusable `"Choose File"` buttons (`fileInputRef.current?.click()`). Knowledge Map nodes render as clickable `<g role="button" tabIndex={0}>` or keyboard-focusable controls alongside inspector jump buttons. |
| **Focus Indicators** | Text fields and selects highlight with `focus:border-indigo-400`; all buttons must retain visible `focus-visible` outlines (never strip focus outlines without an explicit high-contrast replacement ring). |
| **Screen Reader & ARIA Notes** | Icon-only buttons (`ZoomIn`, `ZoomOut`, `Reset`, mobile menu toggle, `Remove` file button) require explicit `aria-label`. Validation failures use `role="alert"`. Config notices use `role="status"`. Upload source switchers implement `role="tablist"` + `role="tab"` + `aria-selected`. |

---

## 6. Content Guidelines

### Voice & Writing Principles
- **Audience-First Simplicity**: Write like a helpful, encouraging study partner. Avoid jargon when explaining UI controls (`"Explain in Your Own Words"` rather than `"Feynman Self-Assessment Rubric"`).
- **Action-Oriented Labels**: Use crisp `Verb + Object` CTAs (`"Choose File"`, `"Generate AI Notes"`, `"Submit Quiz & Analyze Results"`, `"Analyze with Gemini AI"`).
- **Zero Fabrication & Demo Transparency**: Prefix unauthenticated/untested datasets with `"Sample"` or `"Demo"`; display `"—"` or `"Take a quiz to..."` rather than inventing student scores.

### Error Microcopy Standards
| Error Scenario | Copy Template |
| --- | --- |
| **Unsupported File Format** | `Unsupported file type for "<filename>". Please upload a PDF (.pdf), Word (.docx), or PowerPoint (.pptx) file.` |
| **File Too Large (> 25 MB)** | `"<filename>" exceeds the 25 MB extraction limit. Please choose a smaller document.` |
| **Empty / Scanned PDF (No Selectable Text)** | Clear non-technical explanation stating that the uploaded PDF contains no extractable text or appears to be scanned images, and that OCR is not currently supported. |
| **Missing Gemini API Key** | `Gemini API Key Missing: Add GEMINI_API_KEY=your_key to .env.local on the server and restart to enable live AI generation.` |
| **Short Explanation (`Teach Me`)** | Keep `"Analyze with Gemini AI"` disabled until ≥ 15 characters; show word count pill (`N words`) dynamically. |
| **Unsupported Chat Question** | Instruct the assistant to state clearly when the uploaded pages do not cover the topic instead of guessing, and display `"Note: Not fully covered in the uploaded document."` badge. |

### Empty State Guidelines
Every page must provide a clear next action instead of a blank container:
- **Dashboard (no uploaded material)**: Prompt to `"Upload First Document"` linking to `/upload`.
- **Notes / Knowledge Map / Quiz / Weakness / Study Plan (before user upload/quiz)**: Render `DemoNotice` explaining how to personalize with user data while still allowing exploration of labeled Sample data.
- **AI Study Chat (no document loaded)**: Full centered empty card with `Upload Study Material →` CTA (`/upload`); with an active document but no messages, display 3 clickable `"Quick Starter Questions"` to eliminate blank-page friction.

---

## 7. Open Questions

1. **Multi-Device Sync & Persistence**: Session state (documents, generated AI outputs, quiz attempts, study plan progress) currently persists in browser `localStorage`. Should future iterations add user authentication and database storage (e.g., PostgreSQL / Firebase) for cross-device study continuity?
2. **Scanned PDF / Image OCR Support**: Scanned PDFs currently surface a transparent `"OCR not supported"` error without fake fallback text. Should a future release integrate Gemini multimodal document input or server-side OCR for handwritten/scanned lecture notes?
3. **Full Keyboard Graph Traversal in Knowledge Map**: Inspector connections already support button-based jumping between linked concepts; do we want directional arrow-key traversal directly inside the SVG canvas?
4. **Export Formats Beyond Markdown**: Smart Notes currently support clipboard copy and `.md` download. Should Print-to-PDF or Anki flashcard `.csv` export be added next?
5. **High-Contrast / Light Mode**: The design system is locked to dark navy obsidian (`#040711`) with WCAG AA text contrast (`≥7:1` body). Should an optional student daylight/print theme be supported later?
