import React, { useState } from 'react';
import { Award, CheckCircle2, Loader2, Play, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { speakEnglish } from '../lib/audio';
import type { CefrLevel } from '../types';

interface ExamQuestion {
  id: string;
  kind: 'multiple_choice' | 'fill_blank' | 'word_order' | 'reading';
  topic: string;
  passage?: string;
  promptEs: string;
  promptEn?: string;
  options?: string[];
  words?: string[];
  correctAnswer: string;
  explanationEs: string;
  pronunciationHint?: string;
}

const EXAM_MODES = [
  { id: 'placement', label: 'Test de nivel inicial (CEFR)' },
  { id: 'mixed', label: 'Evaluación integral (Mixta)' },
  { id: 'verbs', label: 'Verbos y conjugaciones' },
  { id: 'grammar', label: 'Gramática y tiempos verbales' },
  { id: 'listening', label: 'Comprensión auditiva' },
  { id: 'reading', label: 'Comprensión de lectura' },
];

export function ExamsModule() {
  const {
    profile,
    vocabulary,
    assessments,
    slowAudio,
    recordAssessment,
    updateProfileSettings,
    notify,
  } = useStudy();

  const [examType, setExamType] = useState('mixed');
  const [questionCount, setQuestionCount] = useState(6);
  const [generating, setGenerating] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);

  const startExam = async () => {
    setGenerating(true);
    setSubmitted(false);
    setUserAnswers({});
    try {
      const focusTopics = vocabulary.slice(0, 6).map((v) => v.english);
      const res = await fetch('/api/generate-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: profile.cefrLevel,
          examType,
          count: questionCount,
          focusTopics,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo generar el examen.');
      setExamTitle(data.title || 'Evaluación de Inglés');
      setQuestions(Array.isArray(data.questions) ? data.questions : []);
      setStartTime(Date.now());
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error al generar evaluación.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const toggleWordInOrder = (qId: string, word: string) => {
    if (submitted) return;
    const current = (userAnswers[qId] || '').split(' ').filter(Boolean);
    const next = current.includes(word)
      ? current.filter((w) => w !== word)
      : [...current, word];
    setUserAnswers((prev) => ({ ...prev, [qId]: next.join(' ') }));
  };

  const evaluateResults = () => {
    let correct = 0;
    const weakSet = new Set<string>();
    questions.forEach((q) => {
      const ans = (userAnswers[q.id] || '').trim().toLowerCase();
      const target = q.correctAnswer.trim().toLowerCase();
      if (ans === target) {
        correct += 1;
      } else {
        weakSet.add(q.topic);
      }
    });
    const total = Math.max(1, questions.length);
    const scorePercent = Math.round((correct / total) * 100);
    return { correct, total, scorePercent, weakTopics: Array.from(weakSet) };
  };

  const handleSubmitExam = async () => {
    setSubmitted(true);
    const { correct, total, scorePercent, weakTopics } = evaluateResults();
    const durationSeconds = Math.max(10, Math.round((Date.now() - startTime) / 1000));

    await recordAssessment({
      assessmentType: examType,
      cefrLevel: profile.cefrLevel,
      scorePercent,
      correctCount: correct,
      totalCount: total,
      weakTopics,
      durationSeconds,
    });

    // If placement test, calibrate CEFR level automatically based on real performance
    if (examType === 'placement') {
      const levels: CefrLevel[] = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
      const idx = levels.indexOf(profile.cefrLevel);
      if (scorePercent >= 85 && idx < levels.length - 1) {
        await updateProfileSettings({ cefrLevel: levels[idx + 1] });
        notify(`¡Excelente resultado! Tu nivel CEFR subió a ${levels[idx + 1]}.`, 'success');
      } else if (scorePercent < 40 && idx > 0) {
        await updateProfileSettings({ cefrLevel: levels[idx - 1] });
        notify(`Nivel calibrado a ${levels[idx - 1]} para reforzar bases.`, 'info');
      }
    }
  };

  const summary = submitted ? evaluateResults() : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Exámenes y Evaluaciones Automáticas
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Evalúa vocabulario, conjugaciones verbales, orden de palabras, lectura y comprensión auditiva con explicación detallada de cada error.
        </p>
      </div>

      {/* Configurator */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Tipo de evaluación
            </label>
            <select
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
            >
              {EXAM_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Preguntas</label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
            >
              <option value={5}>5 preguntas</option>
              <option value={8}>8 preguntas</option>
              <option value={10}>10 preguntas</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={generating}
          onClick={startExam}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {questions.length ? 'Generar nuevo examen' : 'Comenzar evaluación'}
        </button>
      </section>

      {/* Active Exam Paper */}
      {questions.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{examTitle}</h3>
            <span className="text-xs font-mono text-slate-500">Nivel {profile.cefrLevel}</span>
          </div>

          {summary && (
            <div className="bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 rounded-xl p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Award className="w-8 h-8 text-sky-600" />
                  <div>
                    <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      Calificación: {summary.scorePercent}% ({summary.correct}/{summary.total} correctas)
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Resultado guardado en tu historial de progreso.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startExam}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reintentar con nuevas preguntas
                </button>
              </div>
              {summary.weakTopics.length > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Temas recomendados para reforzar: {summary.weakTopics.join(', ')}
                </p>
              )}
            </div>
          )}

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const userAns = userAnswers[q.id] || '';
              const isCorrect =
                submitted && userAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();

              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-500">
                      Pregunta {idx + 1} · {q.topic}
                    </span>
                    {q.promptEn && (
                      <button
                        type="button"
                        onClick={() => speakEnglish(q.promptEn || '', { slow: slowAudio })}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Escuchar audio
                      </button>
                    )}
                  </div>

                  {q.passage && (
                    <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      {q.passage}
                    </div>
                  )}

                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {q.promptEs}
                  </p>
                  {q.promptEn && (
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {q.promptEn}
                    </p>
                  )}

                  {q.kind === 'word_order' && q.words && q.words.length > 0 ? (
                    <div className="space-y-3">
                      <div className="min-h-[42px] p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-semibold">
                        {userAns || 'Haz clic en las palabras en orden...'}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {q.words.map((w, wIdx) => (
                          <button
                            key={`${w}-${wIdx}`}
                            type="button"
                            disabled={submitted}
                            onClick={() => toggleWordInOrder(q.id, w)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : q.options && q.options.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const selected = userAns === opt;
                        const rightOpt =
                          submitted &&
                          opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() => setUserAnswers((p) => ({ ...p, [q.id]: opt }))}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                              submitted && rightOpt
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                                : submitted && selected && !rightOpt
                                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                                  : selected
                                    ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100'
                                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      disabled={submitted}
                      value={userAns}
                      onChange={(e) => setUserAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Escribe tu respuesta..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                    />
                  )}

                  {submitted && (
                    <div
                      className={`p-3 rounded-lg text-xs space-y-1 ${
                        isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                          : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 shrink-0" />
                        )}
                        Respuesta correcta: {q.correctAnswer}
                      </p>
                      <p>{q.explanationEs}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && (
            <button
              type="button"
              onClick={handleSubmitExam}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700"
            >
              Finalizar y calificar evaluación
            </button>
          )}
        </section>
      )}

      {/* Historical Results */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Evolución histórica de evaluaciones ({assessments.length})
        </h3>
        {assessments.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Aquí aparecerán todas tus notas, porcentajes de acierto y temas a reforzar conforme completes exámenes.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {assessments.map((a) => (
              <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {EXAM_MODES.find((m) => m.id === a.assessmentType)?.label || a.assessmentType} · Nivel {a.cefrLevel}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {a.correctCount}/{a.totalCount} correctas
                    {a.weakTopics.length ? ` · Reforzar: ${a.weakTopics.join(', ')}` : ''}
                  </p>
                </div>
                <span className="text-base font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400">
                  {a.scorePercent}%
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
