import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  GeneratedQuiz,
  LearningActivity,
  QuizCount,
  SupportedLanguage,
} from '../types/edu.ts';
import { requestGeneratedQuiz } from '../utils/api.ts';

interface QuizGeneratorProps {
  preferredLanguage: SupportedLanguage;
  onLogActivity: (entry: Omit<LearningActivity, 'id' | 'timestamp'>) => void;
}

const QUESTION_COUNTS: QuizCount[] = [5, 10, 15];
const LANGUAGES: SupportedLanguage[] = ['English', 'Telugu', 'Hindi'];
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Mixed'];
const TOPIC_PRESETS = [
  'Human Digestive System',
  'Newton’s Laws of Motion',
  'Fractions and Percentages',
  'Indian Freedom Movement',
  'Computer Networks Basics',
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizGenerator({
  preferredLanguage,
  onLogActivity,
}: QuizGeneratorProps) {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<QuizCount>(5);
  const [difficulty, setDifficulty] = useState<string>('Mixed');
  const [language, setLanguage] = useState<SupportedLanguage>(preferredLanguage);

  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLanguage(preferredLanguage);
  }, [preferredLanguage]);

  const handleGenerateQuiz = async (presetTopic?: string) => {
    const targetTopic = (presetTopic ?? topic).trim();
    if (!targetTopic) {
      setError('Please enter a subject or topic to generate a quiz.');
      return;
    }
    if (presetTopic) setTopic(presetTopic);

    setError(null);
    setLoading(true);
    setQuiz(null);
    setSelectedAnswers({});
    setSubmitted(false);

    try {
      const data = await requestGeneratedQuiz({
        topic: targetTopic,
        count,
        difficulty,
        language,
      });
      setQuiz(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate quiz questions. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
    if (error) setError(null);
  };

  const handleSubmitQuiz = () => {
    if (!quiz) return;
    const answeredCount = Object.keys(selectedAnswers).length;
    if (answeredCount < quiz.questions.length) {
      setError(
        `Please answer all ${quiz.questions.length} questions before submitting (${answeredCount} of ${quiz.questions.length} answered).`
      );
      return;
    }

    setError(null);
    setSubmitted(true);

    const correctCount = quiz.questions.reduce((acc, q) => {
      return acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0);
    }, 0);

    onLogActivity({
      module: 'quiz-generator',
      title: quiz.quizTitle,
      detail: `Scored ${correctCount}/${quiz.questions.length}`,
      language: quiz.language,
      score: correctCount,
      totalQuestions: quiz.questions.length,
    });
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setError(null);
  };

  const answeredCount = quiz ? Object.keys(selectedAnswers).length : 0;
  const score =
    quiz && submitted
      ? quiz.questions.reduce(
          (acc, q) => acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
          0
        )
      : 0;
  const percentage =
    quiz && submitted && quiz.questions.length > 0
      ? Math.round((score / quiz.questions.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Quiz Setup Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">AI Quiz Generator</h1>
          <p className="text-sm text-slate-600 mt-1">
            Generate custom multiple-choice practice quizzes with automatic grading and detailed
            learning explanations for both right and wrong answers.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerateQuiz();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="quiz-topic-input" className="sr-only">
              Subject or topic
            </label>
            <input
              id="quiz-topic-input"
              type="text"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter a subject or topic (e.g., Cell Biology, Linear Algebra, World History)..."
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none min-h-[44px]"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating Quiz...</span>
                </>
              ) : (
                <>
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Generate Quiz</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Questions:</span>
              <div
                role="group"
                aria-label="Number of questions"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              >
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setCount(cnt)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                      count === cnt
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cnt} Questions
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Difficulty:</span>
              <div
                role="group"
                aria-label="Quiz difficulty"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              >
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      difficulty === diff
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Language:</span>
              <div
                role="group"
                aria-label="Quiz language"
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

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Suggested topics:</span>
            {TOPIC_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleGenerateQuiz(preset)}
                disabled={loading}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Loading State */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-6 h-6 text-blue-700 animate-spin" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800">
            Creating {count} unique {difficulty.toLowerCase()} questions in {language}...
          </p>
        </div>
      )}

      {/* Active Quiz / Results */}
      {quiz && !loading && (
        <div className="space-y-5">
          {/* Quiz Header / Score Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500 flex items-center gap-2 tabular-nums">
                <span>{quiz.questions.length} Questions</span>
                <span aria-hidden="true">·</span>
                <span>{quiz.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span>{quiz.language}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                {quiz.quizTitle}
              </h2>
            </div>

            {submitted ? (
              <div className="flex flex-wrap items-center gap-4">
                <div className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold tabular-nums">
                  Final Score: {score} / {quiz.questions.length} ({percentage}%)
                </div>
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retake quiz</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateQuiz()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 text-white hover:bg-blue-800 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New questions</span>
                </button>
              </div>
            ) : (
              <div className="text-sm font-medium text-slate-700 tabular-nums">
                Progress: {answeredCount} of {quiz.questions.length} answered
              </div>
            )}
          </div>

          {/* Questions List */}
          <div className="space-y-4">
            {quiz.questions.map((q, qIndex) => {
              const userChoice = selectedAnswers[q.id];
              const isCorrect = submitted && userChoice === q.correctIndex;

              return (
                <article
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
                      <span className="font-mono text-sm text-blue-700 mr-2 tabular-nums">
                        Q{qIndex + 1}.
                      </span>
                      {q.question}
                    </h3>

                    {submitted && (
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Correct</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Incorrect</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <div role="radiogroup" aria-label={`Options for question ${qIndex + 1}`} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = userChoice === optIdx;
                      const isRightOption = q.correctIndex === optIdx;

                      let buttonStyle =
                        'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-300 hover:bg-blue-50/40';
                      if (!submitted && isSelected) {
                        buttonStyle = 'border-blue-700 bg-blue-50 text-blue-900 font-medium';
                      } else if (submitted) {
                        if (isRightOption) {
                          buttonStyle =
                            'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                        } else if (isSelected && !isRightOption) {
                          buttonStyle = 'border-red-400 bg-red-50 text-red-900';
                        } else {
                          buttonStyle = 'border-slate-200 bg-white text-slate-500';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          disabled={submitted}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`p-3.5 rounded-lg border text-left text-sm transition-colors flex items-start gap-3 min-h-[48px] ${buttonStyle}`}
                        >
                          <span className="font-mono text-xs font-bold mt-0.5 shrink-0">
                            {OPTION_LETTERS[optIdx]}.
                          </span>
                          <span className="flex-1">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="pt-3 border-t border-slate-100 space-y-2.5 text-sm">
                      <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-200 text-slate-800">
                        <strong className="font-semibold text-emerald-900 block mb-1">
                          Why option {OPTION_LETTERS[q.correctIndex]} is correct:
                        </strong>
                        <p className="leading-relaxed">{q.correctExplanation}</p>
                      </div>

                      {!isCorrect && (
                        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800">
                          <strong className="font-semibold text-slate-900 block mb-1">
                            Why the other choices are incorrect:
                          </strong>
                          <p className="leading-relaxed">{q.wrongOptionNotes}</p>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Submit Action Bar */}
          {!submitted && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-sm text-slate-600 tabular-nums">
                {answeredCount === quiz.questions.length
                  ? 'All questions answered. Ready to evaluate your score.'
                  : `${quiz.questions.length - answeredCount} question(s) remaining before evaluation.`}
              </div>
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                <span>Evaluate Quiz</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
