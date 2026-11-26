# EduBridge AI

**An Inclusive, Multilingual AI Learning Companion**  
*Category: AI for Social Good — Education, Accessibility, and Inclusive Learning*

---

## Problem Statement

Millions of students across rural communities and regional-language schools understand complex ideas naturally in their mother tongue, yet encounter textbooks, lecture handouts, and competitive exams written in dense academic English. Without affordable access to personalized tutors, learners struggle to bridge the language gap, unpack difficult concepts at their own pace, or verify their understanding through practice quizzes.

## Solution

**EduBridge AI** is a free, accessible, multilingual AI learning platform powered by Google Gemini. It gives every student an interactive study companion capable of:

1. Explaining academic concepts step by step with everyday analogies.
2. Extracting text from uploaded educational PDFs and answering questions strictly grounded in the document with exact page references.
3. Simplifying topics at **Beginner**, **Intermediate**, or **Advanced** depth in **English**, **Telugu**, or **Hindi**.
4. Generating custom 5-, 10-, or 15-question multiple-choice quizzes with automated grading and learning explanations for both correct and incorrect answers.
5. Providing a dedicated **Multilingual Learning Support** bridge with an academic terminology glossary so students learn regional explanations without losing English exam vocabulary.

---

## Key Features & Modules

1. **Home Dashboard**: Quick access to all AI learning tools, preferred study language selector, recent learning activity log (stored locally in the browser), and inclusive education overview.
2. **AI Study Assistant**: Multi-turn conversational tutor supporting follow-up questions, Markdown formatting, grade-level adaptation, multilingual output, and Read-Aloud speech synthesis.
3. **Smart Document Assistant**: Drag-and-drop PDF upload (`up to 10 MB`), in-memory page-by-page text extraction (`pdfjs-dist`), extracted text preview, strictly grounded Q&A with page citations, explicit notifications when answers are absent from the PDF, and instant Replace / Remove controls.
4. **Concept Simplifier**: Produces Simple Explanation, Detailed Explanation, Real-World Example, Key Points, Short Summary, and Interactive FAQs tailored to Beginner, Intermediate, or Advanced levels in English, Telugu, or Hindi.
5. **AI Quiz Generator**: Creates non-repetitive 5, 10, or 15 multiple-choice questions (4 options each), grades attempts automatically, displays final scores, and explains both why the right answer works and why other options are incorrect.
6. **Multilingual Learning Support**: Translates and explains academic concepts in Telugu, Hindi, or English alongside an English-to-target-language technical terminology table, everyday analogy, and study tip.
7. **Accessibility**: High-contrast light educational theme, keyboard-friendly navigation with skip links and visible focus rings, `Large Text` reading mode toggle, `prefers-reduced-motion` support, and browser Text-to-Speech (`Read Aloud`).
8. **About & Social Impact**: Explains intended beneficiaries and alignment with **UN SDG 4 (Quality Education)** and **SDG 10 (Reduced Inequalities)**.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React icons, React Markdown (`remark-gfm`)
- **Backend**: Node.js, Express, Multer (memory storage), `pdfjs-dist` (in-memory PDF page extraction)
- **AI Integration**: Official `@google/genai` TypeScript SDK (`gemini-4-hydrogen`) executed strictly server-side

---

## Project Structure

```text
├── server.ts                  # Express backend & Vite dev/static server
├── server/
│   ├── gemini.ts              # Server-side Google Gemini SDK integration & schemas
│   └── pdf.ts                 # In-memory page-by-page PDF text extractor
├── src/
│   ├── App.tsx                # Main shell, top header, accessibility controls
│   ├── index.css              # Tailwind v4 theme, typography, prose & a11y rules
│   ├── types/edu.ts           # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── activity.ts        # LocalStorage recent activity history
│   │   ├── api.ts             # Typed API client helpers
│   │   └── speech.ts          # Browser SpeechSynthesis read-aloud hook
│   └── components/
│       ├── AboutImpact.tsx
│       ├── ConceptSimplifier.tsx
│       ├── DocumentAssistant.tsx
│       ├── HomeDashboard.tsx
│       ├── LanguageSupport.tsx
│       ├── MarkdownRenderer.tsx
│       ├── QuizGenerator.tsx
│       ├── Sidebar.tsx
│       ├── SpeakButton.tsx
│       └── StudyAssistant.tsx
└── README.md
```

---

## Setup & Configuration

### Prerequisites
- Node.js `v20+` (tested on Node `v22`)
- A Google Gemini API key

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file (or configure Secrets in Google AI Studio) based on `.env.example`:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

> **Security Note:** `GEMINI_API_KEY` is read exclusively by the Express server (`server/gemini.ts`) and is never bundled or exposed in browser-side code.

### 3. Run in Development
```bash
npm run dev
```
The application runs on `http://localhost:3000`.

### 4. Type-Check & Build for Production
```bash
npm run lint
npm run build
npm run start
```

---

## Deployment

1. Build the production frontend bundle with `npm run build` (outputs to `dist/`).
2. Set `GEMINI_API_KEY` and `NODE_ENV=production` in your hosting platform environment (e.g., Google Cloud Run / AI Studio App Hosting).
3. Start the server using `npm run start` (`node server.ts`), which serves both the `/api/*` endpoints and the static `dist/` bundle on port `3000` (or `process.env.PORT`).

---

## Privacy & Responsible AI

- **Zero Persistent Document Storage**: Uploaded PDFs are handled via `multer.memoryStorage()` and discarded immediately after text extraction—no student files are written to disk or uploaded to repositories.
- **No Unnecessary Personal Data**: No login or personal profile collection is required to use any learning tool.
- **Grounded Document Q&A**: The Smart Document Assistant explicitly notifies students when a question cannot be answered from the uploaded PDF rather than inventing facts.

---

## Hackathon Demo Guide

1. **AI Study Assistant**: Click *Study Assistant* and ask *"Explain photosynthesis step by step with a kitchen analogy"*, then ask a follow-up question.
2. **PDF Document Q&A**: Open *Document Assistant*, upload any study PDF, preview the extracted pages, ask a question found in the text (note the page citation), and test an unrelated question to verify the *"Not found in uploaded document"* safeguard.
3. **Multilingual Concept Simplifier**: Open *Concept Simplifier*, enter *"Newton's Laws of Motion"*, choose **Beginner** and **Telugu** or **Hindi**, and click **Simplify Concept**.
4. **Interactive Quiz**: Open *Quiz Generator*, generate a **5-question** quiz, answer the questions, click **Evaluate Quiz**, and inspect the score and right/wrong explanations.
5. **Accessibility & Social Impact**: Toggle **Large Text** in the top bar, test **Read Aloud** on an explanation, and visit **About EduBridge AI** to review SDG 4 & SDG 10 alignment.
