import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
} from 'lucide-react';
import type { ChatTurn, LearningActivity, SupportedLanguage } from '../types/edu.ts';
import { sendStudyChat } from '../utils/api.ts';
import { useSpeechSynthesis } from '../utils/speech.ts';
import { useVoiceInput } from '../utils/voiceInput.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { SpeakButton } from './SpeakButton.tsx';
import { VoiceInputButton } from './VoiceInputButton.tsx';

interface StudyAssistantProps {
  preferredLanguage: SupportedLanguage;
  onLogActivity: (entry: Omit<LearningActivity, 'id' | 'timestamp'>) => void;
}

const STARTER_PROMPTS = [
  'Explain photosynthesis step by step with a kitchen analogy',
  'How do quadratic equations work? Give an easy real-life example',
  'Why do seasons change on Earth?',
  'What is Ohm’s Law and how does it relate to household electricity?',
];

const GRADE_LEVELS = ['Middle School', 'High School', 'Undergraduate'];

export function StudyAssistant({
  preferredLanguage,
  onLogActivity,
}: StudyAssistantProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(preferredLanguage);
  const [gradeLevel, setGradeLevel] = useState<string>('High School');
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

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
      setInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      setError(null);
    },
    onInterimTranscript: (interim) => {
      setInterimText(interim);
    },
  });

  useEffect(() => {
    setLanguage(preferredLanguage);
  }, [preferredLanguage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) {
      setError('Please type or speak an academic question before sending.');
      return;
    }
    if (loading) return;

    setError(null);
    clearVoiceError();
    stopListening();
    stop();
    const updatedMessages: ChatTurn[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(updatedMessages);
    setInput('');
    setInterimText('');
    setLoading(true);

    try {
      const data = await sendStudyChat({
        messages: updatedMessages.map(({ role, text }) => ({ role, text })),
        language,
        gradeLevel,
      });
      setMessages([
        ...updatedMessages,
        { role: 'model', text: data.reply, sources: data.sources },
      ]);
      onLogActivity({
        module: 'study-assistant',
        title: trimmed.length > 60 ? `${trimmed.slice(0, 57)}...` : trimmed,
        detail: `${gradeLevel} level`,
        language,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the Study Assistant. Please try again.'
      );
      setMessages(messages);
      setInput(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    stop();
    stopListening();
    setMessages([]);
    setError(null);
    clearVoiceError();
    setInput('');
    setInterimText('');
  };

  const activeError = error || voiceError;
  const displayedValue = interimText ? (input ? `${input} ${interimText}` : interimText) : input;

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-indigo-700 mb-1">
            Interactive AI Tutor · Hands-Free Voice Enabled
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">AI Study Assistant</h1>
          <p className="text-sm text-slate-600 mt-1">
            Ask any academic question by typing or using Voice Input to get 2–3 clear explanation
            methods, step-by-step breakdowns, and relatable analogies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="study-lang" className="text-xs font-medium text-slate-600">
              Language
            </label>
            <select
              id="study-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 min-h-[40px]"
            >
              <option value="English">English</option>
              <option value="Telugu">Telugu (తెలుగు)</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="study-grade" className="text-xs font-medium text-slate-600">
              Level
            </label>
            <select
              id="study-grade"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 min-h-[40px]"
            >
              {GRADE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Chat Viewport */}
      <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[520px] max-h-[68vh]">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="py-8 max-w-2xl mx-auto text-center space-y-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center mx-auto">
                <MessageSquare className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Start a guided study session
                </h2>
                <p className="text-sm text-slate-600">
                  Type or click <strong>Voice Input</strong> to speak your question hands-free in{' '}
                  {language}, or choose a starter prompt below.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitQuestion(prompt)}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/60 hover:border-indigo-300 text-xs font-medium text-slate-800 transition-colors text-left leading-relaxed"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="text-xs font-medium text-slate-500 mb-1.5 px-1">
                    {isUser ? 'You' : `EduBridge Tutor · ${language}`}
                  </div>
                  <div
                    className={`rounded-xl px-4 py-3.5 max-w-3xl ${
                      isUser
                        ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white text-[15px] leading-relaxed'
                        : 'bg-slate-50 border border-slate-200 text-slate-900 w-full'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <div className="space-y-3">
                        <MarkdownRenderer content={msg.text} />

                        {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                          <div className="pt-3 border-t border-slate-200/80 space-y-2">
                            <div className="text-xs font-semibold text-slate-600">
                              Analyzed Web &amp; Study References
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {msg.sources.map((src, sIdx) => (
                                <a
                                  key={`${src.uri}-${sIdx}`}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-colors"
                                >
                                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span className="truncate max-w-[240px]">{src.title}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-200/80 flex items-center justify-end">
                          <SpeakButton
                            isSupported={ttsSupported}
                            isSpeaking={speakingId === `study-${idx}`}
                            onToggle={() => speak(`study-${idx}`, msg.text, language)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 max-w-md">
              <Loader2
                className="w-4 h-4 text-indigo-700 animate-spin shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-sm text-slate-700">
                Analyzing educational sources and preparing a step-by-step solution in {language}...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Error Alert */}
        {activeError && (
          <div
            role="alert"
            className="mx-5 mb-3 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{activeError}</span>
          </div>
        )}

        {/* Listening Status Notice */}
        {isListening && (
          <div
            aria-live="polite"
            className="mx-5 mb-3 px-3.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800"
          >
            Listening for voice input in {language} — speak your question clearly, then click Stop
            Voice or Send Question.
          </div>
        )}

        {/* Composer with Textarea + Voice Input Button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(input);
          }}
          className="p-4 border-t border-slate-200 bg-slate-50/70 rounded-b-xl"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
            <div className="flex-1">
              <label htmlFor="study-input" className="sr-only">
                Enter or speak your academic question
              </label>
              <textarea
                id="study-input"
                rows={2}
                value={displayedValue}
                onChange={(e) => {
                  setInput(e.target.value);
                  setInterimText('');
                  if (error) setError(null);
                  if (voiceError) clearVoiceError();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitQuestion(input);
                  }
                }}
                placeholder={`Type or use Voice Input to ask a question in ${language}...`}
                disabled={loading}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none resize-none"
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
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-700 to-indigo-700 text-white text-sm font-semibold rounded-lg hover:from-blue-800 hover:to-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 min-h-[44px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Thinking...</span>
                  </>
                ) : (
                  <>
                    <span>Send</span>
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
