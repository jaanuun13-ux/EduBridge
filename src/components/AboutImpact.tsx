import { useState } from 'react';
import { ArrowRight, BookOpen, Globe, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import type { NavSectionId } from '../types/edu.ts';

interface AboutImpactProps {
  onNavigate: (section: NavSectionId) => void;
}

export function AboutImpact({ onNavigate }: AboutImpactProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="space-y-8">
      {/* Header & Documentary Visual */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
              <span>About EduBridge AI</span>
              <span aria-hidden="true">·</span>
              <span>AI for Social Good</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
              Bridging language and tutoring gaps for every learner
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              EduBridge AI is an inclusive, multilingual AI learning companion designed to make
              high-quality academic support free, approachable, and accessible—especially for
              students in rural areas, regional-medium schools, and households without access to
              private tutoring.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('study-assistant')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Try Study Assistant</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('language-support')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Language Support</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
            {!imgFailed ? (
              <img
                src="/src/assets/images/impact_inclusive_education_1795278943185.jpg"
                alt="Student studying geometry on a wooden desk with textbooks, notebook, and tablet in a sunlit classroom"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-8 text-center bg-slate-100">
                <GraduationCap className="w-10 h-10 text-blue-700 mb-3" aria-hidden="true" />
                <p className="font-display font-semibold text-slate-900">Education Without Barriers</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Core Problem, Purpose & Beneficiaries */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <BookOpen className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Educational Challenges Addressed
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Students transitioning from regional-language schooling into English-heavy STEM and
            university curricula often struggle not with intelligence, but with unfamiliar academic
            vocabulary and dense study PDFs without anyone nearby to explain concepts patiently.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <Users className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-slate-900">Intended Beneficiaries</h2>
          <ul className="text-sm text-slate-600 space-y-2 leading-relaxed list-disc pl-4">
            <li>Students in rural and semi-urban schools with limited tutoring access.</li>
            <li>Telugu- and Hindi-speaking learners mastering English academic concepts.</li>
            <li>First-generation college students preparing for exams from PDF handouts.</li>
            <li>Learners who benefit from simplified levels and read-aloud audio support.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <ShieldCheck className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            How AI Powers Inclusive Learning
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Google Gemini adapts explanations to Beginner, Intermediate, or Advanced depth, grounds
            document Q&A strictly in uploaded PDF pages with citations, preserves technical accuracy
            across languages, and explains both right and wrong quiz answers.
          </p>
        </section>
      </div>

      {/* UN SDG Alignment */}
      <section aria-labelledby="sdg-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <h2 id="sdg-heading" className="font-display text-xl font-bold text-slate-900">
            United Nations Sustainable Development Goals Alignment
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="text-xs font-semibold text-blue-700">
              SDG 4 · Quality Education
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Ensure inclusive and equitable quality education for all
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              EduBridge AI democratizes personalized 1-on-1 academic tutoring. By combining clear
              step-by-step explanations, PDF-grounded Q&A, and self-assessment quizzes, every student
              gains an interactive study companion regardless of household income or geographic
              location.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="text-xs font-semibold text-emerald-700">
              SDG 10 · Reduced Inequalities
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Reduce inequality by removing the language barrier
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Language should never decide who succeeds in science, mathematics, or technology.
              Supporting English, Telugu, and Hindi with accurate technical glossaries empowers
              regional-medium learners to participate equally alongside urban peers.
            </p>
          </div>
        </div>
      </section>

      {/* Expected Social Impact & Privacy */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">Expected Social Impact</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Students gain higher conceptual confidence, faster comprehension of dense study
            materials, measurable practice readiness through diagnostic quizzes, and stronger
            bilingual academic vocabulary that prepares them for higher education and careers.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Student Privacy & Responsible AI
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            EduBridge AI requires no student sign-up or personal data collection. Uploaded PDFs are
            processed in server memory strictly for your active session and are never stored in a
            database or public repository. Document answers explicitly flag when information is
            absent rather than inventing facts.
          </p>
        </div>
      </section>
    </div>
  );
}
