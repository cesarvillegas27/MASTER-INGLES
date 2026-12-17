import React, { useState } from 'react';
import { BookmarkPlus, CheckCircle2, HelpCircle, Volume2 } from 'lucide-react';
import { GRAMMAR_TOPICS } from '../data/grammar';
import { useStudy } from '../context/StudyContext';
import { speakEnglish } from '../lib/audio';

export function GrammarModule() {
  const { slowAudio, saveUniversityNote, logStudyActivity, notify } = useStudy();
  const [selectedId, setSelectedId] = useState(GRAMMAR_TOPICS[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const topic = GRAMMAR_TOPICS.find((g) => g.id === selectedId) || GRAMMAR_TOPICS[0];

  const handleAnswer = async (qIdx: number, optIdx: number) => {
    const key = `${topic.id}-${qIdx}`;
    setAnswers((prev) => ({ ...prev, [key]: optIdx }));
    await logStudyActivity({ minutes: 1 });
  };

  const handleSaveToUniversity = async () => {
    await saveUniversityNote({
      academicCycle: 'Ciclo Actual',
      course: 'Gramática Inglesa',
      unit: topic.title,
      week: 'Referencia',
      classDate: new Date().toISOString().slice(0, 10),
      topic: topic.title,
      classTitle: topic.titleEs,
      professor: '',
      category: 'Tiempos verbales',
      title: `${topic.title} (${topic.titleEs})`,
      explanationEs: `${topic.explanationEs}\nFórmula: ${topic.formula}`,
      englishContent: topic.examples.map((e) => e.en).join('\n'),
      translationEs: topic.examples.map((e) => e.es).join('\n'),
      pronunciation: topic.examples.map((e) => e.pron).join('\n'),
      examples: topic.examples.map((e) => `${e.en} — ${e.es}`),
      difficulty: topic.level,
      masteryStatus: 'en_aprendizaje',
      inputMethod: 'escrito',
    });
    notify(`Regla "${topic.title}" guardada en Mi Universidad.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Gramática y Tiempos Verbales
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Explicaciones claras en español, fórmulas estructurales, ejemplos afirmativos, negativos, preguntas y práctica inmediata.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Topic Index */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {GRAMMAR_TOPICS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedId(g.id)}
              className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 transition-colors ${
                g.id === topic.id
                  ? 'bg-sky-50 dark:bg-sky-950/40'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{g.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{g.titleEs}</p>
              </div>
              <span className="text-xs font-mono text-slate-500">{g.level}</span>
            </button>
          ))}
        </div>

        {/* Selected Topic Detail */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-sky-700 dark:text-sky-400 font-semibold">
                Nivel {topic.level} · {topic.titleEs}
              </p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {topic.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSaveToUniversity}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-4 h-4 text-sky-600" />
              Guardar en Mi Universidad
            </button>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {topic.explanationEs}
          </p>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Estructura y fórmula gramatical
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300">{topic.structure}</p>
            <p className="text-sm font-mono font-bold text-sky-700 dark:text-sky-400 pt-1">
              {topic.formula}
            </p>
          </div>

          {/* Examples */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Ejemplos en contexto
            </h4>
            <div className="space-y-2.5">
              {topic.examples.map((ex, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {ex.type}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{ex.en}</p>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {ex.pron}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{ex.es}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(ex.en, { slow: slowAudio })}
                    className="p-2 rounded-lg text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    aria-label="Escuchar ejemplo"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Practical Exercises */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-sky-600" />
              Ejercicios de comprobación
            </h4>
            {topic.quiz.map((q, qIdx) => {
              const key = `${topic.id}-${qIdx}`;
              const chosen = answers[key];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;
              return (
                <div
                  key={key}
                  className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-3"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {q.prompt}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const picked = chosen === oIdx;
                      const right = oIdx === q.correctIndex;
                      let cls =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200';
                      if (isAnswered && right) {
                        cls =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
                      } else if (isAnswered && picked && !right) {
                        cls =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => handleAnswer(qIdx, oIdx)}
                          className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <p
                      className={`text-xs flex items-start gap-1.5 ${
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{q.explanationEs}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
