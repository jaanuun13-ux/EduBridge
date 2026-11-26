import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  HelpCircle,
  Layers,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type {
  LearningActivity,
  ProblemSolutionResult,
  ProblemSubject,
  SupportedLanguage,
} from '../types/edu.ts';
import { requestProblemSolution } from '../utils/api.ts';
import { useSpeechSynthesis } from '../utils/speech.ts';
import { useVoiceInput } from '../utils/voiceInput.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { SpeakButton } from './SpeakButton.tsx';
import { VoiceInputButton } from './VoiceInputButton.tsx';

interface ProblemSolverProps {
  preferredLanguage: SupportedLanguage;
  onLogActivity: (entry: Omit<LearningActivity, 'id' | 'timestamp'>) => void;
}

const SUBJECT_OPTIONS: ProblemSubject[] = [
  'Auto-Detect',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Computer Science & Logic',
  'Economics & Finance',
  'General Reasoning',
];

const LANGUAGES: SupportedLanguage[] = ['English', 'Telugu', 'Hindi'];

const SAMPLE_PROBLEMS: Array<{ label: string; subject: ProblemSubject; text: string }> = [
  {
    label: 'Marble Probability (No Replacement)',
    subject: 'Mathematics',
    text: 'A standard bag contains 4 red marbles, 5 blue marbles, and 3 green marbles. If you draw two marbles one after the other without putting the first one back, what is the probability that both marbles are blue?',
  },
  {
    label: 'Physics Kinematics',
    subject: 'Physics',
    text: 'A car starts from rest and accelerates uniformly at 4 m/s² for 5 seconds. What distance does it cover and what is its final velocity?',
  },
  {
    label: 'Chemistry Limiting Reagent',
    subject: 'Chemistry',
    text: 'How many moles of water (H2O) are produced when 4 moles of hydrogen gas (H2) react completely with 3 moles of oxygen gas (O2)?',
  },
  {
    label: 'Discount & Tax Calculation',
    subject: 'Economics & Finance',
    text: 'A jacket originally costs ₹2,400. A store offers a 25% discount and then adds 12% GST on the discounted price. What is the final price?',
  },
  {
    label: 'Binary Search Complexity',
    subject: 'Computer Science & Logic',
    text: 'What is the worst-case number of comparisons needed to run binary search on a sorted list of 1,024 numbers, and why?',
  },
];

