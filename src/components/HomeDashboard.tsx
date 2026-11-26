import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Clock,
  FileText,
  Languages,
  MessageSquare,
  Mic,
  Trash2,
} from 'lucide-react';
import type {
  LearningActivity,
  NavSectionId,
  SupportedLanguage,
  UserProfile,
} from '../types/edu.ts';
import { formatRelativeTime } from '../utils/activity.ts';
import { EduBridgeLogo } from './Navbar.tsx';

interface HomeDashboardProps {
  user: UserProfile;
  onNavigate: (section: NavSectionId) => void;
  activities: LearningActivity[];
  onClearActivities: () => void;
  preferredLanguage: SupportedLanguage;
  onChangePreferredLanguage: (lang: SupportedLanguage) => void;
}

const FEATURE_CARDS: Array<{
  id: Exclude<NavSectionId, 'home' | 'about'>;
  title: string;
  kicker: string;
  description: string;
  actionLabel: string;
  icon: typeof MessageSquare;
  iconBoxClass: string;
  linkClass: string;
}> = [
  {
    id: 'study-assistant',
    title: 'AI Study Assistant',
    kicker: 'Interactive Tutoring · Voice Input',
    description:
      'Ask academic questions by typing or speaking hands-free to receive step-by-step explanations and relatable examples.',
    actionLabel: 'Open Study Assistant',
    icon: MessageSquare,
    iconBoxClass: 'bg-blue-50 text-blue-700 border-blue-200',
    linkClass: 'text-blue-700 hover:text-blue-800',
  },
  {
    id: 'problem-solver',
    title: 'Problem Solver',
    kicker: 'Maths & Any Subject · Why Reasoning',
    description:
      'Solve maths, physics, chemistry, finance, or logic problems step by step with clean equations and why every step works.',
    actionLabel: 'Open Problem Solver',
    icon: Calculator,
    iconBoxClass: 'bg-teal-50 text-teal-700 border-teal-200',
    linkClass: 'text-teal-700 hover:text-teal-800',
  },
  {
    id: 'document-assistant',
    title: 'Smart Document Assistant',
    kicker: 'PDF Study Companion',
    description:
      'Upload textbook chapters or lecture notes as PDFs, extract text by page, and ask questions with accurate page references.',
    actionLabel: 'Upload a PDF',
    icon: FileText,
    iconBoxClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    linkClass: 'text-emerald-700 hover:text-emerald-800',
  },
  {
    id: 'concept-simplifier',
    title: 'Concept Simplifier',
    kicker: 'Level Adaptive · Voice Input',
    description:
      'Break down complex topics at Beginner, Intermediate, or Advanced depth in English, Telugu, or Hindi with FAQs.',
    actionLabel: 'Simplify a Concept',
    icon: BookOpen,
    iconBoxClass: 'bg-violet-50 text-violet-700 border-violet-200',
    linkClass: 'text-violet-700 hover:text-violet-800',
  },
  {
    id: 'quiz-generator',
    title: 'AI Quiz Generator',
    kicker: 'Self-Paced Practice',
    description:
      'Generate 5, 10, or 15 unique multiple-choice questions on any topic with automated scoring and detailed feedback.',
    actionLabel: 'Start a Quiz',
    icon: ClipboardCheck,
    iconBoxClass: 'bg-amber-50 text-amber-700 border-amber-200',
    linkClass: 'text-amber-700 hover:text-amber-800',
  },
  {
    id: 'language-support',
    title: 'Multilingual Learning Support',
    kicker: 'English · Telugu · Hindi',
    description:
      'Translate and understand academic concepts in your native language while preserving exact technical terminology.',
    actionLabel: 'Explore Languages',
    icon: Languages,
    iconBoxClass: 'bg-rose-50 text-rose-700 border-rose-200',
    linkClass: 'text-rose-700 hover:text-rose-800',
  },
  {
    id: 'analytics',
    title: 'Learning Analytics',
    kicker: 'Progress & Quiz Mastery',
    description:
      'Inspect your module usage chart, average quiz scores, and multilingual study breakdown in one clear dashboard.',
    actionLabel: 'View Analytics',
    icon: BarChart3,
    iconBoxClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    linkClass: 'text-cyan-700 hover:text-cyan-800',
  },
];

const MODULE_LABELS: Record<Exclude<NavSectionId, 'home' | 'analytics' | 'about'>, string> = {
  'study-assistant': 'Study Assistant',
  'problem-solver': 'Problem Solver',
  'document-assistant': 'Document Assistant',
  'concept-simplifier': 'Concept Simplifier',
  'quiz-generator': 'Quiz Generator',
  'language-support': 'Language Support',
};

