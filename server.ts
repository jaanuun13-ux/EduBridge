import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import {
  appendUserActivity,
  clearUserActivities,
  getUserActivities,
  getUserById,
  loginStudent,
  registerStudent,
  updateUserPreferredLanguage,
  verifySessionToken,
} from './server/auth.ts';
import {
  askDocumentQuestion,
  explainInLanguage,
  formatGeminiError,
  generateQuiz,
  runStudyChat,
  simplifyConcept,
  solveAnyProblem,
} from './server/gemini.ts';
import { extractPdfFromBuffer } from './server/pdf.ts';
import type {
  ChatTurn,
  ExtractedPdfPage,
  LearningActivity,
  LearningLevel,
  ProblemSubject,
  QuizCount,
  SupportedLanguage,
} from './src/types/edu.ts';

const PORT = Number(process.env.PORT || 3000);
const VALID_LANGUAGES = new Set<SupportedLanguage>(['English', 'Telugu', 'Hindi']);
const VALID_LEVELS = new Set<LearningLevel>(['Beginner', 'Intermediate', 'Advanced']);
const VALID_QUIZ_COUNTS = new Set<QuizCount>([5, 10, 15]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfName = file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdfMime || isPdfName) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Only PDF (.pdf) documents are supported.'));
    }
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'EduBridge AI' });
  });

  // Helper to extract bearer token user ID
  function getAuthenticatedUserId(req: express.Request): string | null {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    return verifySessionToken(token);
  }

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    try {
      const {
        fullName,
        email,
        password,
        confirmPassword,
        gradeLevel = 'High School',
        preferredLanguage = 'English',
        schoolOrCommunity,
        learningGoal,
      } = req.body as {
        fullName?: string;
        email?: string;
        password?: string;
        confirmPassword?: string;
        gradeLevel?: string;
        preferredLanguage?: SupportedLanguage;
        schoolOrCommunity?: string;
        learningGoal?: string;
      };

      if (!fullName || fullName.trim().length < 2) {
        res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }
      if (confirmPassword !== undefined && password !== confirmPassword) {
        res.status(400).json({ error: 'Passwords do not match. Please re-enter them.' });
        return;
      }

      const selectedLang: SupportedLanguage = VALID_LANGUAGES.has(preferredLanguage)
        ? preferredLanguage
        : 'English';

      const session = registerStudent({
        fullName,
        email,
        password,
        gradeLevel: typeof gradeLevel === 'string' && gradeLevel.trim() ? gradeLevel.trim() : 'High School',
        preferredLanguage: selectedLang,
        schoolOrCommunity,
        learningGoal,
      });

      res.status(201).json(session);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to register account.';
      res.status(400).json({ error: msg });
    }
  });

  // Auth: Sign In
  app.post('/api/auth/login', (req, res) => {
    try {
      const { email, password, remember = true } = req.body as {
        email?: string;
        password?: string;
        remember?: boolean;
      };

      if (!email || !email.trim()) {
        res.status(400).json({ error: 'Please enter your email address.' });
        return;
      }
      if (!password) {
        res.status(400).json({ error: 'Please enter your password.' });
        return;
      }

      const session = loginStudent({ email, password, remember });
      res.json(session);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign in failed.';
      res.status(401).json({ error: msg });
    }
  });

  // Auth: Current Session Profile
  app.get('/api/auth/me', (req, res) => {
    const uid = getAuthenticatedUserId(req);
    if (!uid) {
      res.status(401).json({ error: 'Session expired or not signed in.' });
      return;
    }
    const user = getUserById(uid);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user });
  });

  // Auth: Update Preferred Language
  app.patch('/api/auth/language', (req, res) => {
    const uid = getAuthenticatedUserId(req);
    if (!uid) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const { preferredLanguage } = req.body as { preferredLanguage?: SupportedLanguage };
    if (!preferredLanguage || !VALID_LANGUAGES.has(preferredLanguage)) {
      res.status(400).json({ error: 'Invalid language selection.' });
      return;
    }
    const user = updateUserPreferredLanguage(uid, preferredLanguage);
    res.json({ user });
  });

  // Auth: Logout
  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // Analytics & Learning Activities
  app.get('/api/activities', (req, res) => {
    const uid = getAuthenticatedUserId(req);
    if (!uid) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({ activities: getUserActivities(uid) });
  });

  app.post('/api/activities', (req, res) => {
    const uid = getAuthenticatedUserId(req);
    if (!uid) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const entry = req.body as Omit<LearningActivity, 'id' | 'timestamp'>;
    if (!entry || !entry.module || !entry.title) {
      res.status(400).json({ error: 'Invalid activity entry.' });
      return;
    }
    const activities = appendUserActivity(uid, entry);
    res.json({ activities });
  });

  app.delete('/api/activities', (req, res) => {
    const uid = getAuthenticatedUserId(req);
    if (!uid) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const activities = clearUserActivities(uid);
    res.json({ activities });
  });

  // Module 2: AI Study Assistant
  app.post('/api/study-assistant', async (req, res) => {
    try {
      const { messages, language = 'English', gradeLevel = 'High School' } = req.body as {
        messages?: ChatTurn[];
        language?: SupportedLanguage;
        gradeLevel?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Please enter a question to ask the Study Assistant.' });
        return;
      }

      const cleanedMessages = messages
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'model') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
        )
        .map((m) => ({ role: m.role, text: m.text.trim() }));

      if (cleanedMessages.length === 0 || cleanedMessages[cleanedMessages.length - 1].role !== 'user') {
        res.status(400).json({ error: 'Please enter a valid academic question.' });
        return;
      }

      const selectedLang: SupportedLanguage = VALID_LANGUAGES.has(language) ? language : 'English';
      const result = await runStudyChat({
        messages: cleanedMessages,
        language: selectedLang,
        gradeLevel: typeof gradeLevel === 'string' && gradeLevel.trim() ? gradeLevel.trim() : 'High School',
      });

      res.json({ reply: result.reply, sources: result.sources });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Module 3a: PDF Text Extraction (strictly in-memory, never stored on disk)
  app.post('/api/documents/extract', (req, res) => {
    upload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({
            error: 'File is too large. Please upload a PDF smaller than 10 MB.',
          });
          return;
        }
        res.status(400).json({ error: uploadErr.message || 'File upload failed.' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'Please choose a PDF file to upload.' });
        return;
      }

      try {
        const extracted = await extractPdfFromBuffer(req.file.buffer, req.file.originalname);
        res.json(extracted);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to extract text from the uploaded PDF.';
        res.status(400).json({ error: message });
      }
    });
  });

  // Module 3b: Ask Question About Uploaded Document
  app.post('/api/documents/ask', async (req, res) => {
    try {
      const {
        fileName,
        pages,
        question,
        history = [],
        language = 'English',
      } = req.body as {
        fileName?: string;
        pages?: ExtractedPdfPage[];
        question?: string;
        history?: ChatTurn[];
        language?: SupportedLanguage;
      };

      if (!fileName || !Array.isArray(pages) || pages.length === 0) {
        res.status(400).json({
          error: 'No document content found. Please upload a PDF document first.',
        });
        return;
      }

      if (!question || typeof question !== 'string' || question.trim().length === 0) {
        res.status(400).json({ error: 'Please enter a question about your uploaded document.' });
        return;
      }

      const selectedLang: SupportedLanguage = VALID_LANGUAGES.has(language) ? language : 'English';
      const result = await askDocumentQuestion({
        fileName,
        pages,
        question: question.trim(),
        history: Array.isArray(history) ? history : [],
        language: selectedLang,
      });

      res.json(result);
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Module 4: Concept Simplifier
  app.post('/api/simplify', async (req, res) => {
    try {
      const { topic, level = 'Beginner', language = 'English' } = req.body as {
        topic?: string;
        level?: LearningLevel;
        language?: SupportedLanguage;
      };

      if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
        res.status(400).json({ error: 'Please enter an academic topic to simplify.' });
        return;
      }

      const selectedLevel: LearningLevel = VALID_LEVELS.has(level) ? level : 'Beginner';
      const selectedLang: SupportedLanguage = VALID_LANGUAGES.has(language) ? language : 'English';

      const result = await simplifyConcept({
        topic: topic.trim(),
        level: selectedLevel,
        language: selectedLang,
      });

      res.json(result);
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Module 5: AI Quiz Generator
  app.post('/api/quiz/generate', async (req, res) => {
    try {
      const {
        topic,
        count = 5,
        difficulty = 'Mixed',
        language = 'English',
      } = req.body as {
        topic?: string;
        count?: QuizCount;
        difficulty?: string;
        language?: SupportedLanguage;
      };

      if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
        res.status(400).json({ error: 'Please enter a subject or topic for the quiz.' });
        return;
      }

      const numericCount = Number(count) as QuizCount;
      const selectedCount: QuizCount = VALID_QUIZ_COUNTS.has(numericCount) ? numericCount : 5;
      const selectedLang: SupportedLanguage = VALID_LANGUAGES.has(language) ? language : 'English';

      const quiz = await generateQuiz({
        topic: topic.trim(),
        count: selectedCount,
        difficulty: typeof difficulty === 'string' && difficulty.trim() ? difficulty.trim() : 'Mixed',
        language: selectedLang,
      });

      res.json(quiz);
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Module 6: Multilingual Learning Support
  app.post('/api/language-support', async (req, res) => {
    try {
      const { concept, targetLanguage = 'Telugu', subjectArea = '' } = req.body as {
        concept?: string;
        targetLanguage?: SupportedLanguage;
        subjectArea?: string;
      };

      if (!concept || typeof concept !== 'string' || concept.trim().length === 0) {
        res.status(400).json({ error: 'Please enter an academic concept to translate and explain.' });
        return;
      }

      const selectedLang: SupportedLanguage = VALID_LANGUAGES.has(targetLanguage)
        ? targetLanguage
        : 'Telugu';

      const result = await explainInLanguage({
        concept: concept.trim(),
        targetLanguage: selectedLang,
        subjectArea: typeof subjectArea === 'string' ? subjectArea.trim() : '',
      });

      res.json(result);
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Module 7: Universal Problem Solver (Maths, Science, Logic, Any Subject)
  app.post('/api/problem-solver', async (req, res) => {
    try {
      const {
        problem,
        subject = 'Auto-Detect',
        language = 'English',
      } = req.body as {
        problem?: string;
        subject?: ProblemSubject;
        language?: SupportedLanguage;
      };

      if (!problem || typeof problem !== 'string' || problem.trim().length === 0) {
        res.status(400).json({ error: 'Please enter a problem or question to solve.' });
        return;
      }

      const selectedLang: SupportedLanguage = VALID_LANGUAGES.has(language) ? language : 'English';
      const validSubjects = new Set<ProblemSubject>([
        'Auto-Detect',
        'Mathematics',
        'Physics',
        'Chemistry',
        'Computer Science & Logic',
        'Economics & Finance',
        'General Reasoning',
      ]);
      const selectedSubject: ProblemSubject = validSubjects.has(subject) ? subject : 'Auto-Detect';

      const result = await solveAnyProblem({
        problem: problem.trim(),
        subject: selectedSubject,
        language: selectedLang,
      });

      res.json(result);
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const useViteDev =
    process.env.USE_VITE_DEV === 'true' ||
    (process.env.NODE_ENV !== 'production' && !fs.existsSync(distIndex));

  if (useViteDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(distIndex);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduBridge AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EduBridge AI server:', err);
  process.exit(1);
});
