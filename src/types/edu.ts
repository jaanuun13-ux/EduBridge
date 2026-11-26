export type SupportedLanguage = 'English' | 'Telugu' | 'Hindi';
export type LearningLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type QuizCount = 5 | 10 | 15;

export type NavSectionId =
  | 'home'
  | 'analytics'
  | 'study-assistant'
  | 'problem-solver'
  | 'document-assistant'
  | 'concept-simplifier'
  | 'quiz-generator'
  | 'language-support'
  | 'about';

export type AuthView = 'landing' | 'signin' | 'register';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  gradeLevel: string;
  preferredLanguage: SupportedLanguage;
  schoolOrCommunity?: string;
  learningGoal?: string;
  createdAt: string;
}

export interface AuthSessionResponse {
  user: UserProfile;
  token: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
  sources?: GroundingSource[];
}

export interface ExtractedPdfPage {
  pageNumber: number;
  text: string;
}

export interface ExtractedDocument {
  fileName: string;
  pageCount: number;
  totalCharacters: number;
  pages: ExtractedPdfPage[];
  extractedAt: string;
}

export interface DocumentAnswerResponse {
  answer: string;
  citedPages: number[];
  foundInDocument: boolean;
}

export interface SimplifiedConceptResult {
  topic: string;
  level: LearningLevel;
  language: SupportedLanguage;
  formulaUsed?: string;
  simpleExplanation: string;
  detailedExplanation: string;
  realWorldExample: string;
  explanationMethods: Array<{
    methodTitle: string;
    description: string;
  }>;
  keyPoints: string[];
  shortSummary: string;
  faqs: Array<{
    question: string;
    answer: string;
  }>;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  correctExplanation: string;
  wrongOptionNotes: string;
}

export interface GeneratedQuiz {
  quizTitle: string;
  topic: string;
  language: SupportedLanguage;
  difficulty: string;
  questions: QuizQuestion[];
}

export interface LanguageTermEntry {
  term: string;
  translatedTerm: string;
  meaning: string;
}

export interface LanguageSupportResult {
  concept: string;
  targetLanguage: SupportedLanguage;
  translatedTitle: string;
  explanation: string;
  keyTerminology: LanguageTermEntry[];
  analogy: string;
  studyTip: string;
}

export type ProblemSubject =
  | 'Auto-Detect'
  | 'Mathematics'
  | 'Physics'
  | 'Chemistry'
  | 'Computer Science & Logic'
  | 'Economics & Finance'
  | 'General Reasoning';

export interface ProblemSolutionStep {
  stepNumber: number;
  title: string;
  instruction: string;
  expression: string;
  whyExplanation: string;
}

export interface ProblemSolutionResult {
  problem: string;
  detectedSubject: string;
  language: SupportedLanguage;
  finalAnswerSummary: string;
  formulaOrPrinciple: string;
  steps: ProblemSolutionStep[];
  alternativeMethods: Array<{
    methodTitle: string;
    steps: string[];
  }>;
  commonMistakeToAvoid: string;
}

export interface LearningActivity {
  id: string;
  module: Exclude<NavSectionId, 'home' | 'analytics' | 'about'>;
  title: string;
  detail: string;
  language: SupportedLanguage;
  timestamp: string;
  score?: number;
  totalQuestions?: number;
}