export function ProblemSolver({ preferredLanguage, onLogActivity }: ProblemSolverProps) {
  const [problem, setProblem] = useState('');
  const [interimText, setInterimText] = useState('');
  const [subject, setSubject] = useState<ProblemSubject>('Auto-Detect');
  const [language, setLanguage] = useState<SupportedLanguage>(preferredLanguage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProblemSolutionResult | null>(null);

  const { isSupported: ttsSupported, speakingId, speak, stop } = useSpeechSynthesis();
  const {
    isSupported: voiceSupported,
    isListening,
    voiceError,
    clearVoiceError,
    toggleListening,
    stopListening,
  } = useVoiceInput({
    language,
    onFinalTranscript: (transcript) => {
      setProblem((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      setError(null);
    },
    onInterimTranscript: (interim) => {
      setInterimText(interim);
    },
  });

  useEffect(() => {
    setLanguage(preferredLanguage);
  }, [preferredLanguage]);

  const handleSolve = async (overrideText?: string, overrideSubject?: ProblemSubject) => {
    const raw = (overrideText ?? problem).trim();
    if (!raw) {
      setError('Please enter or speak a problem from maths, science, logic, or any subject.');
      return;
    }
    const chosenSubject = overrideSubject ?? subject;
    if (overrideText !== undefined) {
      setProblem(raw);
      setInterimText('');
    }
    if (overrideSubject !== undefined) {
      setSubject(overrideSubject);
    }

    setError(null);
    clearVoiceError();
    stopListening();
    stop();
    setLoading(true);

    try {
      const data = await requestProblemSolution({
        problem: raw,
        subject: chosenSubject,
        language,
      });
      setResult(data);
      onLogActivity({
        module: 'problem-solver',
        title: raw.length > 60 ? `${raw.slice(0, 57)}...` : raw,
        detail: data.detectedSubject || chosenSubject,
        language,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to solve this problem right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const buildSpeechText = (sol: ProblemSolutionResult) => {
    const clean = (s: string) => s.replace(/\$/g, '').replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2').replace(/\\times/g, 'times').replace(/\\div/g, 'divided by').replace(/\\text\{([^}]+)\}/g, '$1').replace(/\\%/g, ' percent');
    const stepText = sol.steps
      .map(
        (st) =>
          `Step ${st.stepNumber}: ${st.title}. ${st.instruction} ${clean(st.expression)}. Why: ${st.whyExplanation}`
      )
      .join('. ');
    return `${clean(sol.finalAnswerSummary)}. ${stepText}`;
  };

  const activeError = error || voiceError;
  const displayedProblem = interimText
    ? problem
      ? `${problem} ${interimText}`
      : interimText
    : problem;

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <div className="text-xs font-semibold text-teal-700 mb-1">
            Any Subject · Step-by-Step With “Why” Reasoning · Voice Enabled
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Problem Solver</h1>
          <p className="text-sm text-slate-600 mt-1">
            Paste or speak any problem from Mathematics, Physics, Chemistry, Computer Science,
            Finance, or Reasoning to get the exact answer, numbered step-by-step math equations, and
            a clear explanation of <strong>why</strong> every step gives that result.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSolve();
          }}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="problem-solver-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Enter your problem or question
            </label>
            <textarea
              id="problem-solver-input"
              rows={3}
              value={displayedProblem}
              onChange={(e) => {
                setProblem(e.target.value);
                setInterimText('');
                if (error) setError(null);
                if (voiceError) clearVoiceError();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleSolve();
                }
              }}
              placeholder="e.g., A standard bag contains 4 red marbles, 5 blue marbles, and 3 green marbles. If you draw two marbles one after the other without putting the first one back, what is the probability that both marbles are blue?"
              disabled={loading}
              className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none resize-y"
            />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label htmlFor="solver-subject" className="text-xs font-medium text-slate-600">
                  Subject
                </label>
                <select
                  id="solver-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as ProblemSubject)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 min-h-[40px]"
                >
                  {SUBJECT_OPTIONS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600">Language:</span>
                <div
                  role="group"
                  aria-label="Solution language"
                  className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
                >
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        language === lang
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <VoiceInputButton
                isSupported={voiceSupported}
                isListening={isListening}
                language={language}
                disabled={loading}
                onToggle={toggleListening}
              />

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-teal-700 to-emerald-700 text-white text-sm font-semibold rounded-lg hover:from-teal-800 hover:to-emerald-800 disabled:opacity-50 transition-all whitespace-nowrap shrink-0 min-h-[44px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Solving...</span>
                  </>
                ) : (
                  <>
                    <Calculator className="w-4 h-4" aria-hidden="true" />
                    <span>Solve Step by Step</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isListening && (
            <div
              aria-live="polite"
              className="px-3.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800"
            >
              Listening for problem dictation in {language} — speak clearly, then click Stop Voice
              or Solve Step by Step.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <span className="text-slate-500">Try a problem:</span>
            {SAMPLE_PROBLEMS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleSolve(sample.text, sample.subject)}
                disabled={loading}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50/70 transition-colors"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </form>

        {activeError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{activeError}</span>
          </div>
        )}
      </section>

      {/* Loading State */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 flex items-center justify-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 text-teal-700 animate-spin" aria-hidden="true" />
          <span>
            Verifying calculations and writing step-by-step explanations in {language}...
          </span>
        </div>
      )}

      {/* Detailed Solution View */}
      {result && !loading && (
        <div className="space-y-5">
          {/* Verified Answer Summary + Formula */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-semibold text-teal-700 flex items-center gap-2">
                  <span>{result.detectedSubject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.language}</span>
                </div>
                <p className="text-sm text-slate-600 mt-1 line-clamp-2">{result.problem}</p>
              </div>

              <SpeakButton
                isSupported={ttsSupported}
                isSpeaking={speakingId === 'solver-full'}
                onToggle={() =>
                  speak('solver-full', buildSpeechText(result), result.language)
                }
                label="Listen to solution"
              />
            </div>

            <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2
                className="w-5 h-5 text-emerald-700 shrink-0 mt-1"
                aria-hidden="true"
              />
              <div className="space-y-1 flex-1 min-w-0">
                <div className="text-xs font-semibold text-emerald-800">Verified Answer</div>
                <MarkdownRenderer
                  content={result.finalAnswerSummary}
                  className="text-base sm:text-lg font-medium text-slate-900"
                />
              </div>
            </div>

            {result.formulaOrPrinciple && (
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1">
                <div className="text-xs font-semibold text-blue-800">
                  Formula / Governing Principle
                </div>
                <MarkdownRenderer
                  content={result.formulaOrPrinciple}
                  className="text-sm text-slate-900"
                />
              </div>
            )}
          </section>

          {/* Step-by-Step Solution with Per-Step Why Explanations */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Step-by-Step Solution
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Every step shows what to do, the exact equation or result, and why it works.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                {result.steps.length} Steps
              </span>
            </div>

            <ol className="space-y-4">
              {result.steps.map((step) => (
                <li
                  key={step.stepNumber}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-teal-700 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      {step.stepNumber}
                    </span>
                    <div className="flex-1 min-w-0 space-y-2">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {step.title}
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">{step.instruction}</p>

                      {step.expression && (
                        <div className="px-4 py-3 rounded-lg bg-white border border-slate-200 overflow-x-auto">
                          <MarkdownRenderer
                            content={step.expression}
                            className="text-slate-900 font-medium"
                          />
                        </div>
                      )}

                      <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200/80 flex items-start gap-2">
                        <HelpCircle
                          className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                          <strong className="font-semibold text-indigo-900">
                            Why this gives this result:{' '}
                          </strong>
                          <span>{step.whyExplanation}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Alternative Methods & Common Mistake */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {Array.isArray(result.alternativeMethods) && result.alternativeMethods.length > 0 && (
              <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-700" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Alternative Ways to Solve &amp; Verify
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.alternativeMethods.map((method, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-800">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{method.methodTitle}</span>
                      </div>
                      <ul className="space-y-2 text-sm text-slate-700">
                        {method.steps.map((s, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums mt-1">
                              {sIdx + 1}.
                            </span>
                            <div className="flex-1 min-w-0">
                              <MarkdownRenderer content={s} className="text-sm text-slate-700" />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {result.commonMistakeToAvoid && (
              <section className="lg:col-span-4 bg-amber-50/70 border border-amber-200 rounded-xl p-6 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold">Common Mistake to Avoid</h2>
                </div>
                <div className="text-sm text-slate-800 leading-relaxed">
                  <MarkdownRenderer
                    content={result.commonMistakeToAvoid}
                    className="text-sm text-slate-800"
                  />
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
