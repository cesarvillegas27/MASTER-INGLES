import React, { useState } from 'react';
import { BookmarkPlus, Volume2 } from 'lucide-react';
import { FOUNDATION_SECTIONS } from '../data/foundations';
import { useStudy } from '../context/StudyContext';
import { speakEnglish, speakSequence } from '../lib/audio';

export function FoundationsModule() {
  const { slowAudio, addOrLinkVocabulary, notify } = useStudy();
  const [activeId, setActiveId] = useState(FOUNDATION_SECTIONS[0].id);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);

  const section = FOUNDATION_SECTIONS.find((s) => s.id === activeId) || FOUNDATION_SECTIONS[0];

  const handleSaveCard = async (en: string, pron: string, es: string) => {
    const res = await addOrLinkVocabulary({
      english: en,
      spanish: es,
      simplePronunciation: pron,
      exampleEn: en,
      exampleEs: es,
      partOfSpeech: section.title,
      cefrLevel: 'A1',
      source: 'dictionary',
    });
    notify(
      res.status === 'added'
        ? `"${en}" guardado en tu repaso espaciado.`
        : `"${en}" ya estaba en tu vocabulario.`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Inglés desde cero — Vocabulario visual
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Tarjetas esenciales para principiantes: saludos, alfabeto, números 0 al 100, adjetivos, familia, fechas, lugares y diálogos diarios.
        </p>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
        {FOUNDATION_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => {
              setActiveId(sec.id);
              setActiveLineIdx(-1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              sec.id === activeId
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {sec.title}
          </button>
        ))}
      </div>

      <p className="text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        {section.note}
      </p>

      <div className="space-y-6">
        {section.groups.map((group) => (
          <section key={group.title} className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {group.title}
              </h3>
              {group.mode === 'dialogue' && (
                <button
                  type="button"
                  onClick={() =>
                    speakSequence(
                      group.items.map((i) => i.say || i.en),
                      { slow: slowAudio, onLineStart: setActiveLineIdx }
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Escuchar diálogo completo
                </button>
              )}
            </div>

            <div
              className={`grid gap-3 ${
                group.mode === 'dialogue'
                  ? 'grid-cols-1'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {group.items.map((item, idx) => {
                const isSpeakingLine = group.mode === 'dialogue' && activeLineIdx === idx;
                return (
                  <div
                    key={`${item.en}-${idx}`}
                    className={`p-4 rounded-xl border transition-colors flex items-start justify-between gap-3 bg-white dark:bg-slate-900 ${
                      isSpeakingLine
                        ? 'border-sky-500 ring-1 ring-sky-500'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => speakEnglish(item.say || item.en, { slow: slowAudio })}
                      className="text-left flex-1 space-y-0.5"
                    >
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-sky-600 shrink-0" />
                        <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                          {item.en}
                        </span>
                      </div>
                      {item.pron && (
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 pl-6">
                          {item.pron.toLowerCase()}
                        </p>
                      )}
                      <p className="text-xs text-slate-600 dark:text-slate-400 pl-6">
                        {item.es}
                      </p>
                    </button>

                    <button
                      type="button"
                      title="Guardar en mi vocabulario"
                      onClick={() => handleSaveCard(item.en, item.pron, item.es)}
                      className="p-2 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
