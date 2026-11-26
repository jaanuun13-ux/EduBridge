import type {
  AuthSessionResponse,
  ChatTurn,
  DocumentAnswerResponse,
  ExtractedDocument,
  ExtractedPdfPage,
  GeneratedQuiz,
  GroundingSource,
  LanguageSupportResult,
  LearningActivity,
  LearningLevel,
  ProblemSolutionResult,
  ProblemSubject,
  QuizCount,
  SimplifiedConceptResult,
  SupportedLanguage,
  UserProfile,
} from '../types/edu.ts';

const TOKEN_STORAGE_KEY = 'edubridge_auth_token_v1';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs = 60000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('The AI request took too long to respond. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function handleJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

function authHeaders(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Auth Endpoints
export async function registerUser(params: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  gradeLevel: string;
  preferredLanguage: SupportedLanguage;
  schoolOrCommunity?: string;
  learningGoal?: string;
}): Promise<AuthSessionResponse> {
  const res = await fetchWithTimeout('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<AuthSessionResponse>(res);
}

export async function loginUser(params: {
  email: string;
  password: string;
  remember?: boolean;
}): Promise<AuthSessionResponse> {
  const res = await fetchWithTimeout('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<AuthSessionResponse>(res);
}

export async function fetchCurrentUser(): Promise<{ user: UserProfile }> {
  const res = await fetchWithTimeout('/api/auth/me', {
    headers: { ...authHeaders() },
  });
  return handleJsonResponse<{ user: UserProfile }>(res);
}

export async function updateUserLanguage(
  preferredLanguage: SupportedLanguage
): Promise<{ user: UserProfile }> {
  const res = await fetchWithTimeout('/api/auth/language', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ preferredLanguage }),
  });
  return handleJsonResponse<{ user: UserProfile }>(res);
}

export async function logoutUser(): Promise<void> {
  await fetchWithTimeout('/api/auth/logout', {
    method: 'POST',
    headers: { ...authHeaders() },
  }).catch(() => {});
  setStoredToken(null);
}

// Analytics / Activities Endpoints
export async function fetchUserActivities(): Promise<{ activities: LearningActivity[] }> {
  const res = await fetchWithTimeout('/api/activities', {
    headers: { ...authHeaders() },
  });
  return handleJsonResponse<{ activities: LearningActivity[] }>(res);
}

export async function recordUserActivity(
  entry: Omit<LearningActivity, 'id' | 'timestamp'>
): Promise<{ activities: LearningActivity[] }> {
  const res = await fetchWithTimeout('/api/activities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(entry),
  });
  return handleJsonResponse<{ activities: LearningActivity[] }>(res);
}

export async function deleteUserActivities(): Promise<{ activities: LearningActivity[] }> {
  const res = await fetchWithTimeout('/api/activities', {
    method: 'DELETE',
    headers: { ...authHeaders() },
  });
  return handleJsonResponse<{ activities: LearningActivity[] }>(res);
}

// AI Learning Endpoints
export async function sendStudyChat(params: {
  messages: ChatTurn[];
  language: SupportedLanguage;
  gradeLevel: string;
}): Promise<{ reply: string; sources?: GroundingSource[] }> {
  const res = await fetchWithTimeout('/api/study-assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<{ reply: string; sources?: GroundingSource[] }>(res);
}

export async function extractPdfDocument(file: File): Promise<ExtractedDocument> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetchWithTimeout('/api/documents/extract', {
    method: 'POST',
    body: formData,
  });
  return handleJsonResponse<ExtractedDocument>(res);
}

export async function askUploadedDocument(params: {
  fileName: string;
  pages: ExtractedPdfPage[];
  question: string;
  history: ChatTurn[];
  language: SupportedLanguage;
}): Promise<DocumentAnswerResponse> {
  const res = await fetchWithTimeout('/api/documents/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<DocumentAnswerResponse>(res);
}

export async function requestConceptSimplification(params: {
  topic: string;
  level: LearningLevel;
  language: SupportedLanguage;
}): Promise<SimplifiedConceptResult> {
  const res = await fetchWithTimeout('/api/simplify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<SimplifiedConceptResult>(res);
}

export async function requestGeneratedQuiz(params: {
  topic: string;
  count: QuizCount;
  difficulty: string;
  language: SupportedLanguage;
}): Promise<GeneratedQuiz> {
  const res = await fetchWithTimeout('/api/quiz/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<GeneratedQuiz>(res);
}

export async function requestLanguageExplanation(params: {
  concept: string;
  targetLanguage: SupportedLanguage;
  subjectArea?: string;
}): Promise<LanguageSupportResult> {
  const res = await fetchWithTimeout('/api/language-support', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<LanguageSupportResult>(res);
}

export async function requestProblemSolution(params: {
  problem: string;
  subject: ProblemSubject;
  language: SupportedLanguage;
}): Promise<ProblemSolutionResult> {
  const res = await fetchWithTimeout('/api/problem-solver', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJsonResponse<ProblemSolutionResult>(res);
}
