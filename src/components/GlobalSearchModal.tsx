import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Languages,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { FOUNDATION_SECTIONS } from '../data/foundations';
import { GRAMMAR_TOPICS } from '../data/grammar';
import { speakEnglish } from '../lib/audio';
import type { NavModule } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (mod: NavModule) => void;
  onTranslateQuery: (text: string) => void;
}

interface SearchHit {
  id: string;
  sourceLabel: string;
  targetModule: NavModule;
  title: string;
  subtitle: string;
  pronunciation?: string;
  speakText?: string;
}

function normalizeAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function GlobalSearchModal({ isOpen, onClose, onNavigate, onTranslateQuery }: Props) {
  const { allVerbs, vocabulary, universityNotes, slowAudio } = useStudy();
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<
    'todos' | 'verbs' | 'vocab' | 'notes' | 'foundations' | 'grammar'
  >('todos');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const results = useMemo<SearchHit[]>(() => {
    const q = normalizeAccents(query);
    if (!q) return [];

    const hits: SearchHit[] = [];

    if (filterType === 'todos' || filterType === 'vocab') {
      for (const v of vocabulary) {
        const hay = normalizeAccents(
          `${v.english} ${v.spanish} ${v.simplePronunciation} ${v.exampleEn} ${v.partOfSpeech}`
        );
        if (hay.includes(q)) {
          hits.push({
            id: `voc_${v.id}`,
            sourceLabel: 'Vocabulario guardado',
            targetModule: 'srs',
            title: `${v.english} — ${v.spanish}`,
            subtitle: v.exampleEn ? `${v.exampleEn} · ${v.exampleEs}` : v.partOfSpeech,
            pronunciation: v.simplePronunciation,
            speakText: v.english,
          });
        }
      }
    }

    if (filterType === 'todos' || filterType === 'verbs') {
      for (const v of allVerbs) {
        const hay = normalizeAccents(
          `${v.base} ${v.past} ${v.participle} ${v.gerund} ${v.thirdPerson} ${v.spanish}`
        );
        if (hay.includes(q)) {
          hits.push({
            id: `verb_${v.id}`,
            sourceLabel: v.isRegular ? 'Verbo regular' : 'Verbo irregular',
            targetModule: 'verbs',
            title: `${v.base} · ${v.past} · ${v.participle} — ${v.spanish}`,
            subtitle: `Gerundio: ${v.gerund} · 3ra pers.: ${v.thirdPerson}`,
            pronunciation: v.basePron,
            speakText: `${v.base}. ${v.past}. ${v.participle}.`,
          });
        }
      }
    }

    if (filterType === 'todos' || filterType === 'notes') {
      for (const n of universityNotes) {
        const hay = normalizeAccents(
          `${n.title} ${n.topic} ${n.course} ${n.englishContent} ${n.translationEs} ${n.explanationEs} ${n.category}`
        );
        if (hay.includes(q)) {
          hits.push({
            id: `note_${n.id}`,
            sourceLabel: `Mi Universidad · ${n.course}`,
            targetModule: 'university',
            title: n.title || n.topic,
            subtitle: `${n.category} · ${n.academicCycle}${n.unit ? ` · ${n.unit}` : ''}`,
            pronunciation: n.pronunciation || undefined,
            speakText: n.englishContent || undefined,
          });
        }
      }
    }

    if (filterType === 'todos' || filterType === 'foundations') {
      for (const sec of FOUNDATION_SECTIONS) {
        for (const grp of sec.groups) {
          for (const item of grp.items) {
            const hay = normalizeAccents(`${item.en} ${item.es} ${item.pron} ${sec.title}`);
            if (hay.includes(q)) {
              hits.push({
                id: `fnd_${sec.id}_${item.en}_${item.es}`,
                sourceLabel: `Inglés desde cero · ${sec.title}`,
                targetModule: 'foundations',
                title: `${item.en} — ${item.es}`,
                subtitle: grp.title,
                pronunciation: item.pron,
                speakText: item.say || item.en,
              });
            }
          }
        }
      }
    }

    if (filterType === 'todos' || filterType === 'grammar') {
      for (const g of GRAMMAR_TOPICS) {
        const hay = normalizeAccents(
          `${g.title} ${g.titleEs} ${g.explanationEs} ${g.structure} ${g.formula}`
        );
        if (hay.includes(q)) {
          hits.push({
            id: `gram_${g.id}`,
            sourceLabel: `Gramática · Nivel ${g.level}`,
            targetModule: 'grammar',
            title: `${g.title} (${g.titleEs})`,
            subtitle: g.formula,
            speakText: g.examples[0]?.en,
          });
        }
      }
    }

    return hits.slice(0, 45);
  }, [query, filterType, vocabulary, allVerbs, universityNotes]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center p-4 sm:p-6 pt-12 sm:pt-20"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar palabras, verbos, apuntes universitarios, gramática o frases..."
            className="flex-1 bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm sm:text-base focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador global"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs">
          {(
            [
              { id: 'todos', label: 'Todo' },
              { id: 'vocab', label: 'Vocabulario' },
              { id: 'verbs', label: 'Verbos' },
              { id: 'notes', label: 'Mi Universidad' },
              { id: 'foundations', label: 'Inglés desde cero' },
              { id: 'grammar', label: 'Gramática' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors ${
                filterType === tab.id
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 p-3 space-y-2">
          {!query.trim() ? (
            <div className="py-10 px-4 text-center space-y-3">
              <Sparkles className="w-7 h-7 text-sky-500 mx-auto" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Busca en todo tu sistema de aprendizaje al instante
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Encuentra conjugaciones de más de {allVerbs.length} verbos, tarjetas de vocabulario,
                apuntes de Mi Universidad, reglas gramaticales y lecciones desde cero.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {['beautiful', 'went', 'present simple', 'good morning', 'university'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:border-sky-400"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No se encontraron coincidencias guardadas para <span className="font-semibold">"{query}"</span>.
              </p>
              <button
                type="button"
                onClick={() => {
                  const q = query.trim();
                  onClose();
                  onTranslateQuery(q);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
              >
                <Languages className="w-4 h-4" />
                Traducir "{query.trim()}" con el Traductor Inteligente
              </button>
            </div>
          ) : (
            <>
              {results.map((hit) => (
                <div
                  key={hit.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700 bg-white dark:bg-slate-900 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      {hit.targetModule === 'university' ? (
                        <GraduationCap className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      ) : (
                        <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      )}
                      <span>{hit.sourceLabel}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {hit.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
                      {hit.subtitle}
                    </p>
                    {hit.pronunciation && (
                      <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                        Pronunciación: {hit.pronunciation.toLowerCase()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {hit.speakText && (
                      <button
                        type="button"
                        onClick={() => void speakEnglish(hit.speakText!, { slow: slowAudio })}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/60 whitespace-nowrap"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Escuchar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(hit.targetModule);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Ir
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const q = query.trim();
                    onClose();
                    onTranslateQuery(q);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  <Languages className="w-3.5 h-3.5" />
                  ¿Quieres analizar "{query.trim()}" en el Traductor Inteligente?
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
