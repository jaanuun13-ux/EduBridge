import { useEffect, useState } from 'react';
import { AlertCircle, Languages, Loader2 } from 'lucide-react';
import type {
  LanguageSupportResult,
  LearningActivity,
  SupportedLanguage,
} from '../types/edu.ts';
import { requestLanguageExplanation } from '../utils/api.ts';
import { useSpeechSynthesis } from '../utils/speech.ts';
import { SpeakButton } from './SpeakButton.tsx';

interface LanguageSupportProps {
  preferredLanguage: SupportedLanguage;
  onLogActivity: (entry: Omit<LearningActivity, 'id' | 'timestamp'>) => void;
}

const LANGUAGES: Array<{ value: SupportedLanguage; nativeLabel: string }> = [
  { value: 'Telugu', nativeLabel: 'Telugu · తెలుగు' },
  { value: 'Hindi', nativeLabel: 'Hindi · हिन्दी' },
  { value: 'English', nativeLabel: 'English' },
];

const SAMPLE_CONCEPTS = [
  'Mitochondria',
  'Thermodynamics',
  'Gravity and Orbit',
  'Fundamental Rights',
  'Algorithm Complexity',
];

export function LanguageSupport({
  preferredLanguage,
  onLogActivity,
}: LanguageSupportProps) {
  const [concept, setConcept] = useState('');
  const [subjectArea, setSubjectArea] = useState('');
  const [targetLanguage, setTargetLanguage] = useState<SupportedLanguage>(
    preferredLanguage === 'English' ? 'Telugu' : preferredLanguage
  );
  const [result, setResult] = useState<LanguageSupportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isSupported, speakingId, speak, stop } = useSpeechSynthesis();

  useEffect(() => {
    if (preferredLanguage !== 'English') {
      setTargetLanguage(preferredLanguage);
    }
  }, [preferredLanguage]);

  const handleTranslateExplain = async (presetConcept?: string) => {
    const targetConcept = (presetConcept ?? concept).trim();
    if (!targetConcept) {
      setError('Please enter an academic concept to translate and explain.');
      return;
    }
    if (presetConcept) setConcept(presetConcept);

    setError(null);
    stop();
    setLoading(true);

    try {
      const data = await requestLanguageExplanation({
        concept: targetConcept,
        targetLanguage,
        subjectArea: subjectArea.trim() || undefined,
      });
      setResult(data);
      onLogActivity({
        module: 'language-support',
        title: targetConcept,
        detail: `Explained in ${targetLanguage}`,
        language: targetLanguage,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate multilingual explanation. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Input Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Multilingual Learning Support
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Understand academic concepts in Telugu, Hindi, or English while keeping technical
            terminology accurate for exams and classrooms.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTranslateExplain();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7">
              <label htmlFor="lang-concept-input" className="block text-xs font-medium text-slate-600 mb-1.5">
                Academic concept
              </label>
              <input
                id="lang-concept-input"
                type="text"
                value={concept}
                onChange={(e) => {
                  setConcept(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g., Electromagnetic Induction, Osmosis, Federalism..."
                disabled={loading}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none min-h-[44px]"
              />
            </div>

            <div className="md:col-span-5">
              <label htmlFor="lang-subject-input" className="block text-xs font-medium text-slate-600 mb-1.5">
                Subject area (optional)
              </label>
              <input
                id="lang-subject-input"
                type="text"
                value={subjectArea}
                onChange={(e) => setSubjectArea(e.target.value)}
                placeholder="e.g., Physics, Biology, Economics"
                disabled={loading}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none min-h-[44px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-slate-600">Select language:</span>
              <div
                role="group"
                aria-label="Target language"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              >
                {LANGUAGES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTargetLanguage(item.value)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      targetLanguage === item.value
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.nativeLabel}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Translating & Explaining...</span>
                </>
              ) : (
                <>
                  <Languages className="w-4 h-4" aria-hidden="true" />
                  <span>Explain in {targetLanguage}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Quick concepts:</span>
            {SAMPLE_CONCEPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleTranslateExplain(sample)}
                disabled={loading}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 transition-colors"
              >
                {sample}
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

      {/* Loading */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 text-blue-700 animate-spin" aria-hidden="true" />
          <span>
            Preparing technically accurate explanation and glossary in {targetLanguage}...
          </span>
        </div>
      )}

      {/* Multilingual Output */}
      {result && !loading && (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
                  <span>{result.targetLanguage} Explanation</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.concept}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {result.translatedTitle}
                </h2>
              </div>

              <SpeakButton
                isSupported={isSupported}
                isSpeaking={speakingId === 'lang-explain'}
                onToggle={() =>
                  speak(
                    'lang-explain',
                    `${result.translatedTitle}. ${result.explanation}. ${result.analogy}`,
                    result.targetLanguage
                  )
                }
                label={`Listen (${result.targetLanguage})`}
              />
            </div>

            <p className="text-base text-slate-800 leading-relaxed whitespace-pre-line">
              {result.explanation}
            </p>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Academic Terminology Table */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Key Academic Terminology
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  English scientific terms paired with accurate {result.targetLanguage} equivalents
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2.5 px-3.5">English Term</th>
                      <th className="py-2.5 px-3.5">{result.targetLanguage} Term</th>
                      <th className="py-2.5 px-3.5">Meaning</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.keyTerminology.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3.5 font-medium text-slate-900">{row.term}</td>
                        <td className="py-2.5 px-3.5 font-medium text-blue-800">
                          {row.translatedTerm}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-600">{row.meaning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Analogy + Study Tip */}
            <div className="lg:col-span-5 space-y-5">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Everyday Analogy
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">{result.analogy}</p>
              </section>

              <section className="bg-slate-900 text-white rounded-xl p-6 space-y-2">
                <h3 className="font-display text-sm font-bold text-slate-200">Exam & Study Tip</h3>
                <p className="text-sm text-slate-100 leading-relaxed">{result.studyTip}</p>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
