import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import type {
  LearningActivity,
  LearningLevel,
  SimplifiedConceptResult,
  SupportedLanguage,
} from '../types/edu.ts';
import { requestConceptSimplification } from '../utils/api.ts';
import { useSpeechSynthesis } from '../utils/speech.ts';
import { useVoiceInput } from '../utils/voiceInput.ts';
import { SpeakButton } from './SpeakButton.tsx';
import { VoiceInputButton } from './VoiceInputButton.tsx';

interface ConceptSimplifierProps {
  preferredLanguage: SupportedLanguage;
  onLogActivity: (entry: Omit<LearningActivity, 'id' | 'timestamp'>) => void;
}

const LEVELS: LearningLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const LANGUAGES: SupportedLanguage[] = ['English', 'Telugu', 'Hindi'];
const SAMPLE_TOPICS = [
  'Photosynthesis',
  'Newton’s Laws of Motion',
  'DNA Replication',
  'Supply and Demand',
  'Pythagorean Theorem',
];

export function ConceptSimplifier({
  preferredLanguage,
  onLogActivity,
}: ConceptSimplifierProps) {
  const [topic, setTopic] = useState('');
  const [interimText, setInterimText] = useState('');
  const [level, setLevel] = useState<LearningLevel>('Beginner');
  const [language, setLanguage] = useState<SupportedLanguage>(preferredLanguage);
  const [result, setResult] = useState<SimplifiedConceptResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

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
      setTopic((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      setError(null);
    },
    onInterimTranscript: (interim) => {
      setInterimText(interim);
    },
  });

  useEffect(() => {
    setLanguage(preferredLanguage);
  }, [preferredLanguage]);

  const handleSimplify = async (selectedTopic?: string) => {
    const targetTopic = (selectedTopic ?? topic).trim();
    if (!targetTopic) {
      setError('Please enter or speak an academic topic to simplify.');
      return;
    }
    if (selectedTopic) {
      setTopic(selectedTopic);
    }

    setError(null);
    clearVoiceError();
    stopListening();
    stop();
    setInterimText('');
    setLoading(true);

    try {
      const data = await requestConceptSimplification({
        topic: targetTopic,
        level,
        language,
      });
      setResult(data);
      setOpenFaqIdx(0);
      onLogActivity({
        module: 'concept-simplifier',
        title: targetTopic,
        detail: `${level} level`,
        language,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to simplify this topic right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const buildFullSpeechText = (item: SimplifiedConceptResult) => {
    const formulaSpeech = item.formulaUsed ? `Formula: ${item.formulaUsed}. ` : '';
    const methodsSpeech = Array.isArray(item.explanationMethods)
      ? item.explanationMethods.map((m) => `${m.methodTitle}: ${m.description}`).join('. ')
      : '';
    return `${item.topic}. ${formulaSpeech}Overview: ${item.simpleExplanation}. ${methodsSpeech ? `${methodsSpeech}. ` : ''}Step-by-step process: ${item.detailedExplanation}. Real world example: ${item.realWorldExample}. Summary: ${item.shortSummary}`;
  };

  const activeError = error || voiceError;
  const displayedTopic = interimText ? (topic ? `${topic} ${interimText}` : interimText) : topic;

  return (
    <div className="space-y-6">
      {/* Configuration Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <div className="text-xs font-semibold text-violet-700 mb-1">
            Level-Adaptive Explanations · Hands-Free Voice Enabled
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Concept Simplifier</h1>
          <p className="text-sm text-slate-600 mt-1">
            Type or speak any difficult concept to receive a tailored explanation, real-world
            analogy, key points, summary, and FAQs at your chosen level and language.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSimplify();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
            <div className="flex-1">
              <label
                htmlFor="concept-topic-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Academic topic or question
              </label>
              <textarea
                id="concept-topic-input"
                rows={2}
                value={displayedTopic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setInterimText('');
                  if (error) setError(null);
                  if (voiceError) clearVoiceError();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSimplify();
                  }
                }}
                placeholder="Type or click Voice Input to describe a topic (e.g., Mitosis, Electric Current, Inflation)..."
                disabled={loading}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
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
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-violet-700 to-indigo-700 text-white text-sm font-semibold rounded-lg hover:from-violet-800 hover:to-indigo-800 disabled:opacity-50 transition-all whitespace-nowrap shrink-0 min-h-[44px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Simplifying...</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Simplify Concept</span>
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
              Listening for topic dictation in {language} — speak clearly, then click Stop Voice
              or Simplify Concept.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-slate-600">Learning level:</span>
              <div
                role="group"
                aria-label="Learning level"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              >
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      level === lvl
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-slate-600">Language:</span>
              <div
                role="group"
                aria-label="Output language"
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
            <span className="text-slate-500">Try a topic:</span>
            {SAMPLE_TOPICS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleSimplify(sample)}
                disabled={loading}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300 hover:bg-violet-50/60 transition-colors"
              >
                {sample}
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

      {/* Loading Skeleton */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 flex items-center justify-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 text-violet-700 animate-spin" aria-hidden="true" />
          <span>
            Generating a {level.toLowerCase()}-level explanation in {language}...
          </span>
        </div>
      )}

      {/* Results View */}
      {result && !loading && (
        <div className="space-y-5">
          {/* Result Header & Summary */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
                  <span className="text-violet-700 font-semibold">{result.level} Level</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.language}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {result.topic}
                </h2>
              </div>

              <SpeakButton
                isSupported={ttsSupported}
                isSpeaking={speakingId === 'simplify-full'}
                onToggle={() =>
                  speak('simplify-full', buildFullSpeechText(result), result.language)
                }
                label="Listen to explanation"
              />
            </div>

            {result.formulaUsed && (
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-1">
                <div className="text-xs font-semibold text-blue-800">Formula / Key Rule</div>
                <p className="font-mono text-sm font-semibold text-slate-900">
                  {result.formulaUsed}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold text-violet-800">
                Simple Explanation
              </h3>
              <p className="text-base text-slate-800 leading-relaxed">{result.simpleExplanation}</p>
            </div>
          </section>

          {/* 2-3 Alternative Methods to Understand or Solve */}
          {Array.isArray(result.explanationMethods) && result.explanationMethods.length > 0 && (
            <section aria-label="Multiple learning methods" className="space-y-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Multiple Ways to Understand This ({result.explanationMethods.length} Methods)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  If one method feels tricky, try another approach below—each explains the same idea
                  from a different angle.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {result.explanationMethods.map((method, idx) => {
                  const accentStyles = [
                    'border-blue-200 bg-blue-50/40',
                    'border-violet-200 bg-violet-50/40',
                    'border-emerald-200 bg-emerald-50/40',
                  ];
                  const labelStyles = ['text-blue-800', 'text-violet-800', 'text-emerald-800'];
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border p-5 space-y-2.5 ${
                        accentStyles[idx % accentStyles.length]
                      }`}
                    >
                      <div
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          labelStyles[idx % labelStyles.length]
                        }`}
                      >
                        Method {idx + 1}
                      </div>
                      <h4 className="font-display text-base font-bold text-slate-900">
                        {method.methodTitle}
                      </h4>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {method.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Detailed Explanation + Real-World Example */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
              <h3 className="font-display text-base font-bold text-slate-900">
                Detailed Explanation
              </h3>
              <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                {result.detailedExplanation}
              </p>
            </section>

            <div className="lg:col-span-5 space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Real-World Example
                </h3>
                <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                  {result.realWorldExample}
                </p>
              </section>

              <section className="bg-gradient-to-br from-indigo-950 to-slate-900 text-white rounded-xl p-6 space-y-2">
                <h3 className="font-display text-sm font-bold text-indigo-200">Short Summary</h3>
                <p className="text-sm text-slate-100 leading-relaxed">{result.shortSummary}</p>
              </section>
            </div>
          </div>

          {/* Key Points & FAQs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Important Key Points
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {result.keyPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-violet-700 tabular-nums mt-0.5">
                      {String(i + 1).padStart(2, '0')}.
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Frequently Asked Questions
              </h3>
              <div className="divide-y divide-slate-200">
                {result.faqs.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={idx} className="py-3 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left py-1 text-sm font-semibold text-slate-900 hover:text-violet-700 transition-colors"
                      >
                        <span>{faq.question}</span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronDown
                            className="w-4 h-4 text-slate-500 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
