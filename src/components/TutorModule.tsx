import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Loader2,
  Mic,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { speakEnglish } from '../lib/audio';

interface TutorTurn {
  role: 'user' | 'tutor';
  text: string;
  replyEs?: string;
  replyEn?: string;
  replyEnPron?: string;
  isCorrect?: boolean;
  feynmanStep?: number;
  corrections?: Array<{ original: string; corrected: string; explanationEs: string }>;
  nextPromptHint?: string;
  suggestedVocab?: Array<{
    english: string;
    spanish: string;
    simplePronunciation: string;
    exampleEn: string;
    exampleEs: string;
  }>;
}

const FEYNMAN_TOPICS = [
  'Present Simple y rutinas',
  'Diferencia entre Do y Does',
  'Verbo To Be y presentaciones',
  'Pasado Simple (regulares e irregulares)',
  'Present Perfect vs Past Simple',
  'Preposiciones in, on, at',
  'Verbos modales (can, should, must)',
];

const SCENARIOS = [
  'Presentación en la universidad',
  'Entrevista laboral en tecnología',
  'En un café o restaurante',
  'Viaje en aeropuerto y hotel',
  'Exposición de proyecto académico',
];

export function TutorModule() {
  const { profile, assessments, slowAudio, addOrLinkVocabulary, logStudyActivity, notify } =
    useStudy();

  const [mode, setMode] = useState<'feynman' | 'conversation' | 'writing'>('feynman');
  const [topic, setTopic] = useState(FEYNMAN_TOPICS[0]);
  const [scenario, setScenario] = useState(SCENARIOS[0]);
  const [turns, setTurns] = useState<TutorTurn[]>([
    {
      role: 'tutor',
      feynmanStep: 1,
      replyEs:
        '¡Hola! Soy tu entrenador personal de inglés. Usaremos el método Feynman: te explicaré cada tema de forma sencilla, veremos ejemplos reales y luego te pediré que me lo expliques o respondas con tus propias palabras para reforzar lo que aún no dominas.',
      replyEn: 'What topic would you like to master today?',
      replyEnPron: 'uát tó-pik uud iú láik tu más-ter tu-déi',
      text: '¡Hola! Usaremos el método Feynman paso a paso.',
      nextPromptHint: 'Escribe "Explícame este tema desde cero" o responde en inglés.',
      corrections: [],
      suggestedVocab: [],
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [avatarErr, setAvatarErr] = useState(false);

  // Guided Writing (3-5 lines + CEFR rubric)
  const [writingText, setWritingText] = useState('');
  const [writingPrompt, setWritingPrompt] = useState(
    'Escribe 3 a 5 líneas sobre qué estudiaste hoy en la universidad y qué planeas hacer mañana.'
  );
  const [writingEval, setWritingEval] = useState<{
    estimatedCefr: string;
    scorePercent: number;
    correctedVersion: string;
    correctedPronunciation: string;
    overallFeedbackEs: string;
    mistakes: Array<{ original: string; correction: string; reasonEs: string }>;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const weakTopics = useMemo(() => {
    const set = new Set<string>();
    assessments.forEach((a) => a.weakTopics.forEach((t) => set.add(t)));
    return Array.from(set).slice(0, 6);
  }, [assessments]);

  const sendMessage = async (msgText: string) => {
    const clean = msgText.trim();
    if (!clean || loading) return;
    setInput('');
    const nextTurns: TutorTurn[] = [...turns, { role: 'user', text: clean }];
    setTurns(nextTurns);
    setLoading(true);
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userMessage: clean,
          history: nextTurns.slice(-8).map((t) => ({ role: t.role, text: t.replyEs || t.text })),
          level: profile.cefrLevel,
          mode: mode === 'conversation' ? 'conversation' : 'feynman',
          topic: mode === 'conversation' ? scenario : topic,
          weakTopics,
          slowMode: slowAudio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error del profesor virtual.');
      setTurns((prev) => [
        ...prev,
        {
          role: 'tutor',
          text: data.replyEs,
          replyEs: data.replyEs,
          replyEn: data.replyEn,
          replyEnPron: data.replyEnPron,
          isCorrect: data.isCorrect,
          feynmanStep: data.feynmanStep,
          corrections: data.corrections || [],
          nextPromptHint: data.nextPromptHint,
          suggestedVocab: data.suggestedVocab || [],
        },
      ]);
      await logStudyActivity({ minutes: 2 });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo contactar al profesor.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = async () => {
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
          setLoading(true);
          try {
            const res = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
            });
            const data = await res.json();
            if (data.transcript) {
              setInput(data.transcript);
            } else {
              notify('No se escuchó voz clara.', 'error');
            }
          } finally {
            setLoading(false);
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

  const handleEvaluateWriting = async () => {
    if (!writingText.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/evaluate-writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: writingText.trim(),
          level: profile.cefrLevel,
          promptTopic: writingPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al evaluar escritura.');
      setWritingEval(data);
      await logStudyActivity({ minutes: 3 });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error al corregir tu texto.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Tutor Identity */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {!avatarErr ? (
            <img
              src="/src/assets/images/tutor_professor_avatar_1797514378735.jpg"
              alt="Profesora particular de inglés ENGLISH MASTER"
              referrerPolicy="no-referrer"
              onError={() => setAvatarErr(true)}
              className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-sky-100 dark:bg-sky-900 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-lg shrink-0">
              EM
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Entrenador Personal — Método Feynman
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calibrado a tu nivel {profile.cefrLevel} · Explica en español, corrige errores y refuerza temas débiles.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start md:self-center">
          <button
            type="button"
            onClick={() => setMode('feynman')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
              mode === 'feynman'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Clase Feynman
          </button>
          <button
            type="button"
            onClick={() => setMode('conversation')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
              mode === 'conversation'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Conversación por roles
          </button>
          <button
            type="button"
            onClick={() => setMode('writing')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
              mode === 'writing'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Escritura guiada
          </button>
        </div>
      </div>

      {mode !== 'writing' ? (
        <div className="space-y-4">
          {/* Topic / Scenario Selector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                {mode === 'feynman' ? 'Tema de estudio:' : 'Situación real:'}
              </span>
              <select
                value={mode === 'feynman' ? topic : scenario}
                onChange={(e) =>
                  mode === 'feynman' ? setTopic(e.target.value) : setScenario(e.target.value)
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {(mode === 'feynman' ? FEYNMAN_TOPICS : SCENARIOS).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  mode === 'feynman'
                    ? `Enséñame el tema "${topic}" desde cero usando el método Feynman.`
                    : `Iniciemos una simulación de diálogo en inglés sobre "${scenario}" adecuada a mi nivel.`
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap shrink-0"
            >
              Iniciar nueva lección
            </button>
          </div>

          {/* Dialogue History */}
          <div className="space-y-4">
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-5 border ${
                  turn.role === 'user'
                    ? 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-900 ml-0 md:ml-16'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 mr-0 md:mr-12'
                }`}
              >
                {turn.role === 'user' ? (
                  <p className="text-sm text-slate-900 dark:text-slate-100">{turn.text}</p>
                ) : (
                  <div className="space-y-3">
                    {turn.feynmanStep && (
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        Paso Feynman {turn.feynmanStep}/5
                        {turn.isCorrect === true && ' · Respuesta correcta'}
                        {turn.isCorrect === false && ' · Revisemos este punto'}
                      </p>
                    )}

                    <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      {turn.replyEs}
                    </p>

                    {turn.replyEn && (
                      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {turn.replyEn}
                          </p>
                          <button
                            type="button"
                            onClick={() => speakEnglish(turn.replyEn || '', { slow: slowAudio })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 text-white text-xs font-semibold shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Escuchar
                          </button>
                        </div>
                        {turn.replyEnPron && (
                          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            Pronunciación: {turn.replyEnPron.toLowerCase()}
                          </p>
                        )}
                      </div>
                    )}

                    {turn.corrections && turn.corrections.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          Correcciones explicadas:
                        </p>
                        {turn.corrections.map((c, i) => (
                          <p key={i} className="text-xs text-slate-700 dark:text-slate-300">
                            <span className="line-through text-rose-600">{c.original}</span> →{' '}
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              {c.corrected}
                            </strong>{' '}
                            ({c.explanationEs})
                          </p>
                        ))}
                      </div>
                    )}

                    {turn.suggestedVocab && turn.suggestedVocab.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                        {turn.suggestedVocab.map((sv, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={async () => {
                              await addOrLinkVocabulary({
                                ...sv,
                                partOfSpeech: 'expresión',
                                cefrLevel: profile.cefrLevel,
                                source: 'tutor',
                              });
                              notify(`"${sv.english}" agregado a tu vocabulario.`, 'success');
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs hover:border-sky-500"
                          >
                            <BookmarkPlus className="w-3.5 h-3.5 text-sky-600" />
                            <span className="font-semibold">{sv.english}</span>
                            <span className="text-slate-500">({sv.spanish})</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {turn.nextPromptHint && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Sugerencia: {turn.nextPromptHint}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`p-2.5 rounded-lg border shrink-0 ${
                isRecording
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
              aria-label="Responder con voz"
            >
              {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe tu respuesta, duda o explicación con tus propias palabras..."
              className="flex-1 bg-transparent px-2 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Enviar
            </button>
          </form>
        </div>
      ) : (
        /* Guided Writing Mode */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Diario de escritura guiada (3 a 5 líneas)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Practica producir tus propias ideas en inglés. Recibirás corrección línea por línea y una versión natural.
            </p>
          </div>

          <input
            value={writingPrompt}
            onChange={(e) => setWritingPrompt(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
          />

          <textarea
            rows={5}
            value={writingText}
            onChange={(e) => setWritingText(e.target.value)}
            placeholder="Escribe aquí en inglés (ej.: Today I studied irregular verbs in my university class...)"
            className="w-full px-3.5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />

          <button
            type="button"
            disabled={loading || !writingText.trim()}
            onClick={handleEvaluateWriting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Evaluar escritura con rúbrica CEFR
          </button>

          {writingEval && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Nivel estimado: {writingEval.estimatedCefr} · Puntaje: {writingEval.scorePercent}%
                </p>
                <button
                  type="button"
                  onClick={() => speakEnglish(writingEval.correctedVersion, { slow: slowAudio })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Escuchar versión corregida
                </button>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">{writingEval.overallFeedbackEs}</p>
              <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-1">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  Versión mejorada:
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {writingEval.correctedVersion}
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  Pronunciación: {writingEval.correctedPronunciation.toLowerCase()}
                </p>
              </div>
              {writingEval.mistakes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Detalle de errores corregidos:
                  </p>
                  {writingEval.mistakes.map((m, i) => (
                    <div key={i} className="text-xs p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                      <span className="line-through text-rose-600">{m.original}</span> →{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">{m.correction}</strong>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5">{m.reasonEs}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
