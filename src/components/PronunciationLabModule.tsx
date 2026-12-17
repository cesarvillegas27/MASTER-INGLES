import React, { useRef, useState } from 'react';
import { Loader2, Mic, Play, Square, Volume2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { speakEnglish } from '../lib/audio';

interface DrillItem {
  id: string;
  category: string;
  en: string;
  pron: string;
  es: string;
  focusTipEs: string;
}

const DRILLS: DrillItem[] = [
  {
    id: 'p1',
    category: 'Pares mínimos (/θ/ vs /s/)',
    en: 'I think the ship will not sink.',
    pron: 'ái zink da ship uíl not sink',
    es: 'Creo que el barco no se hundirá.',
    focusTipEs: 'Coloca la punta de la lengua suavemente entre los dientes para "think", pero no para "sink".',
  },
  {
    id: 'p2',
    category: 'Vocal corta vs larga (/ɪ/ vs /iː/)',
    en: 'Please put the sheep on the ship.',
    pron: 'plíis put da shiip on da ship',
    es: 'Por favor pon la oveja en el barco.',
    focusTipEs: '"Sheep" alarga la "i" (shiip); "ship" suena más corta y relajada.',
  },
  {
    id: 'p3',
    category: 'Sonido V vs B',
    en: 'Every student has a very good voice.',
    pron: 'év-ri stiú-dent jas a vé-ri gud vóis',
    es: 'Cada estudiante tiene muy buena voz.',
    focusTipEs: 'Para la "v" en very y voice, apoya los dientes superiores sobre el labio inferior.',
  },
  {
    id: 'p4',
    category: 'S inicial sin "e"',
    en: 'She speaks Spanish at school.',
    pron: 'shi spiiks spá-nish at skul',
    es: 'Ella habla español en el colegio.',
    focusTipEs: 'Evita decir "espeak" o "eschool"; empieza directamente con el sonido sssss.',
  },
  {
    id: 'p5',
    category: 'Universidad',
    en: 'Could you explain that grammar rule again, please?',
    pron: 'kud iú ik-spléin dat grá-mar rul a-guén plíis',
    es: '¿Podrías explicar esa regla gramatical otra vez, por favor?',
    focusTipEs: 'Enlaza "could you" suavemente y marca la tónica en spléin.',
  },
  {
    id: 'p6',
    category: 'Trabajo y Entrevista',
    en: 'I have worked on several team projects this year.',
    pron: 'ái jav uérkt on sé-ve-ral tiim pró-yekts dis íer',
    es: 'He trabajado en varios proyectos de equipo este año.',
    focusTipEs: 'En "worked", la terminación -ed suena como una "t" corta: uérkt.',
  },
  {
    id: 'p7',
    category: 'Viajes y Compras',
    en: 'How much does a round-trip ticket cost?',
    pron: 'jáu mach das a ráund-trip tí-ket kost',
    es: '¿Cuánto cuesta un boleto de ida y vuelta?',
    focusTipEs: 'Sube ligeramente la entonación al final si deseas sonar cordial.',
  },
];

export function PronunciationLabModule() {
  const { slowAudio, vocabulary, logStudyActivity, notify } = useStudy();
  const [selectedDrill, setSelectedDrill] = useState<DrillItem>(DRILLS[0]);
  const [customPhrase, setCustomPhrase] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [result, setResult] = useState<{
    transcript: string;
    hasAudio: boolean;
    evaluation: {
      accuracyPercent: number;
      isCorrect: boolean;
      feedbackEs: string;
      wordIssues: Array<{ expectedWord: string; heardWord: string; howToFixEs: string }>;
      tipEs: string;
    } | null;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const targetPhrase = customPhrase.trim() || selectedDrill.en;

  const startRecording = async () => {
    setResult(null);
    setUserAudioUrl(null);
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
        const localUrl = URL.createObjectURL(blob);
        setUserAudioUrl(localUrl);

        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          setAnalyzing(true);
          try {
            const res = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type || 'audio/webm',
                expectedEnglish: targetPhrase,
                languageHint: 'en',
              }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Error al analizar pronunciación.');
            setResult(data);
            await logStudyActivity({ minutes: 2 });
          } catch (err) {
            notify(
              err instanceof Error ? err.message : 'No se pudo evaluar la grabación.',
              'error'
            );
          } finally {
            setAnalyzing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      notify('No se pudo activar el micrófono. Verifica los permisos del navegador.', 'error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Laboratorio de Pronunciación y Shadowing
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Escucha el modelo nativo, graba tu voz con el micrófono y compara tu pronunciación real palabra por palabra.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Practice Deck Selector */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Prácticas guiadas y situaciones reales
          </h3>
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {DRILLS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setCustomPhrase('');
                  setSelectedDrill(d);
                  setResult(null);
                  setUserAudioUrl(null);
                }}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  !customPhrase && selectedDrill.id === d.id
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                  {d.category}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {d.en}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{d.es}</p>
              </button>
            ))}

            {vocabulary.slice(0, 8).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setCustomPhrase(v.exampleEn || v.english);
                  setResult(null);
                  setUserAudioUrl(null);
                }}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  customPhrase === (v.exampleEn || v.english)
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  De tu vocabulario guardado
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {v.exampleEn || v.english}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {v.exampleEs || v.spanish}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Active Recording & Comparison Stage */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Frase objetivo a pronunciar (puedes escribir cualquier frase propia):
            </label>
            <input
              value={customPhrase}
              onChange={(e) => setCustomPhrase(e.target.value)}
              placeholder={selectedDrill.en}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-bold text-slate-900 dark:text-slate-100"
            />
            {!customPhrase && (
              <div className="space-y-1 pt-1">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Guía de lectura: {selectedDrill.pron.toLowerCase()}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Traducción: {selectedDrill.es} · Consejo: {selectedDrill.focusTipEs}
                </p>
              </div>
            )}
          </div>

          {/* Step 1 & 2 Controls */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => speakEnglish(targetPhrase, { slow: false })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4 text-sky-600" />
              1. Escuchar normal
            </button>
            <button
              type="button"
              onClick={() => speakEnglish(targetPhrase, { slow: true })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4 text-emerald-600" />
              Escuchar despacio
            </button>

            {!isRecording ? (
              <button
                type="button"
                disabled={analyzing}
                onClick={startRecording}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Mic className="w-4 h-4" />
                2. Grabar mi pronunciación
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <Square className="w-4 h-4" />
                Detener y evaluar audio real
              </button>
            )}
          </div>

          {analyzing && (
            <div className="flex items-center gap-2 text-sm text-sky-700 dark:text-sky-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Analizando tu grabación real con reconocimiento de voz...
            </div>
          )}

          {userAudioUrl && (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-sky-600" /> Escucha tu grabación para compararla con el modelo:
              </span>
              <audio controls src={userAudioUrl} className="h-8 max-w-[240px]" />
            </div>
          )}

          {result && result.evaluation && (
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {result.hasAudio
                    ? `Precisión detectada: ${Math.round(result.evaluation.accuracyPercent)}%`
                    : 'Sin audio claro detectado'}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    result.evaluation.isCorrect
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {result.evaluation.isCorrect ? 'Pronunciación clara' : 'Requiere práctica'}
                </span>
              </div>

              {result.transcript && (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Lo que se escuchó en tu micrófono:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    "{result.transcript}"
                  </strong>
                </p>
              )}

              <p className="text-sm text-slate-800 dark:text-slate-200">
                {result.evaluation.feedbackEs}
              </p>

              {result.evaluation.wordIssues.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Palabras por mejorar:
                  </p>
                  {result.evaluation.wordIssues.map((w, i) => (
                    <p key={i} className="text-xs text-slate-700 dark:text-slate-300">
                      • Objetivo: <strong>{w.expectedWord}</strong> · Escuchado: "{w.heardWord}" —{' '}
                      {w.howToFixEs}
                    </p>
                  ))}
                </div>
              )}

              <p className="text-xs text-sky-700 dark:text-sky-400">
                Consejo práctico: {result.evaluation.tipEs}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