export function HomeDashboard({
  user,
  onNavigate,
  activities,
  onClearActivities,
  preferredLanguage,
  onChangePreferredLanguage,
}: HomeDashboardProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="space-y-8">
      {/* Personalized Colorful Dashboard Hero */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 bg-gradient-to-br from-white via-blue-50/35 to-violet-50/35">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <EduBridgeLogo />
                <div className="text-xs font-medium text-slate-600 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-blue-700">Student Dashboard</span>
                  <span aria-hidden="true">·</span>
                  <span>{user.gradeLevel}</span>
                  {user.schoolOrCommunity && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-xs">{user.schoolOrCommunity}</span>
                    </>
                  )}
                </div>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Welcome back, {user.fullName}
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                {user.learningGoal
                  ? `Goal: ${user.learningGoal}. `
                  : ''}
                Ask questions hands-free with Voice Input, upload study PDFs for page-cited
                answers, simplify concepts, or track your progress in Analytics.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold text-slate-700">
                  Preferred study language:
                </span>
                <div
                  role="group"
                  aria-label="Preferred study language"
                  className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
                >
                  {(['English', 'Telugu', 'Hindi'] as SupportedLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onChangePreferredLanguage(lang)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        preferredLanguage === lang
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('study-assistant')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-700 to-indigo-700 text-white text-sm font-semibold rounded-lg hover:from-blue-800 hover:to-indigo-800 transition-all whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span>Ask Study Assistant</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('problem-solver')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-800 border border-teal-300 text-sm font-semibold rounded-lg hover:bg-teal-50/70 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Calculator className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <span>Problem Solver</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <BarChart3 className="w-4 h-4 text-cyan-700" aria-hidden="true" />
                  <span>View Analytics</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_edubridge_learning_1795278941760.jpg"
                alt="Diverse students collaborating at a sunlit wooden library desk with textbooks and a laptop"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[240px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-blue-50">
                <BookOpen className="w-10 h-10 text-blue-700 mb-3" aria-hidden="true" />
                <p className="font-display font-semibold text-slate-900">
                  Inclusive AI Study Workspace
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Colorful Learning Feature Cards */}
      <section aria-labelledby="tools-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="tools-heading"
              className="font-display text-xl font-bold text-slate-900 tracking-tight"
            >
              Learning Tools &amp; Analytics
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Jump directly into any tool below or review your study metrics.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-slate-500">{card.kicker}</span>
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${card.iconBoxClass}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{card.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{card.description}</p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate(card.id)}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${card.linkClass}`}
                  >
                    <span>{card.actionLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Recent Learning Activities + Inclusive Education Support */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-labelledby="recent-heading"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <h2 id="recent-heading" className="font-display text-lg font-bold text-slate-900">
                Recent Learning Activities
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Full analytics
              </button>
              {activities.length > 0 && (
                <button
                  type="button"
                  onClick={onClearActivities}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {activities.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-800">No learning sessions recorded yet</p>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Your questions, uploaded PDFs, simplified concepts, and quiz scores will appear here
                and update your Analytics automatically.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activities.slice(0, 6).map((item) => (
                <li key={item.id} className="py-3 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.module)}
                    className="w-full text-left flex items-start justify-between gap-4 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                        {item.title}
                      </p>
                      <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                        <span>{MODULE_LABELS[item.module]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.language}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-xs">{item.detail}</span>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0 mt-0.5">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="inclusive-heading"
          className="lg:col-span-5 bg-gradient-to-br from-indigo-950 via-blue-900 to-slate-900 text-white rounded-xl p-6 space-y-4"
        >
          <h2 id="inclusive-heading" className="font-display text-lg font-bold">
            Accessibility &amp; Inclusive Features
          </h2>
          <ul className="space-y-3 text-sm text-slate-200">
            <li className="pb-3 border-b border-white/10">
              <strong className="font-semibold text-white block">
                Hands-Free Voice Input
              </strong>
              <span>
                Dictate questions in Study Assistant and Concept Simplifier using the Web Speech API
                for effortless, accessible input.
              </span>
            </li>
            <li className="pb-3 border-b border-white/10">
              <strong className="font-semibold text-white block">
                Mother-Tongue Bridges
              </strong>
              <span>
                Switch seamlessly between English, Telugu, and Hindi while keeping scientific terms
                accurate.
              </span>
            </li>
            <li>
              <strong className="font-semibold text-white block">
                Read Aloud &amp; Large Text
              </strong>
              <span>
                Listen to any AI explanation aloud and enlarge reading text across the whole app.
              </span>
            </li>
          </ul>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              <span>Read about SDG 4 &amp; SDG 10 Impact</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
