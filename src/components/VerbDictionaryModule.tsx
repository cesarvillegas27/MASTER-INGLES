import React, { useMemo, useState } from 'react';
import { CheckCircle2, Edit3, Plus, Search, Volume2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { speakEnglish } from '../lib/audio';
import type { MasteryStatus, VerbCategoryFilter, VerbEntry } from '../types';

const FILTERS: Array<{ id: VerbCategoryFilter; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'mas_usados', label: 'Más utilizados' },
  { id: 'basico', label: 'Básicos' },
  { id: 'intermedio', label: 'Intermedios' },
  { id: 'avanzado', label: 'Avanzados' },
  { id: 'regular', label: 'Regulares' },
  { id: 'irregular', label: 'Irregulares' },
  { id: 'academico', label: 'Académicos' },
  { id: 'cotidiano', label: 'Uso cotidiano' },
  { id: 'trabajo_tecnologia', label: 'Trabajo y tecnología' },
];

export function VerbDictionaryModule() {
  const { allVerbs, verbProgressMap, slowAudio, upsertVerbProgress, addOrEditCustomVerb, notify } =
    useStudy();

  const [filter, setFilter] = useState<VerbCategoryFilter>('todos');
  const [search, setSearch] = useState('');
  const [selectedVerb, setSelectedVerb] = useState<VerbEntry | null>(allVerbs[0] || null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [formBase, setFormBase] = useState('');
  const [formPast, setFormPast] = useState('');
  const [formParticiple, setFormParticiple] = useState('');
  const [formGerund, setFormGerund] = useState('');
  const [formThird, setFormThird] = useState('');
  const [formSpanish, setFormSpanish] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allVerbs.filter((v) => {
      if (filter === 'basico' && v.level !== 'basico') return false;
      if (filter === 'intermedio' && v.level !== 'intermedio') return false;
      if (filter === 'avanzado' && v.level !== 'avanzado') return false;
      if (filter === 'regular' && !v.isRegular) return false;
      if (filter === 'irregular' && v.isRegular) return false;
      if (
        (filter === 'mas_usados' ||
          filter === 'academico' ||
          filter === 'cotidiano' ||
          filter === 'trabajo_tecnologia') &&
        !v.tags.includes(filter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        v.base.toLowerCase().includes(q) ||
        v.past.toLowerCase().includes(q) ||
        v.participle.toLowerCase().includes(q) ||
        v.spanish.toLowerCase().includes(q)
      );
    });
  }, [allVerbs, filter, search]);

  const activeVerb = selectedVerb || filtered[0] || null;
  const activeProgress = activeVerb ? verbProgressMap[activeVerb.id] : undefined;

  const openEditVerb = (verb: VerbEntry) => {
    setEditingId(verb.id);
    setFormBase(verb.base);
    setFormPast(verb.past);
    setFormParticiple(verb.participle);
    setFormGerund(verb.gerund);
    setFormThird(verb.thirdPerson);
    setFormSpanish(verb.spanish);
    setFormError('');
    setShowAddForm(true);
  };

  const openNewVerb = () => {
    setEditingId(undefined);
    setFormBase('');
    setFormPast('');
    setFormParticiple('');
    setFormGerund('');
    setFormThird('');
    setFormSpanish('');
    setFormError('');
    setShowAddForm(true);
  };

  const handleSaveCustomVerb = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = [formBase, formPast, formParticiple, formGerund, formThird, formSpanish].map((s) =>
      s.trim()
    );
    if (clean.some((s) => !s)) {
      setFormError('Completa todas las formas verbales y la traducción antes de guardar.');
      return;
    }
    if (!/^[a-zA-Z\s/'-]+$/.test(formBase.trim())) {
      setFormError('La forma base en inglés solo debe contener letras válidas.');
      return;
    }
    await addOrEditCustomVerb({
      id: editingId,
      base: formBase.trim(),
      basePron: formBase.trim().toLowerCase(),
      past: formPast.trim(),
      pastPron: formPast.trim().toLowerCase(),
      participle: formParticiple.trim(),
      participlePron: formParticiple.trim().toLowerCase(),
      gerund: formGerund.trim(),
      gerundPron: formGerund.trim().toLowerCase(),
      thirdPerson: formThird.trim(),
      thirdPersonPron: formThird.trim().toLowerCase(),
      spanish: formSpanish.trim(),
      isRegular: false,
      level: 'intermedio',
      tags: ['academico'],
      exampleEn: `I practice the verb "${formBase.trim()}" today.`,
      exampleEs: `Practico el verbo "${formBase.trim()}" hoy.`,
    });
    setShowAddForm(false);
  };

  const handleMastery = async (verb: VerbEntry, status: MasteryStatus) => {
    await upsertVerbProgress(verb, status, true);
    notify(`Verbo "${verb.base}" marcado como ${status.replace('_', ' ')}.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Diccionario de Verbos ({allVerbs.length} verificados)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Verbos regulares e irregulares con todas sus conjugaciones, pronunciación sencilla en español, ejemplos y audio individual por forma.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewVerb}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" />
          Agregar verbo
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar verbo en inglés o español (ej.: go, went, ir, estudiar...)"
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === f.id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add / Edit Verb Modal Drawer */}
      {showAddForm && (
        <form
          onSubmit={handleSaveCustomVerb}
          className="bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId ? 'Corregir conjugación verbal' : 'Agregar nuevo verbo al diccionario'}
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              value={formBase}
              onChange={(e) => setFormBase(e.target.value)}
              placeholder="Base (ej. go)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <input
              value={formPast}
              onChange={(e) => setFormPast(e.target.value)}
              placeholder="Pasado (ej. went)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <input
              value={formParticiple}
              onChange={(e) => setFormParticiple(e.target.value)}
              placeholder="Participio (ej. gone)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <input
              value={formGerund}
              onChange={(e) => setFormGerund(e.target.value)}
              placeholder="Gerundio (ej. going)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <input
              value={formThird}
              onChange={(e) => setFormThird(e.target.value)}
              placeholder="3ra persona (ej. goes)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <input
              value={formSpanish}
              onChange={(e) => setFormSpanish(e.target.value)}
              placeholder="Español (ej. ir)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
            >
              Validar y guardar
            </button>
          </div>
        </form>
      )}

      {/* Two-Column Interactive Workspace: Verb List + Complete 5-Form Conjugation Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Alphabetical Verb Directory */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
              {filtered.length} verbos encontrados
            </span>
            <span className="text-xs text-slate-500">Orden alfabético</span>
          </div>
          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((verb) => {
              const prog = verbProgressMap[verb.id];
              const isSelected = activeVerb?.id === verb.id;
              return (
                <button
                  key={verb.id}
                  type="button"
                  onClick={() => setSelectedVerb(verb)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-sky-50 dark:bg-sky-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {verb.base}
                      <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                        · {verb.isRegular ? 'Regular' : 'Irregular'}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{verb.spanish}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {prog?.masteryStatus === 'dominado' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                    <span className="text-[11px] font-mono text-slate-500">{verb.level}</span>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="p-6 text-sm text-center text-slate-500">
                No se encontraron verbos con ese filtro.
              </p>
            )}
          </div>
        </div>

        {/* Selected Verb Full Conjugation Table */}
        {activeVerb && (
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeVerb.isRegular ? 'Verbo regular' : 'Verbo irregular'} · Nivel {activeVerb.level}
                </p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {activeVerb.base} — {activeVerb.spanish}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditVerb(activeVerb)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Corregir
                </button>
              </div>
            </div>

            {/* Mandatory 4-Column Conjugation Table with Individual Audio */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2.5 px-3 font-semibold">Forma</th>
                    <th className="py-2.5 px-3 font-semibold">Inglés</th>
                    <th className="py-2.5 px-3 font-semibold">Español</th>
                    <th className="py-2.5 px-3 font-semibold">Pronunciación sencilla</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Audio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[
                    { forma: 'Base', en: activeVerb.base, es: activeVerb.spanish, pron: activeVerb.basePron },
                    { forma: 'Pasado', en: activeVerb.past, es: `pasado de ${activeVerb.spanish}`, pron: activeVerb.pastPron },
                    { forma: 'Participio', en: activeVerb.participle, es: `participio de ${activeVerb.spanish}`, pron: activeVerb.participlePron },
                    { forma: 'Gerundio', en: activeVerb.gerund, es: `gerundio (-ando/-iendo)`, pron: activeVerb.gerundPron },
                    { forma: 'Tercera persona', en: activeVerb.thirdPerson, es: `él/ella ${activeVerb.spanish}`, pron: activeVerb.thirdPersonPron },
                  ].map((row) => (
                    <tr key={row.forma} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {row.forma}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">
                        {row.en}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{row.es}</td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-400">
                        {row.pron.toLowerCase()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => speakEnglish(row.en.replace('/', ','), { slow: slowAudio })}
                          aria-label={`Escuchar ${row.en}`}
                          className="inline-flex items-center justify-center p-1.5 rounded-md text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Example Sentence */}
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Ejemplo en oración
                </p>
                <button
                  type="button"
                  onClick={() => speakEnglish(activeVerb.exampleEn, { slow: slowAudio })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Escuchar oración
                </button>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeVerb.exampleEn}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {activeVerb.exampleEs}
              </p>
            </div>

            {/* Mastery State Tracker */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Estado de dominio ({activeProgress?.practiceCount || 0} prácticas):
              </span>
              <div className="flex items-center gap-1.5">
                {(['nuevo', 'en_aprendizaje', 'dominado'] as MasteryStatus[]).map((st) => {
                  const cur = activeProgress?.masteryStatus || 'nuevo';
                  const active = cur === st;
                  const label =
                    st === 'nuevo' ? 'Nuevo' : st === 'en_aprendizaje' ? 'En aprendizaje' : 'Dominado';
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleMastery(activeVerb, st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
