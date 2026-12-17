/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  BookText,
  Brain,
  Gauge,
  GraduationCap,
  Languages,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  Mic,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { DashboardModule } from './components/DashboardModule';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamsModule } from './components/ExamsModule';
import { FoundationsModule } from './components/FoundationsModule';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { GrammarModule } from './components/GrammarModule';
import { PronunciationLabModule } from './components/PronunciationLabModule';
import { SpacedRepetitionModule } from './components/SpacedRepetitionModule';
import { TranslatorModule } from './components/TranslatorModule';
import { TutorModule } from './components/TutorModule';
import { UniversityModule } from './components/UniversityModule';
import { VerbDictionaryModule } from './components/VerbDictionaryModule';
import { StudyProvider, useStudy } from './context/StudyContext';
import type { NavModule } from './types';

interface NavItem {
  id: NavModule;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Panel Principal', shortDesc: 'Progreso y rutina', icon: LayoutDashboard },
  { id: 'translator', label: 'Traductor Inteligente', shortDesc: 'Texto, voz y foto OCR', icon: Languages },
  { id: 'foundations', label: 'Inglés desde cero', shortDesc: 'Bases con audio', icon: Sparkles },
  { id: 'verbs', label: 'Diccionario de Verbos', shortDesc: '210+ verbos y formas', icon: BookText },
  { id: 'university', label: 'Mi Universidad', shortDesc: 'Cuaderno académico', icon: GraduationCap },
  { id: 'tutor', label: 'Profesor Virtual', shortDesc: 'Método Feynman', icon: MessageSquareText },
  { id: 'pronunciation', label: 'Pronunciación', shortDesc: 'Laboratorio de voz', icon: Mic },
  { id: 'grammar', label: 'Gramática', shortDesc: 'Tiempos y reglas', icon: BookOpen },
  { id: 'srs', label: 'Memorización (SRS)', shortDesc: 'Active Recall', icon: Brain },
  { id: 'exams', label: 'Exámenes', shortDesc: 'Evaluación CEFR', icon: Award },
];

function AppShell() {
  const {
    user,
    profile,
    slowAudio,
    setSlowAudio,
    theme,
    toggleTheme,
    loginWithGoogle,
    logout,
    toast,
  } = useStudy();

  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [translatePrefill, setTranslatePrefill] = useState<{ text: string; key: number } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavigate = (mod: NavModule) => {
    setActiveModule(mod);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTranslateFromSearch = (text: string) => {
    setTranslatePrefill({ text, key: Date.now() });
    setActiveModule('translator');
    setMobileMenuOpen(false);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) || NAV_ITEMS[0];

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardModule onNavigate={handleNavigate} />;
      case 'translator':
        return <TranslatorModule prefillQuery={translatePrefill} />;
      case 'foundations':
        return <FoundationsModule />;
      case 'verbs':
        return <VerbDictionaryModule />;
      case 'university':
        return <UniversityModule />;
      case 'tutor':
        return <TutorModule />;
      case 'pronunciation':
        return <PronunciationLabModule />;
      case 'grammar':
        return <GrammarModule />;
      case 'srs':
        return <SpacedRepetitionModule />;
      case 'exams':
        return <ExamsModule />;
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              EM
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                ENGLISH MASTER
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Mi entrenador personal de inglés
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Cerrar menú"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                isActive
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 shrink-0 ${
                  isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm truncate">{item.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-normal">
                  {item.shortDesc}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>Nivel actual</span>
          <span className="font-bold text-slate-900 dark:text-slate-100">{profile.cefrLevel}</span>
        </div>
        {user ? (
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {user.displayName || profile.displayName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              title="Cerrar sesión"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-sky-500 transition-colors whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5" />
            Guardar en la nube con Google
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/60 backdrop-blur-xs flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {currentNav.label}
              </span>
              <span className="hidden sm:inline text-xs text-slate-400">·</span>
              <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate">
                {currentNav.shortDesc}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm text-slate-600 dark:text-slate-300 hover:border-sky-400 whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span className="hidden sm:inline">Buscar</span>
              <kbd className="hidden md:inline text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSlowAudio(!slowAudio)}
              title="Alternar velocidad lenta de pronunciación en inglés"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                slowAudio
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>{slowAudio ? 'Audio lento' : 'Audio normal'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {!user && (
              <button
                type="button"
                onClick={() => void loginWithGoogle()}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Ingresar
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {renderModule()}
        </main>
      </div>

      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
        onTranslateQuery={handleTranslateFromSearch}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
            toast.tone === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : toast.tone === 'error'
                ? 'bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudyProvider>
        <AppShell />
      </StudyProvider>
    </ErrorBoundary>
  );
}
