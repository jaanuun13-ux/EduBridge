import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AboutImpact } from './components/AboutImpact.tsx';
import { AnalyticsDashboard } from './components/AnalyticsDashboard.tsx';
import { AuthPage } from './components/AuthPage.tsx';
import { ConceptSimplifier } from './components/ConceptSimplifier.tsx';
import { DocumentAssistant } from './components/DocumentAssistant.tsx';
import { HomeDashboard } from './components/HomeDashboard.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { LanguageSupport } from './components/LanguageSupport.tsx';
import { Navbar } from './components/Navbar.tsx';
import { ProblemSolver } from './components/ProblemSolver.tsx';
import { QuizGenerator } from './components/QuizGenerator.tsx';
import { StudyAssistant } from './components/StudyAssistant.tsx';
import type {
  AuthSessionResponse,
  AuthView,
  LearningActivity,
  NavSectionId,
  SupportedLanguage,
  UserProfile,
} from './types/edu.ts';
import {
  deleteUserActivities,
  fetchCurrentUser,
  fetchUserActivities,
  getStoredToken,
  logoutUser,
  recordUserActivity,
  setStoredToken,
  updateUserLanguage,
} from './utils/api.ts';

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authView, setAuthView] = useState<AuthView>('landing');

  const [activeSection, setActiveSection] = useState<NavSectionId>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>('English');
  const [largeText, setLargeText] = useState(false);
  const [activities, setActivities] = useState<LearningActivity[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add('text-scale-large');
    } else {
      root.classList.remove('text-scale-large');
    }
  }, [largeText]);

  // Restore active session on initial load if a token exists
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }

    (async () => {
      try {
        const [{ user: me }, actRes] = await Promise.all([
          fetchCurrentUser(),
          fetchUserActivities(),
        ]);
        setUser(me);
        setPreferredLanguage(me.preferredLanguage || 'English');
        setActivities(actRes.activities || []);
      } catch {
        setStoredToken(null);
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    })();
  }, []);

  const handleAuthSuccess = async (session: AuthSessionResponse) => {
    setStoredToken(session.token);
    setUser(session.user);
    setPreferredLanguage(session.user.preferredLanguage || 'English');
    setActiveSection('home');
    try {
      const actRes = await fetchUserActivities();
      setActivities(actRes.activities || []);
    } catch {
      setActivities([]);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setActivities([]);
    setActiveSection('home');
    setAuthView('landing');
  };

  const handleChangePreferredLanguage = async (lang: SupportedLanguage) => {
    setPreferredLanguage(lang);
    try {
      const res = await updateUserLanguage(lang);
      if (res.user) setUser(res.user);
    } catch {
      // Keep local preference even if offline
    }
  };

  const handleLogActivity = async (entry: Omit<LearningActivity, 'id' | 'timestamp'>) => {
    const optimistic: LearningActivity = {
      ...entry,
      id: `tmp-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setActivities((prev) => [optimistic, ...prev]);

    try {
      const res = await recordUserActivity(entry);
      if (Array.isArray(res.activities)) {
        setActivities(res.activities);
      }
    } catch {
      // Retain optimistic activity in current session
    }
  };

  const handleClearActivities = async () => {
    setActivities([]);
    try {
      await deleteUserActivities();
    } catch {
      // Ignore clear failure
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center gap-3 text-sm text-slate-600">
        <Loader2 className="w-5 h-5 text-blue-700 animate-spin" aria-hidden="true" />
        <span>Loading EduBridge AI...</span>
      </div>
    );
  }

  // Unauthenticated Flow: Public Homepage FIRST -> Sign In / Register
  if (!user) {
    if (authView === 'signin' || authView === 'register') {
      return (
        <AuthPage
          initialMode={authView}
          onAuthSuccess={handleAuthSuccess}
          onBackToHome={() => setAuthView('landing')}
        />
      );
    }

    return (
      <LandingPage
        onGetStarted={() => setAuthView('signin')}
        onGoToRegister={() => setAuthView('register')}
      />
    );
  }

  // Authenticated Workspace with Top Navbar (Dashboard, Analytics, Features, Logout)
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-blue-700 focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      <Navbar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        user={user}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((v) => !v)}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main
        id="main-content"
        className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto"
      >
        {activeSection === 'home' && (
          <HomeDashboard
            user={user}
            onNavigate={setActiveSection}
            activities={activities}
            onClearActivities={handleClearActivities}
            preferredLanguage={preferredLanguage}
            onChangePreferredLanguage={handleChangePreferredLanguage}
          />
        )}

        {activeSection === 'analytics' && (
          <AnalyticsDashboard
            user={user}
            activities={activities}
            onClearActivities={handleClearActivities}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'study-assistant' && (
          <StudyAssistant
            preferredLanguage={preferredLanguage}
            onLogActivity={handleLogActivity}
          />
        )}

        {activeSection === 'problem-solver' && (
          <ProblemSolver
            preferredLanguage={preferredLanguage}
            onLogActivity={handleLogActivity}
          />
        )}

        {activeSection === 'document-assistant' && (
          <DocumentAssistant
            preferredLanguage={preferredLanguage}
            onLogActivity={handleLogActivity}
          />
        )}

        {activeSection === 'concept-simplifier' && (
          <ConceptSimplifier
            preferredLanguage={preferredLanguage}
            onLogActivity={handleLogActivity}
          />
        )}

        {activeSection === 'quiz-generator' && (
          <QuizGenerator
            preferredLanguage={preferredLanguage}
            onLogActivity={handleLogActivity}
          />
        )}

        {activeSection === 'language-support' && (
          <LanguageSupport
            preferredLanguage={preferredLanguage}
            onLogActivity={handleLogActivity}
          />
        )}

        {activeSection === 'about' && <AboutImpact onNavigate={setActiveSection} />}
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>EduBridge AI · Inclusive, Multilingual AI Learning Companion</span>
        <span>Supports SDG 4 (Quality Education) &amp; SDG 10 (Reduced Inequalities)</span>
      </footer>
    </div>
  );
}
