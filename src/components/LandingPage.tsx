import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  Globe,
  Languages,
  MessageSquare,
  Mic,
  Volume2,
} from 'lucide-react';
import { EduBridgeLogo } from './Navbar.tsx';

interface LandingPageProps {
  onGetStarted: () => void;
  onGoToRegister: () => void;
}

const SHOWCASE_FEATURES = [
  {
    title: 'AI Study Assistant',
    accent: 'bg-blue-50 text-blue-700 border-blue-200',
    description:
      'Step-by-step academic tutoring with everyday analogies, follow-up context, and hands-free Voice Input.',
    icon: MessageSquare,
  },
  {
    title: 'Smart Document Assistant',
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description:
      'Upload textbook PDFs to extract pages in memory and get strictly grounded answers with page citations.',
    icon: FileText,
  },
  {
    title: 'Concept Simplifier',
    accent: 'bg-violet-50 text-violet-700 border-violet-200',
    description:
      'Adapt any topic to Beginner, Intermediate, or Advanced depth in English, Telugu, or Hindi with FAQs.',
    icon: BookOpen,
  },
  {
    title: 'AI Quiz Generator',
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
    description:
      'Generate 5, 10, or 15 unique multiple-choice questions with automated grading and explanations.',
    icon: ClipboardCheck,
  },
  {
    title: 'Multilingual Bridge',
    accent: 'bg-rose-50 text-rose-700 border-rose-200',
    description:
      'Learn scientific concepts in Telugu, Hindi, or English while keeping technical exam vocabulary accurate.',
    icon: Languages,
  },
  {
    title: 'Learning Analytics',
    accent: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    description:
      'Track quiz scores, study sessions, document reviews, and language progress in one visual dashboard.',
    icon: BarChart3,
  },
];

