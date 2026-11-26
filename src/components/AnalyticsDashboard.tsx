import { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  Languages,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import type { LearningActivity, NavSectionId, SupportedLanguage, UserProfile } from '../types/edu.ts';
import { formatRelativeTime } from '../utils/activity.ts';

interface AnalyticsDashboardProps {
  user: UserProfile;
  activities: LearningActivity[];
  onClearActivities: () => void;
  onNavigate: (section: NavSectionId) => void;
}

type FilterTab = 'all' | LearningActivity['module'];

const MODULE_META: Record<
  LearningActivity['module'],
  { label: string; colorBar: string; colorText: string; colorBg: string }
> = {
  'study-assistant': {
    label: 'Study Assistant',
    colorBar: 'bg-blue-600',
    colorText: 'text-blue-700',
    colorBg: 'bg-blue-50',
  },
  'problem-solver': {
    label: 'Problem Solver',
    colorBar: 'bg-teal-600',
    colorText: 'text-teal-700',
    colorBg: 'bg-teal-50',
  },
  'document-assistant': {
    label: 'Document Assistant',
    colorBar: 'bg-emerald-600',
    colorText: 'text-emerald-700',
    colorBg: 'bg-emerald-50',
  },
  'concept-simplifier': {
    label: 'Concept Simplifier',
    colorBar: 'bg-violet-600',
    colorText: 'text-violet-700',
    colorBg: 'bg-violet-50',
  },
  'quiz-generator': {
    label: 'Quiz Generator',
    colorBar: 'bg-amber-500',
    colorText: 'text-amber-700',
    colorBg: 'bg-amber-50',
  },
  'language-support': {
    label: 'Language Support',
    colorBar: 'bg-rose-600',
    colorText: 'text-rose-700',
    colorBg: 'bg-rose-50',
  },
};

export function AnalyticsDashboard({
  user,
  activities,
  onClearActivities,
  onNavigate,
}: AnalyticsDashboardProps) {
  const [filter, setFilter] = useState<FilterTab>('all');

  const totalSessions = activities.length;
  const quizActivities = activities.filter(
    (a) => a.module === 'quiz-generator' && typeof a.score === 'number' && typeof a.totalQuestions === 'number' && a.totalQuestions > 0
  );

  const avgQuizPct =
    quizActivities.length > 0
      ? Math.round(
          quizActivities.reduce(
            (sum, q) => sum + ((q.score ?? 0) / (q.totalQuestions ?? 1)) * 100,
            0
          ) / quizActivities.length
        )
      : 0;

  const docCount = activities.filter((a) => a.module === 'document-assistant').length;
  const languagesUsed = Array.from(new Set(activities.map((a) => a.language)));

  const moduleCounts = (Object.keys(MODULE_META) as Array<LearningActivity['module']>).map(
    (mod) => ({
      module: mod,
      count: activities.filter((a) => a.module === mod).length,
      ...MODULE_META[mod],
    })
  );
  const maxModuleCount = Math.max(1, ...moduleCounts.map((m) => m.count));

  const languageCounts: Array<{ language: SupportedLanguage; count: number; barColor: string }> = [
    {
      language: 'English',
      count: activities.filter((a) => a.language === 'English').length,
      barColor: '#2563EB',
    },
    {
      language: 'Telugu',
      count: activities.filter((a) => a.language === 'Telugu').length,
      barColor: '#7C3AED',
    },
    {
      language: 'Hindi',
      count: activities.filter((a) => a.language === 'Hindi').length,
      barColor: '#E11D48',
    },
  ];

  const filteredActivities =
    filter === 'all' ? activities : activities.filter((a) => a.module === filter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-cyan-700 flex items-center gap-2">
            <span>Learning Analytics</span>
            <span aria-hidden="true">·</span>
            <span>{user.fullName}</span>
            <span aria-hidden="true">·</span>
            <span>{user.gradeLevel}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Your Study Progress &amp; Insights
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Live metrics from your Study Assistant chats, PDF analyses, simplified concepts, quiz
            scores, and multilingual practice.
          </p>
        </div>

        {activities.length > 0 && (
          <button
            type="button"
            onClick={onClearActivities}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset analytics</span>
          </button>
        )}
      </section>

      {/* 4 Colorful KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Study Actions</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 tabular-nums">
            {totalSessions}
          </div>
          <p className="text-xs text-slate-500">Across all 6 AI learning modules</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Average Quiz Score</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Award className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 tabular-nums">
            {quizActivities.length > 0 ? `${avgQuizPct}%` : '—'}
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {quizActivities.length} quiz{quizActivities.length === 1 ? '' : 'zes'} evaluated
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">PDF Document Sessions</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileText className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 tabular-nums">
            {docCount}
          </div>
          <p className="text-xs text-slate-500">Page-cited document lookups</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Languages Practiced</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
              <Languages className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 tabular-nums">
            {languagesUsed.length || 1}
          </div>
          <p className="text-xs text-slate-500 truncate">
            {languagesUsed.length > 0 ? languagesUsed.join(' · ') : user.preferredLanguage}
          </p>
        </div>
      </div>

      {/* Charts Row: Module Usage + Quiz History & Language Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Module Usage Distribution */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Module Engagement Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribution of your completed study sessions across tools
            </p>
          </div>

          <div className="space-y-4">
            {moduleCounts.map((item) => {
              const pct = Math.round((item.count / maxModuleCount) * 100);
              return (
                <div key={item.module} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{item.label}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {item.count} {item.count === 1 ? 'session' : 'sessions'}
                    </span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.colorBar}`}
                      style={{ width: `${item.count > 0 ? Math.max(8, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Language Distribution & Quiz Scores */}
        <div className="lg:col-span-6 space-y-6">
          {/* Language Breakdown */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Multilingual Study Share
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sessions completed in English, Telugu, and Hindi
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {languageCounts.map((lang) => {
                const share =
                  totalSessions > 0 ? Math.round((lang.count / totalSessions) * 100) : 0;
                return (
                  <div
                    key={lang.language}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                      <span>{lang.language}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: lang.barColor }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="font-display text-xl font-bold text-slate-900 tabular-nums">
                      {share}%
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {lang.count} {lang.count === 1 ? 'entry' : 'entries'}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Quiz Performance History */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Quiz Performance History
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Recent evaluated practice quizzes
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('quiz-generator')}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Take a quiz
              </button>
            </div>

            {quizActivities.length === 0 ? (
              <div className="py-5 text-center text-sm text-slate-500">
                No completed quizzes yet. Generate and evaluate a quiz to track your mastery!
              </div>
            ) : (
              <ul className="space-y-3">
                {quizActivities.slice(0, 5).map((q) => {
                  const pct = Math.round(((q.score ?? 0) / (q.totalQuestions ?? 1)) * 100);
                  return (
                    <li
                      key={q.id}
                      className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-slate-900 truncate">{q.title}</span>
                        <span className="font-mono font-bold text-amber-700 tabular-nums whitespace-nowrap">
                          {q.score}/{q.totalQuestions} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Filterable Timeline */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Activity Timeline</h2>

          <div
            role="group"
            aria-label="Filter activities by module"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'study-assistant', label: 'Study Chat' },
                { id: 'problem-solver', label: 'Solver' },
                { id: 'document-assistant', label: 'Documents' },
                { id: 'concept-simplifier', label: 'Simplifier' },
                { id: 'quiz-generator', label: 'Quizzes' },
                { id: 'language-support', label: 'Languages' },
              ] as Array<{ id: FilterTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No activities recorded for this filter yet.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('study-assistant')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ask Study Assistant</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('concept-simplifier')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-violet-50 text-violet-700 rounded-lg hover:bg-violet-100"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simplify a Concept</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('quiz-generator')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100"
              >
                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Take a Quiz</span>
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredActivities.slice(0, 15).map((item) => {
              const meta = MODULE_META[item.module];
              return (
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
                        <span className={`font-semibold ${meta.colorText}`}>{meta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.language}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-sm">{item.detail}</span>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0 mt-0.5">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
