import {
  BarChart3,
  BookOpen,
  Calculator,
  ClipboardCheck,
  FileText,
  Info,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Type,
  User,
  X,
} from 'lucide-react';
import type { NavSectionId, UserProfile } from '../types/edu.ts';

export interface NavItem {
  id: NavSectionId;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
  activeClass: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'home',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: LayoutDashboard,
    activeClass: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    shortLabel: 'Analytics',
    icon: BarChart3,
    activeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  {
    id: 'study-assistant',
    label: 'Study Assistant',
    shortLabel: 'Study Chat',
    icon: MessageSquare,
    activeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  {
    id: 'problem-solver',
    label: 'Problem Solver',
    shortLabel: 'Solver',
    icon: Calculator,
    activeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    id: 'document-assistant',
    label: 'Document Assistant',
    shortLabel: 'PDF Docs',
    icon: FileText,
    activeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    id: 'concept-simplifier',
    label: 'Concept Simplifier',
    shortLabel: 'Simplifier',
    icon: BookOpen,
    activeClass: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  {
    id: 'quiz-generator',
    label: 'Quiz Generator',
    shortLabel: 'Quizzes',
    icon: ClipboardCheck,
    activeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    id: 'language-support',
    label: 'Language Support',
    shortLabel: 'Languages',
    icon: Languages,
    activeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  {
    id: 'about',
    label: 'About & Impact',
    shortLabel: 'About',
    icon: Info,
    activeClass: 'bg-slate-100 text-slate-900 border-slate-300',
  },
];

export function EduBridgeLogo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="ebGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1D4ED8" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#ebGrad)" />
      <path
        d="M6.5 21.5C9.5 14.5 22.5 14.5 25.5 21.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M9.5 11.5L16 14.2L22.5 11.5V17.5C19.8 18.8 17.6 19.2 16 19.2C14.4 19.2 12.2 18.8 9.5 17.5V11.5Z"
        fill="#FFFFFF"
        fillOpacity="0.22"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M16 14.2V19.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

interface NavbarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  user: UserProfile;
  largeText: boolean;
  onToggleLargeText: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
}

export function Navbar({
  activeSection,
  onSelectSection,
  user,
  largeText,
  onToggleLargeText,
  onLogout,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
}: NavbarProps) {
  const handleSelect = (id: NavSectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Mobile Menu Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenMobile}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 xl:hidden min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleSelect('home')}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-blue-700"
            >
              <EduBridgeLogo />
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900">
                EduBridge AI
              </span>
            </button>
          </div>

          {/* Center: Full Desktop Nav Bar showing Dashboard, Analytics & Every Feature */}
          <nav
            aria-label="Workspace navigation"
            className="hidden xl:flex items-center gap-1 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium border transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                    isActive
                      ? `${item.activeClass} font-semibold`
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Accessibility Text Size, Student Identity, Logout */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleLargeText}
              aria-pressed={largeText}
              title="Toggle larger reading text size"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                largeText
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Type className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{largeText ? 'Large Text: On' : 'Large Text'}</span>
            </button>

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 text-xs text-slate-700 max-w-[160px]">
              <User className="w-3.5 h-3.5 text-indigo-700 shrink-0" aria-hidden="true" />
              <span className="font-semibold truncate">{user.fullName}</span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="fixed inset-y-0 left-0 w-[280px] bg-white border-r border-slate-200 flex flex-col shadow-xl"
          >
            <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <EduBridgeLogo />
                <span className="font-display text-lg font-bold text-slate-900">EduBridge AI</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 text-xs">
              <p className="font-semibold text-slate-900 truncate">{user.fullName}</p>
              <p className="text-slate-500 truncate mt-0.5">
                {user.gradeLevel} · {user.preferredLanguage}
              </p>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap min-h-[44px] ${
                      isActive
                        ? `${item.activeClass} font-semibold`
                        : 'border-transparent text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 min-h-[44px]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
