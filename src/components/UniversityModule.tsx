import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  FileUp,
  Loader2,
  Mic,
  Plus,
  Search,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { speakEnglish } from '../lib/audio';
import type { CefrLevel, MasteryStatus, UniversityCategory, UniversityNote } from '../types';

const CATEGORIES: UniversityCategory[] = [
  'Vocabulario nuevo',
  'Verbos',
  'Gramática',
  'Tiempos verbales',
  'Pronombres',
  'Sustantivos',
  'Adjetivos',
  'Preposiciones',
  'Adverbios',
  'Oraciones',
  'Conversaciones',
  'Ejercicios',
  'Tareas',
  'Exámenes',
  'Apuntes personales',
];

const LEVELS: CefrLevel[] = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function UniversityModule() {
  const {
    universityNotes,
    saveUniversityNote,
    deleteUniversityNote,
    addOrLinkVocabulary,
    slowAudio,
    profile,
    notify,
  } = useStudy();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [filterCycle, setFilterCycle] = useState('todos');
  const [filterCourse, setFilterCourse] = useState('todos');
  const [filterCategory, setFilterCategory] = useState('todos');
  const [search, setSearch] = useState('');

  // Form fields
  const [academicCycle, setAcademicCycle] = useState('Ciclo 1');
  const [course, setCourse] = useState('Inglés I');
  const [unit, setUnit] = useState('Unidad 1');
  const [week, setWeek] = useState('Semana 1');
  const [classDate, setClassDate] = useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('');
  const [classTitle, setClassTitle] = useState('');
  const [professor, setProfessor] = useState('');
  const [category, setCategory] = useState<UniversityCategory>('Vocabulario nuevo');
  const [title, setTitle] = useState('');
  const [explanationEs, setExplanationEs] = useState('');
  const [englishContent, setEnglishContent] = useState('');
  const [translationEs, setTranslationEs] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [examplesText, setExamplesText] = useState('');
  const [difficulty, setDifficulty] = useState<CefrLevel>(profile.cefrLevel || 'A1');
  const [masteryStatus, setMasteryStatus] = useState<MasteryStatus>('nuevo');
  const [inputMethod, setInputMethod] = useState<'escrito' | 'voz' | 'foto'>('escrito');

  // Multimodal capture inside University Notebook
  const [isRecording, setIsRecording] = useState(false);
  const [mediaLoading, setMediaLoading] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const cycles = useMemo(
    () => Array.from(new Set(universityNotes.map((n) => n.academicCycle))).filter(Boolean),
    [universityNotes]
  );
  const courses = useMemo(
    () => Array.from(new Set(universityNotes.map((n) => n.course))).filter(Boolean),
    [universityNotes]
  );

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return universityNotes.filter((n) => {
      if (filterCycle !== 'todos' && n.academicCycle !== filterCycle) return false;
      if (filterCourse !== 'todos' && n.course !== filterCourse) return false;
      if (filterCategory !== 'todos' && n.category !== filterCategory) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.topic.toLowerCase().includes(q) ||
        n.englishContent.toLowerCase().includes(q) ||
        n.translationEs.toLowerCase().includes(q) ||
        n.explanationEs.toLowerCase().includes(q)
      );
    });
  }, [universityNotes, filterCycle, filterCourse, filterCategory, search]);

  const resetForm = () => {
    setEditingId(undefined);
    setTopic('');
    setClassTitle('');
    setTitle('');
    setExplanationEs('');
    setEnglishContent('');
    setTranslationEs('');
    setPronunciation('');
    setExamplesText('');
    setMasteryStatus('nuevo');
    setInputMethod('escrito');
  };

  const openEdit = (note: UniversityNote) => {
    setEditingId(note.id);
    setAcademicCycle(note.academicCycle);
    setCourse(note.course);
    setUnit(note.unit);
    setWeek(note.week);
    setClassDate(note.classDate);
    setTopic(note.topic);
    setClassTitle(note.classTitle);
    setProfessor(note.professor);
    setCategory(note.category);
    setTitle(note.title);
    setExplanationEs(note.explanationEs);
    setEnglishContent(note.englishContent);
    setTranslationEs(note.translationEs);
    setPronunciation(note.pronunciation);
    setExamplesText(note.examples.join('\n'));
    setDifficulty(note.difficulty);
    setMasteryStatus(note.masteryStatus);
    setInputMethod(note.inputMethod);
    setShowForm(true);
  };

  const handleVoiceNote = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          setMediaLoading(true);
          try {
            const res = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
            });
            const data = await res.json();
            if (data.transcript) {
              setEnglishContent((prev) => (prev ? `${prev}\n${data.transcript}` : data.transcript));
              setInputMethod('voz');
              notify('Dictado reconocido. Puedes revisarlo y guardarlo.', 'success');
            }
          } finally {
            setMediaLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      notify('No se pudo acceder al micrófono.', 'error');
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      setMediaLoading(true);
      try {
        const res = await fetch('/api/ocr', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileBase64: base64, mimeType: file.type || 'image/jpeg' }),
        });
        const data = await res.json();
        if (data.rawText) {
          setEnglishContent((prev) => (prev ? `${prev}\n${data.rawText}` : data.rawText));
          setInputMethod('foto');
          notify('Texto extraído del apunte. Revísalo antes de guardar.', 'info');
        }
      } finally {
        setMediaLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAutoAnalyze = async () => {
    if (!englishContent.trim()) return;
    setMediaLoading(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: englishContent.trim(), targetDirection: 'auto' }),
      });
      const data = await res.json();
      const first = data?.items?.[0];
      if (first) {
        if (!title) setTitle(first.english);
        setTranslationEs(
          data.items.map((i: { spanish: string }) => i.spanish).join(' · ')
        );
        setPronunciation(
          data.items.map((i: { simplePronunciation: string }) => i.simplePronunciation.toLowerCase()).join(' · ')
        );
        if (!explanationEs && first.grammarNote) setExplanationEs(first.grammarNote);
        if (!examplesText && first.exampleEn) {
          setExamplesText(`${first.exampleEn} — ${first.exampleEs}`);
        }
      }
    } finally {
      setMediaLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !course.trim()) {
      notify('Ingresa al menos el curso y el título del apunte.', 'error');
      return;
    }
    const saved = await saveUniversityNote({
      id: editingId,
      academicCycle,
      course,
      unit,
      week,
      classDate,
      topic: topic || title,
      classTitle,
      professor,
      category,
      title,
      explanationEs,
      englishContent,
      translationEs,
      pronunciation,
      examples: examplesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      difficulty,
      masteryStatus,
      inputMethod,
    });

    // Link vocabulary automatically without duplication if englishContent is concise
    if (englishContent.trim() && englishContent.trim().length <= 140) {
      await addOrLinkVocabulary({
        english: englishContent.trim(),
        spanish: translationEs.trim() || title.trim(),
        simplePronunciation: pronunciation.trim(),
        exampleEn: saved.examples[0]?.split('—')[0]?.trim() || englishContent.trim(),
        exampleEs: saved.examples[0]?.split('—')[1]?.trim() || translationEs.trim(),
        partOfSpeech: category,
        cefrLevel: difficulty,
        source: 'university',
        linkedNoteId: saved.id,
        contextNotes: `${course} · ${academicCycle} (${topic || title})`,
      });
    }

    notify('Apunte universitario guardado en Mi Universidad.', 'success');
    setShowForm(false);
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Mi Universidad — Cuaderno Académico
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Organiza tus apuntes por ciclo, curso, unidad, semana y tema. Registra vocabulario, gramática, tareas o exámenes escribiendo, dictando o fotografiando.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((s) => !s);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" />
          Nuevo apunte de clase
        </button>
      </div>

      {/* Create / Edit Note Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId ? 'Editar apunte universitario' : 'Registrar nuevo contenido universitario'}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleVoiceNote}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  isRecording
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {isRecording ? 'Detener dictado' : 'Dictar por voz'}
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">
                <Camera className="w-3.5 h-3.5" />
                Escanear foto / PDF
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {mediaLoading && (
            <div className="flex items-center gap-2 text-xs text-sky-600">
              <Loader2 className="w-4 h-4 animate-spin" /> Procesando entrada multimodal...
            </div>
          )}

          {/* Academic Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Ciclo académico</label>
              <input
                value={academicCycle}
                onChange={(e) => setAcademicCycle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Curso</label>
              <input
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Unidad</label>
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Semana</label>
              <input
                value={week}
                onChange={(e) => setWeek(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Fecha de clase</label>
              <input
                type="date"
                value={classDate}
                onChange={(e) => setClassDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Tema</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ej. Present Perfect"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Clase / Sesión</label>
              <input
                value={classTitle}
                onChange={(e) => setClassTitle(e.target.value)}
                placeholder="Ej. Sesión 4"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Profesor (opcional)</label>
              <input
                value={professor}
                onChange={(e) => setProfessor(e.target.value)}
                placeholder="Nombre del docente"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Tipo de contenido</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as UniversityCategory)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Nivel de dificultad</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as CefrLevel)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Estado de dominio</label>
              <select
                value={masteryStatus}
                onChange={(e) => setMasteryStatus(e.target.value as MasteryStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="nuevo">Nuevo</option>
                <option value="en_aprendizaje">En aprendizaje</option>
                <option value="dominado">Dominado</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Título del apunte</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Uso de 'already' y 'yet' en Present Perfect"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-500">Contenido original en inglés</label>
                <button
                  type="button"
                  onClick={handleAutoAnalyze}
                  disabled={!englishContent.trim() || mediaLoading}
                  className="text-xs font-semibold text-sky-600 hover:underline disabled:opacity-40"
                >
                  Completar traducción y pronunciación con IA
                </button>
              </div>
              <textarea
                rows={3}
                value={englishContent}
                onChange={(e) => setEnglishContent(e.target.value)}
                placeholder="Escribe, dicta o escanea el contenido en inglés..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Traducción al español</label>
                <textarea
                  rows={2}
                  value={translationEs}
                  onChange={(e) => setTranslationEs(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Pronunciación sencilla</label>
                <textarea
                  rows={2}
                  value={pronunciation}
                  onChange={(e) => setPronunciation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Explicación en español</label>
              <textarea
                rows={2}
                value={explanationEs}
                onChange={(e) => setExplanationEs(e.target.value)}
                placeholder="Resumen con tus propias palabras o notas del profesor..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Ejemplos (uno por línea, formato: Inglés — Español)
              </label>
              <textarea
                rows={2}
                value={examplesText}
                onChange={(e) => setExamplesText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
            >
              Guardar apunte
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar en mis apuntes..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
          />
        </div>
        <select
          value={filterCycle}
          onChange={(e) => setFilterCycle(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
        >
          <option value="todos">Todos los ciclos</option>
          {cycles.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={filterCourse}
          onChange={(e) => setFilterCourse(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
        >
          <option value="todos">Todos los cursos</option>
          {courses.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
        >
          <option value="todos">Todas las categorías (15)</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Notes List */}
      {filteredNotes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <FileUp className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Tu cuaderno universitario está listo para tus primeras clases
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Registra apuntes por ciclo, curso y semana escribiendo, dictando por micrófono o escaneando fotos de la pizarra y PDFs.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
          >
            Agregar primer apunte
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {note.academicCycle} · {note.course}
                    {note.unit ? ` · ${note.unit}` : ''}
                    {note.week ? ` · ${note.week}` : ''} · {note.classDate} · {note.category} · Nivel {note.difficulty}
                  </p>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {note.title}
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={note.masteryStatus}
                    onChange={(e) =>
                      saveUniversityNote({ ...note, masteryStatus: e.target.value as MasteryStatus })
                    }
                    className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="nuevo">Nuevo</option>
                    <option value="en_aprendizaje">En aprendizaje</option>
                    <option value="dominado">Dominado</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openEdit(note)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteUniversityNote(note.id)}
                    aria-label="Eliminar apunte"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {note.englishContent && (
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-line">
                      {note.englishContent}
                    </p>
                    <button
                      type="button"
                      onClick={() => speakEnglish(note.englishContent, { slow: slowAudio })}
                      className="p-1.5 rounded-md text-sky-600 hover:bg-white dark:hover:bg-slate-700 shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  {note.pronunciation && (
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Pronunciación: {note.pronunciation.toLowerCase()}
                    </p>
                  )}
                  {note.translationEs && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {note.translationEs}
                    </p>
                  )}
                </div>
              )}

              {note.explanationEs && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {note.explanationEs}
                </p>
              )}

              {note.examples.length > 0 && (
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Ejemplos:</p>
                  {note.examples.map((ex, i) => (
                    <p key={i}>• {ex}</p>
                  ))}
                </div>
              )}

              {note.englishContent && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await addOrLinkVocabulary({
                        english: note.englishContent.slice(0, 120),
                        spanish: note.translationEs || note.title,
                        simplePronunciation: note.pronunciation,
                        exampleEn: note.examples[0] || note.englishContent,
                        exampleEs: note.translationEs,
                        partOfSpeech: note.category,
                        cefrLevel: note.difficulty,
                        source: 'university',
                        linkedNoteId: note.id,
                      });
                      notify('Vinculado al sistema de memorización sin duplicados.', 'success');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    Enviar a tarjetas de repaso
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
