import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpenCheck,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Send,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ChatTurn,
  ExtractedDocument,
  LearningActivity,
  SupportedLanguage,
} from '../types/edu.ts';
import { askUploadedDocument, extractPdfDocument } from '../utils/api.ts';
import { useSpeechSynthesis } from '../utils/speech.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { SpeakButton } from './SpeakButton.tsx';

interface DocumentAssistantProps {
  preferredLanguage: SupportedLanguage;
  onLogActivity: (entry: Omit<LearningActivity, 'id' | 'timestamp'>) => void;
}

interface DocumentMessage extends ChatTurn {
  citedPages?: number[];
  foundInDocument?: boolean;
}

export function DocumentAssistant({
  preferredLanguage,
  onLogActivity,
}: DocumentAssistantProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(preferredLanguage);
  const [doc, setDoc] = useState<ExtractedDocument | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [messages, setMessages] = useState<DocumentMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { isSupported, speakingId, speak, stop } = useSpeechSynthesis();

  useEffect(() => {
    setLanguage(preferredLanguage);
  }, [preferredLanguage]);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setAskError(null);

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setUploadError('Unsupported file format. Please upload a PDF (.pdf) document.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File exceeds the 10 MB size limit. Please upload a smaller PDF.');
      return;
    }

    setUploading(true);
    stop();

    try {
      const extracted = await extractPdfDocument(file);
      setDoc(extracted);
      setMessages([]);
      setShowPreview(false);
      onLogActivity({
        module: 'document-assistant',
        title: `Uploaded ${extracted.fileName}`,
        detail: `${extracted.pageCount} pages extracted`,
        language,
      });
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not extract text from this PDF. Please try another file.'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveDocument = () => {
    stop();
    setDoc(null);
    setMessages([]);
    setQuestion('');
    setUploadError(null);
    setAskError(null);
    setShowPreview(false);
  };

  const handleAskQuestion = async (promptText?: string) => {
    if (!doc) {
      setAskError('Please upload a PDF document first.');
      return;
    }
    const trimmed = (promptText ?? question).trim();
    if (!trimmed) {
      setAskError('Please enter a question about your uploaded document.');
      return;
    }
    if (asking) return;

    setAskError(null);
    stop();

    const userMsg: DocumentMessage = { role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setQuestion('');
    setAsking(true);

    try {
      const result = await askUploadedDocument({
        fileName: doc.fileName,
        pages: doc.pages,
        question: trimmed,
        history: messages.map((m) => ({ role: m.role, text: m.text })),
        language,
      });

      const assistantMsg: DocumentMessage = {
        role: 'model',
        text: result.answer,
        citedPages: result.citedPages,
        foundInDocument: result.foundInDocument,
      };
      setMessages([...nextHistory, assistantMsg]);

      onLogActivity({
        module: 'document-assistant',
        title: trimmed.length > 55 ? `${trimmed.slice(0, 52)}...` : trimmed,
        detail: doc.fileName,
        language,
      });
    } catch (err) {
      setAskError(
        err instanceof Error
          ? err.message
          : 'Failed to analyze the document. Please try again.'
      );
      setMessages(messages);
      if (!promptText) setQuestion(trimmed);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Smart Document Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a study PDF to extract text by page and ask questions strictly grounded in your
            material.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="doc-lang" className="text-xs font-medium text-slate-600">
            Answer language
          </label>
          <select
            id="doc-lang"
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 min-h-[40px]"
          >
            <option value="English">English</option>
            <option value="Telugu">Telugu (తెలుగు)</option>
            <option value="Hindi">Hindi (हिन्दी)</option>
          </select>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="bg-slate-100/80 border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-slate-700 leading-relaxed">
        <Shield className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="font-semibold text-slate-900">Privacy & AI Processing Notice:</strong>{' '}
          Your PDF is parsed in memory for this session only and is not saved to any server disk or
          database. When you ask a question, extracted document text is sent to Google Gemini AI to
          generate page-referenced answers.
        </div>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        aria-label="Upload PDF document"
        onChange={(e) => handleFileUpload(e.target.files?.[0])}
        className="hidden"
      />

      {/* Upload State OR Loaded Document Panel */}
      {!doc ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFileUpload(e.dataTransfer.files?.[0]);
            }}
            className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-slate-300 bg-slate-50/50 hover:border-slate-400'
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 text-blue-700 flex items-center justify-center mx-auto mb-4">
              {uploading ? (
                <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="w-6 h-6" aria-hidden="true" />
              )}
            </div>

            <h2 className="font-display text-lg font-bold text-slate-900">
              {uploading ? 'Extracting text from your PDF...' : 'Upload an educational PDF'}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
              Drag and drop a textbook chapter, study guide, or lecture handout (.pdf, up to 10 MB),
              or choose a file from your device.
            </p>

            <div className="mt-6">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap min-h-[44px]"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{uploading ? 'Processing PDF...' : 'Select PDF File'}</span>
              </button>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="mt-6 max-w-lg mx-auto p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800 text-left"
              >
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-5">
          {/* Active Document Status Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-slate-900 truncate">
                    {doc.fileName}
                  </h2>
                </div>
                <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2 tabular-nums">
                  <span className="font-medium text-emerald-700">Ready for study</span>
                  <span aria-hidden="true">·</span>
                  <span>{doc.pageCount} pages</span>
                  <span aria-hidden="true">·</span>
                  <span>{doc.totalCharacters.toLocaleString()} characters extracted</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[40px]"
              >
                {showPreview ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide text preview</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preview extracted text</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[40px]"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replace PDF</span>
              </button>

              <button
                type="button"
                onClick={handleRemoveDocument}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[40px]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Extracted Text Preview */}
          {showPreview && (
            <section
              aria-label="Extracted PDF pages preview"
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 max-h-80 overflow-y-auto"
            >
              <h3 className="font-display text-sm font-bold text-slate-900">
                Extracted Document Content by Page
              </h3>
              <div className="space-y-4 divide-y divide-slate-100">
                {doc.pages.map((p) => (
                  <div key={p.pageNumber} className="pt-3 first:pt-0 space-y-1.5">
                    <div className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      Page {p.pageNumber}
                    </div>
                    <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">
                      {p.text || '[No selectable text on this page]'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Document Q&A Area */}
          <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[440px] max-h-[62vh]">
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {messages.length === 0 ? (
                <div className="py-6 max-w-xl mx-auto text-center space-y-5">
                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Ask questions about {doc.fileName}
                    </h3>
                    <p className="text-sm text-slate-600">
                      Answers come strictly from your uploaded PDF with page citations. If something
                      is not covered in the document, EduBridge AI will let you know.
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      'Summarize the main points of this document',
                      'What key definitions or formulas appear in this document?',
                      'List the main topics covered on each page',
                    ].map((quick) => (
                      <button
                        key={quick}
                        type="button"
                        onClick={() => handleAskQuestion(quick)}
                        className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50/70 hover:border-blue-300 text-xs font-medium text-slate-800 transition-colors"
                      >
                        {quick}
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
                        {isUser ? 'You' : `Document Assistant · ${language}`}
                      </div>
                      <div
                        className={`rounded-xl px-4 py-3.5 max-w-3xl ${
                          isUser
                            ? 'bg-blue-700 text-white text-[15px]'
                            : 'bg-slate-50 border border-slate-200 text-slate-900 w-full'
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        ) : (
                          <div className="space-y-3">
                            {msg.foundInDocument === false ? (
                              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Not found in uploaded document</span>
                              </div>
                            ) : msg.citedPages && msg.citedPages.length > 0 ? (
                              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 tabular-nums">
                                <BookOpenCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>
                                  Grounded in document · Referenced{' '}
                                  {msg.citedPages.length === 1 ? 'Page' : 'Pages'}{' '}
                                  {msg.citedPages.join(', ')}
                                </span>
                              </div>
                            ) : null}

                            <MarkdownRenderer content={msg.text} />

                            <div className="pt-2 border-t border-slate-200/80 flex items-center justify-end">
                              <SpeakButton
                                isSupported={isSupported}
                                isSpeaking={speakingId === `doc-${idx}`}
                                onToggle={() => speak(`doc-${idx}`, msg.text, language)}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {asking && (
                <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 max-w-md">
                  <Loader2
                    className="w-4 h-4 text-blue-700 animate-spin shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="text-sm text-slate-700">
                    Searching {doc.fileName} and verifying page references...
                  </span>
                </div>
              )}
            </div>

            {askError && (
              <div
                role="alert"
                className="mx-5 mb-3 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{askError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskQuestion();
              }}
              className="p-4 border-t border-slate-200 bg-slate-50/70 rounded-b-xl"
            >
              <div className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="doc-question-input" className="sr-only">
                  Ask a question about the uploaded PDF
                </label>
                <input
                  id="doc-question-input"
                  type="text"
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    if (askError) setAskError(null);
                  }}
                  placeholder={`Ask a question based on ${doc.fileName}...`}
                  disabled={asking}
                  className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={asking}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  {asking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Searching...</span>
                    </>
                  ) : (
                    <>
                      <span>Ask Document</span>
                      <Send className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