export function LandingPage({ onGetStarted, onGoToRegister }: LandingPageProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const markFailed = (key: string) =>
    setImgErrors((prev) => ({
      ...prev,
      [key]: true,
    }));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: Brand — 4 concise links — 1 primary CTA */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 rounded-md"
          >
            <EduBridgeLogo />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              EduBridge AI
            </span>
          </a>

          <nav
            aria-label="Homepage sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#features"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#accessibility"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Voice &amp; Accessibility
            </a>
            <a
              href="#languages"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#impact"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Social Impact
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-700 to-indigo-700 text-white text-sm font-semibold rounded-lg hover:from-blue-800 hover:to-indigo-800 transition-all whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Vibrant Colorful Hero Section with Project Images */}
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/80 via-indigo-50/40 to-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy & Get Started CTA */}
              <div className="lg:col-span-6 space-y-6">
                <div className="text-xs font-semibold text-blue-700 flex flex-wrap items-center gap-2">
                  <span>AI for Social Good</span>
                  <span aria-hidden="true">·</span>
                  <span>English, Telugu &amp; Hindi</span>
                  <span aria-hidden="true">·</span>
                  <span>Hands-Free Voice Enabled</span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  Inclusive AI learning that speaks your{' '}
                  <span className="bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                    language
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  EduBridge AI empowers students in rural and regional-medium communities to
                  understand complex subjects, study directly from PDF notes, practice with
                  self-paced AI quizzes, and dictate questions hands-free with Voice Input.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 text-white text-sm sm:text-base font-semibold rounded-xl shadow-sm hover:from-blue-800 hover:via-indigo-800 hover:to-violet-800 transition-all whitespace-nowrap shrink-0 min-h-[48px]"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onGoToRegister}
                    className="inline-flex items-center gap-2 px-5 py-3.5 bg-white text-slate-800 border border-slate-300 text-sm sm:text-base font-semibold rounded-xl hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 min-h-[48px]"
                  >
                    <span>Create Student Account</span>
                  </button>
                </div>

                <div className="pt-2 grid grid-cols-3 gap-4 border-t border-slate-200/80 max-w-lg">
                  <div>
                    <div className="font-display text-xl font-bold text-blue-700 tabular-nums">
                      3
                    </div>
                    <div className="text-xs text-slate-600">Languages Supported</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-bold text-violet-700 tabular-nums">
                      6
                    </div>
                    <div className="text-xs text-slate-600">AI Study Modules</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-bold text-emerald-700 tabular-nums">
                      100%
                    </div>
                    <div className="text-xs text-slate-600">Free &amp; Accessible</div>
                  </div>
                </div>
              </div>

              {/* Right Project Imagery Gallery */}
              <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-stretch">
                <div className="col-span-12 rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm aspect-[16/9]">
                  {!imgErrors.heroMain ? (
                    <img
                      src="/src/assets/images/hero_edubridge_learning_1795278941760.jpg"
                      alt="Students collaborating at a wooden library desk using textbooks and laptops"
                      referrerPolicy="no-referrer"
                      onError={() => markFailed('heroMain')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-800 font-semibold text-sm p-6">
                      Collaborative AI Study Workspace
                    </div>
                  )}
                </div>

                <div className="col-span-6 rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm aspect-[4/3]">
                  {!imgErrors.heroTablet ? (
                    <img
                      src="/src/assets/images/hero_multilingual_tablet_1795344732686.jpg"
                      alt="Student studying visual biology diagrams on a tablet beside printed textbooks"
                      referrerPolicy="no-referrer"
                      onError={() => markFailed('heroTablet')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-violet-50 text-violet-800 font-semibold text-xs p-4 text-center">
                      Visual Concept Simplifier
                    </div>
                  )}
                </div>

                <div className="col-span-6 rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm aspect-[4/3]">
                  {!imgErrors.heroVoice ? (
                    <img
                      src="/src/assets/images/hero_voice_accessibility_1795344732922.jpg"
                      alt="Student wearing headphones using hands-free voice input with a laptop"
                      referrerPolicy="no-referrer"
                      onError={() => markFailed('heroVoice')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-800 font-semibold text-xs p-4 text-center">
                      Hands-Free Voice Learning
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Colorful Features Showcase */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-semibold text-indigo-700">Complete Learning Suite</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Every tool a student needs, inside one clear workspace
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Sign in once to unlock your personalized dashboard, real-time learning analytics,
              PDF study tools, and multilingual AI guidance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SHOWCASE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 hover:border-slate-300 transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-lg border flex items-center justify-center ${feat.accent}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{feat.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Accessibility & Voice Input Spotlight */}
        <section
          id="accessibility"
          className="bg-gradient-to-r from-indigo-950 via-blue-900 to-slate-900 text-white py-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="text-xs font-semibold text-cyan-300">
                Accessible by Design · Web Speech API
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                Hands-free Voice Input &amp; Read Aloud for learners of all abilities
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Students with physical disabilities or limited typing comfort can speak questions
                directly into the Study Assistant and Concept Simplifier in English, Telugu, or
                Hindi—and listen back to every explanation with one click.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Mic className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                    <span>Voice Input Dictation</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Hands-free speech-to-text built directly into study prompts.
                  </p>
                </div>
                <div className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Volume2 className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                    <span>Audio Read Aloud</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Listen to explanations alongside a high-contrast Large Text mode.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-white/15 aspect-[4/3] bg-slate-800">
              {!imgErrors.voiceSpotlight ? (
                <img
                  src="/src/assets/images/hero_voice_accessibility_1795344732922.jpg"
                  alt="Student smiling with headphones speaking into a laptop for accessible study"
                  referrerPolicy="no-referrer"
                  onError={() => markFailed('voiceSpotlight')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-200 text-sm">
                  Hands-Free Voice Input Support
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Multilingual & Social Impact Section */}
        <section
          id="languages"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12"
        >
          <div id="impact" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
              {!imgErrors.impact ? (
                <img
                  src="/src/assets/images/impact_inclusive_education_1795278943185.jpg"
                  alt="Student solving geometry problems with textbooks and tablet in a community classroom"
                  referrerPolicy="no-referrer"
                  onError={() => markFailed('impact')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-600 text-sm">
                  Inclusive Classroom Learning
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <Globe className="w-4 h-4" aria-hidden="true" />
                <span>UN SDG 4: Quality Education · UN SDG 10: Reduced Inequalities</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
                Built to bridge rural and regional-language classrooms
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                EduBridge AI translates and simplifies complex academic concepts into{' '}
                <strong className="text-slate-900">English</strong>,{' '}
                <strong className="text-slate-900">Telugu (తెలుగు)</strong>, and{' '}
                <strong className="text-slate-900">Hindi (हिन्दी)</strong> while keeping exact
                technical terminology clear so learners thrive in higher education.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-700 text-white text-sm font-semibold rounded-xl hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <span>Get Started Now</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>EduBridge AI · Inclusive, Multilingual AI Learning Companion</span>
          <span>Empowering SDG 4 (Quality Education) &amp; SDG 10 (Reduced Inequalities)</span>
        </div>
      </footer>
    </div>
  );
}
