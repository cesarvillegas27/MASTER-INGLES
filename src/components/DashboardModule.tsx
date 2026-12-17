import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  GraduationCap,
  Target,
  TrendingUp,
} from 'lucide-react';
import { CEFR_LEVELS, DAILY_ROUTINE_BLOCKS } from '../data/cefr';
import { useStudy } from '../context/StudyContext';
import {
  exportStudyDataToExcel,
  exportStudyDataToPdf,
  exportVocabularyToCsv,
} from '../lib/exportUtils';
import { isDueForReview } from '../lib/srs';
import type { CefrLevel, NavModule } from '../types';

interface Props {
  onNavigate: (mod: NavModule) => void;
}

export function DashboardModule({ onNavigate }: Props) {
  const {
    profile,
    vocabulary,
    verbProgressMap,
    allVerbs,
    universityNotes,
    assessments,
    studyLogs,
    updateProfileSettings,
    notify,
  } = useStudy();

  const [chartRange, setChartRange] = useState<'weekly' | 'monthly'>('weekly');
  const [imgError, setImgError] = useState(false);

  const verbRecords = Object.values(verbProgressMap);
  const verbsStudied = verbRecords.length;
  const verbsMastered = verbRecords.filter((v) => v.masteryStatus === 'dominado').length;
  const vocabMastered = vocabulary.filter((v) => v.masteryStatus === 'dominado').length;
  const dueReviews = vocabulary.filter(isDueForReview).length;

  const avgScore = useMemo(() => {
    if (!assessments.length) return null;
    const sum = assessments.reduce((acc, a) => acc + a.scorePercent, 0);
    return Math.round(sum / assessments.length);
  }, [assessments]);

  const masteryPercent = useMemo(() => {
    const totalTracked = vocabulary.length + verbsStudied + universityNotes.length;
    if (totalTracked === 0) return 0;
    const masteredCount =
      vocabMastered +
      verbsMastered +
      universityNotes.filter((n) => n.masteryStatus === 'dominado').length;
    return Math.round((masteredCount / totalTracked) * 100);
  }, [vocabulary.length, verbsStudied, universityNotes, vocabMastered, verbsMastered]);

  const weakTopics = useMemo(() => {
    const counts: Record<string, number> = {};
    assessments.forEach((a) => {
      a.weakTopics.forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([topic]) => topic);
  }, [assessments]);

  const chartSeries = useMemo(() => {
    const daysCount = chartRange === 'weekly' ? 7 : 30;
    const logByDate = new Map(studyLogs.map((l) => [l.date, l]));
    const items: Array<{ label: string; date: string; minutes: number; itemsCount: number }> = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const log = logByDate.get(iso);
      const label =
        chartRange === 'weekly'
          ? d.toLocaleDateString('es-PE', { weekday: 'short' })
          : d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' });
      items.push({
        label,
        date: iso,
        minutes: log?.minutes || 0,
        itemsCount: (log?.wordsLearned || 0) + (log?.reviewsCompleted || 0),
      });
    }
    return items;
  }, [studyLogs, chartRange]);

  const maxMinutes = Math.max(profile.dailyGoalMinutes || 30, ...chartSeries.map((c) => c.minutes));
  const currentCefr = CEFR_LEVELS.find((c) => c.level === profile.cefrLevel) || CEFR_LEVELS[1];

  const handleLevelChange = async (level: CefrLevel) => {
    await updateProfileSettings({ cefrLevel: level });
    notify(`Nivel objetivo actualizado a ${level}.`, 'success');
  };

  return (
    <div className="space-y-8">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Nivel actual: {currentCefr.level} · {currentCefr.nameEs}
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
              Tu sistema diario para pensar y comunicarte en inglés
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              {currentCefr.canDoEs}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Equivalencias: {currentCefr.equivalences}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('srs')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Iniciar repaso de hoy ({dueReviews} pendientes)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('translator')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Abrir Traductor Inteligente
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] bg-slate-100 dark:bg-slate-800">
          {!imgError ? (
            <img
              src="/src/assets/images/dashboard_study_desk_1797514376739.jpg"
              alt="Cuaderno universitario y tarjetas de estudio ENGLISH MASTER"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-100 to-sky-50 dark:from-slate-800 dark:to-slate-900">
              <GraduationCap className="w-10 h-10 text-sky-600 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                ENGLISH MASTER
              </p>
              <p className="text-xs text-slate-500">Entrenador integral de inglés</p>
            </div>
          )}
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Palabras guardadas</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {vocabulary.length}
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            {vocabMastered} dominadas
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Verbos estudiados</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {verbsStudied}
            <span className="text-sm font-normal text-slate-400">/{allVerbs.length}</span>
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            {verbsMastered} dominados
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Mi Universidad</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {universityNotes.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Apuntes registrados</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Racha diaria</p>
            <Flame className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {profile.streakDays}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Días seguidos</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Dominio global</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {masteryPercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Contenidos consolidados</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Evaluaciones</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {avgScore !== null ? `${avgScore}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {assessments.length} exámenes
          </p>
        </div>
      </section>

      {/* Progress Chart & CEFR Calibration */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-sky-600" />
                Progreso semanal y mensual
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Minutos reales de estudio registrados · Meta diaria: {profile.dailyGoalMinutes} min
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setChartRange('weekly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  chartRange === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Últimos 7 días
              </button>
              <button
                type="button"
                onClick={() => setChartRange('monthly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  chartRange === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Últimos 30 días
              </button>
            </div>
          </div>

          <div className="h-44 flex items-end gap-1.5 pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
            {chartSeries.map((bar) => {
              const pct = Math.max(4, Math.round((bar.minutes / maxMinutes) * 100));
              const metGoal = bar.minutes >= (profile.dailyGoalMinutes || 30);
              return (
                <div
                  key={bar.date}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                  title={`${bar.date}: ${bar.minutes} min · ${bar.itemsCount} actividades`}
                >
                  <div
                    style={{ height: `${bar.minutes === 0 ? 4 : pct}%` }}
                    className={`w-full rounded-t transition-all ${
                      bar.minutes === 0
                        ? 'bg-slate-200 dark:bg-slate-800'
                        : metGoal
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-sky-600 dark:bg-sky-500'
                    }`}
                  />
                  {chartRange === 'weekly' && (
                    <span className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {bar.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Total acumulado: <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{profile.totalMinutesStudied} min</strong>
            </span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" /> En progreso
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" /> Meta cumplida
              </span>
            </div>
          </div>
        </div>

        {/* CEFR Selector + Weak Topics */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Target className="w-5 h-5 text-sky-600" />
              Escala de niveles (MCER / CEFR)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Selecciona tu nivel actual o toma el examen de diagnóstico para calibrarlo.
            </p>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {CEFR_LEVELS.map((c) => {
              const active = c.level === profile.cefrLevel;
              return (
                <button
                  key={c.level}
                  type="button"
                  onClick={() => handleLevelChange(c.level)}
                  className={`py-2 px-1 text-xs font-mono font-semibold rounded-lg border transition-colors ${
                    active
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.level}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Temas pendientes por reforzar
            </h4>
            {weakTopics.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {weakTopics.map((topic) => (
                  <li key={topic} className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-0">
                    <span>{topic}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('tutor')}
                      className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Reforzar con tutor
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Realiza una evaluación diagnóstica para identificar tus áreas de mejora automáticamente.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Daily Routine (30-40 min) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-sky-600" />
              Rutina diaria recomendada (36 min)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Basada en repetición espaciada, recuperación activa, shadowing y método Feynman.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
          >
            Hacer test de nivel ahora
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DAILY_ROUTINE_BLOCKS.map((block, idx) => (
            <button
              key={block.id}
              type="button"
              onClick={() => onNavigate(block.module)}
              className="text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  0{idx + 1}. {block.minutes} min
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {block.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {block.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Export Center */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-600" />
            Exportar repositorio académico y vocabulario
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Descarga tu diccionario personal, apuntes de Mi Universidad y tabla de verbos en formato abierto.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportStudyDataToExcel(vocabulary, universityNotes, allVerbs);
              notify('Archivo Excel (.xlsx) descargado.', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Exportar Excel
          </button>
          <button
            type="button"
            onClick={() => {
              exportVocabularyToCsv(vocabulary);
              notify('Archivo CSV descargado.', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-sky-600" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => {
              exportStudyDataToPdf(vocabulary, universityNotes);
              notify('Archivo PDF descargado.', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4" />
            Exportar PDF
          </button>
        </div>
      </section>
    </div>
  );
}
