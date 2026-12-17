import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Trash2, Volume2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { speakEnglish } from '../lib/audio';
import { formatIntervalLabel, isDueForReview, type ReviewGrade } from '../lib/srs';

export function SpacedRepetitionModule() {
  const { vocabulary, reviewVocabularyItem, deleteVocabularyItem, slowAudio, notify } =
    useStudy();

  const [viewMode, setViewMode] = useState<'session' | 'library'>('session');
  const [recallInput, setRecallInput] = useState('');
  const [revealed, setRevealed] = useState(false);

  const dueQueue = useMemo(() => {
    const due = vocabulary.filter(isDueForReview);
    // Prioritize items with prior mistakes, then newest
    return due.sort((a, b) => (b.mistakeCount || 0) - (a.mistakeCount || 0));
  }, [vocabulary]);

  const currentCard = dueQueue[0] || null;

  const handleGrade = async (grade: ReviewGrade) => {
    if (!currentCard) return;
    await reviewVocabularyItem(currentCard.id, grade);
    setRecallInput('');
    setRevealed(false);
    if (grade === 'wrong') {
      notify('Se reprogramó para hoy mismo para reforzar la memoria.', 'info');
    } else {
      notify('Repaso registrado y próximo intervalo actualizado.', 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Memorización — Active Recall y Repetición Espaciada
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Intenta recordar y escribir el inglés antes de revelar la respuesta. Intervalos adaptativos: hoy, 1 día, 3 días, 7 días, 14 días y 30 días.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setViewMode('session')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
              viewMode === 'session'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sesión de hoy ({dueQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('library')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
              viewMode === 'library'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Mi vocabulario ({vocabulary.length})
          </button>
        </div>
      </div>

      {viewMode === 'session' ? (
        vocabulary.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
            <p className="text-base font-bold text-slate-900 dark:text-slate-100">
              Aún no tienes palabras guardadas para repasar
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Traduce cualquier palabra, guarda tarjetas de Inglés desde cero o registra apuntes en Mi Universidad para llenar automáticamente tu cola diaria de repaso.
            </p>
          </div>
        ) : !currentCard ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
            <Check className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
              ¡Sesión diaria completada!
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Todas tus tarjetas están al día. Los próximos repasos se abrirán automáticamente según tus intervalos programados.
            </p>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                Pendientes hoy: <strong className="font-mono tabular-nums">{dueQueue.length}</strong> ·{' '}
                {currentCard.partOfSpeech} · Nivel {currentCard.cefrLevel}
              </span>
              <span>
                Repeticiones: <strong className="font-mono tabular-nums">{currentCard.srsRepetitions}</strong>
              </span>
            </div>

            {/* Recall Prompt */}
            <div className="text-center space-y-2 py-4">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                ¿Cómo se dice en inglés?
              </p>
              <h3 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">
                {currentCard.spanish}
              </h3>
              {currentCard.contextNotes && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Contexto: {currentCard.contextNotes}
                </p>
              )}
            </div>

            {/* Active Recall Input */}
            <div className="space-y-3">
              <input
                value={recallInput}
                onChange={(e) => setRecallInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !revealed) setRevealed(true);
                }}
                placeholder="Escribe la respuesta en inglés antes de comprobar..."
                className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-center text-base font-medium"
              />

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => {
                    setRevealed(true);
                    void speakEnglish(currentCard.english, { slow: slowAudio });
                  }}
                  className="w-full py-3 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
                >
                  Comprobar respuesta y escuchar audio
                </button>
              ) : (
                <div className="space-y-5 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        {currentCard.english}
                      </p>
                      <button
                        type="button"
                        onClick={() => speakEnglish(currentCard.english, { slow: slowAudio })}
                        className="p-1.5 rounded-md text-sky-600 hover:bg-white dark:hover:bg-slate-700"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    {currentCard.simplePronunciation && (
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        {currentCard.simplePronunciation.toLowerCase()}
                      </p>
                    )}
                    {currentCard.exampleEn && (
                      <div className="pt-2 text-xs text-slate-600 dark:text-slate-400">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {currentCard.exampleEn}
                        </p>
                        <p>{currentCard.exampleEs}</p>
                      </div>
                    )}
                    {recallInput.trim() && (
                      <p className="text-xs pt-1 text-slate-500">
                        Tu intento: <strong>{recallInput}</strong>
                      </p>
                    )}
                  </div>

                  {/* Adaptive Interval Grading */}
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => handleGrade('wrong')}
                      className="py-2.5 px-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 text-xs font-semibold hover:bg-rose-100"
                    >
                      <span className="block">No la recordé</span>
                      <span className="text-[11px] font-normal">Repasar hoy mismo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade('hard')}
                      className="py-2.5 px-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs font-semibold hover:bg-amber-100"
                    >
                      <span className="block">Difícil</span>
                      <span className="text-[11px] font-normal">Reforzar pronto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade('correct')}
                      className="py-2.5 px-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100"
                    >
                      <span className="block">¡La recordé!</span>
                      <span className="text-[11px] font-normal">Avanzar intervalo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      ) : (
        /* Vocabulary Library View */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4 font-semibold">Inglés</th>
                  <th className="py-3 px-4 font-semibold">Español</th>
                  <th className="py-3 px-4 font-semibold">Pronunciación</th>
                  <th className="py-3 px-4 font-semibold">Estado</th>
                  <th className="py-3 px-4 font-semibold">Próximo repaso</th>
                  <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {vocabulary.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">
                      {v.english}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{v.spanish}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {v.simplePronunciation.toLowerCase()}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {v.masteryStatus.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500">
                      {formatIntervalLabel(v.srsIntervalDays)}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => speakEnglish(v.english, { slow: slowAudio })}
                        className="p-1.5 text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                        aria-label={`Escuchar ${v.english}`}
                      >
                        <Volume2 className="w-4 h-4 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewVocabularyItem(v.id, 'wrong')}
                        title="Reiniciar a hoy"
                        className="p-1.5 text-slate-400 hover:text-amber-600 rounded"
                      >
                        <RotateCcw className="w-4 h-4 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteVocabularyItem(v.id)}
                        title="Eliminar"
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
                {vocabulary.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      No hay palabras registradas aún.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
