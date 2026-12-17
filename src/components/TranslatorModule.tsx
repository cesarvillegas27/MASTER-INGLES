import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  Check,
  Copy,
  FileUp,
  GraduationCap,
  Keyboard,
  Loader2,
  Mic,
  Square,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { speakEnglish, speakSequence } from '../lib/audio';
import type { TranslationItem } from '../types';

type InputTab = 'write' | 'speak' | 'photo';

interface OcrDetectedItem {
  text: string;
  category: 'verbo' | 'sustantivo' | 'adjetivo' | 'expresión' | 'oración';
}

interface TranslatorProps {
  prefillQuery?: { text: string; key: number } | null;
}

export function TranslatorModule({ prefillQuery }: TranslatorProps) {
  const { slowAudio, addOrLinkVocabulary, saveUniversityNote, profile, notify } = useStudy();
  const [activeTab, setActiveTab] = useState<InputTab>('write');
  const [direction, setDirection] = useState<'auto' | 'es-to-en' | 'en-to-es'>('auto');
  const [textInput, setTextInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [results, setResults] = useState<TranslationItem[]>([]);
  const [detectedLang, setDetectedLang] = useState<string>('');
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Camera & OCR state (Rule: always show & allow editing OCR text BEFORE translating!)
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ocrImagePreview, setOcrImagePreview] = useState<string | null>(null);
  const [ocrRawText, setOcrRawText] = useState('');
  const [ocrItems, setOcrItems] = useState<OcrDetectedItem[]>([]);
  const [ocrProcessing, setOcrProcessing] = useState(false);

  const runTranslation = async (sourceText: string) => {
    const clean = sourceText.trim();
    if (!clean) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, targetDirection: direction }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al traducir.');
      setResults(Array.isArray(data.items) ? data.items : []);
      setDetectedLang(data.detectedLanguage || 'auto');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo completar la traducción.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (prefillQuery?.text) {
      setActiveTab('write');
      setTextInput(prefillQuery.text);
      void runTranslation(prefillQuery.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillQuery?.key]);

  // Voice Recording via MediaRecorder -> /api/transcribe
  const startRecording = async () => {
    setErrorMsg('');
    setVoiceTranscript('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          setIsLoading(true);
          try {
            const res = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'No se pudo transcribir el audio.');
            if (!data.transcript) {
              setErrorMsg('No se detectó voz clara. Intenta hablar más cerca del micrófono.');
              return;
            }
            setVoiceTranscript(data.transcript);
            setTextInput(data.transcript);
            await runTranslation(data.transcript);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Error al procesar el audio.');
          } finally {
            setIsLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg('No se pudo acceder al micrófono. Revisa los permisos del navegador.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Camera controls
  const startCamera = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setErrorMsg('No se pudo iniciar la cámara. Puedes subir una imagen o PDF desde tu dispositivo.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const processOcrFile = async (base64: string, mimeType: string, previewUrl: string | null) => {
    setOcrImagePreview(previewUrl);
    setOcrProcessing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileBase64: base64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al analizar la imagen o PDF.');
      setOcrRawText(data.rawText || '');
      setOcrItems(Array.isArray(data.detectedItems) ? data.detectedItems : []);
      notify('Texto extraído. Revísalo o corrígelo antes de traducir.', 'info');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo leer el documento.');
    } finally {
      setOcrProcessing(false);
    }
  };

  const capturePhotoFromCamera = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    const base64 = dataUrl.split(',')[1];
    void processOcrFile(base64, 'image/jpeg', dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      const isImage = file.type.startsWith('image/');
      void processOcrFile(base64, file.type || 'image/jpeg', isImage ? dataUrl : null);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveVocab = async (item: TranslationItem) => {
    const res = await addOrLinkVocabulary({
      english: item.english,
      spanish: item.spanish,
      simplePronunciation: item.simplePronunciation,
      ipa: item.ipa,
      exampleEn: item.exampleEn,
      exampleEs: item.exampleEs,
      partOfSpeech: item.partOfSpeech,
      cefrLevel: item.cefrLevel,
      source: activeTab === 'photo' ? 'ocr' : 'translator',
      contextNotes: item.grammarNote,
    });
    setSavedKeys((prev) => ({ ...prev, [item.english]: true }));
    notify(
      res.status === 'added'
        ? `"${item.english}" guardado en tu vocabulario y repaso espaciado.`
        : `"${item.english}" ya existía; se actualizó sin duplicar.`,
      'success'
    );
  };

  const handleSaveToUniversity = async (item: TranslationItem) => {
    await saveUniversityNote({
      academicCycle: 'Ciclo Actual',
      course: 'Inglés Universitario',
      unit: 'Traductor',
      week: 'Semana actual',
      classDate: new Date().toISOString().slice(0, 10),
      topic: item.partOfSpeech || 'Vocabulario',
      classTitle: 'Capturado desde Traductor Inteligente',
      professor: '',
      category: 'Vocabulario nuevo',
      title: item.english,
      explanationEs: item.grammarNote || `Traducción natural: ${item.spanish}`,
      englishContent: item.english,
      translationEs: item.spanish,
      pronunciation: item.simplePronunciation,
      examples: item.exampleEn ? [`${item.exampleEn} — ${item.exampleEs}`] : [],
      difficulty: item.cefrLevel || profile.cefrLevel,
      masteryStatus: 'nuevo',
      inputMethod: activeTab === 'photo' ? 'foto' : activeTab === 'speak' ? 'voz' : 'escrito',
    });
    notify(`"${item.english}" enviado a Mi Universidad.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Traductor Inteligente Multimodal
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Traduce por escritura, voz o fotografía de apuntes. Cada resultado incluye pronunciación legible en español, audio nativo y ejemplos reales.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setActiveTab('write');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'write'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            Escribir
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setActiveTab('speak');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'speak'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            Hablar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('photo')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'photo'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Foto / PDF
          </button>
        </div>
      </div>

      {/* Mode A: Write */}
      {activeTab === 'write' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="translator-input" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Escribe palabras, verbos, preguntas, párrafos o diálogos
            </label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as 'auto' | 'es-to-en' | 'en-to-es')}
              className="text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-slate-800 dark:text-slate-200"
            >
              <option value="auto">Detectar idioma automáticamente</option>
              <option value="es-to-en">Español a Inglés</option>
              <option value="en-to-es">Inglés a Español</option>
            </select>
          </div>

          <textarea
            id="translator-input"
            rows={4}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Ej.: beautiful  /  ¿Dónde está la biblioteca?  /  She have two books (también corrige errores en inglés)"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-600"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Si una palabra tiene varios significados (ej. run, get, book), explicaremos cada contexto.
            </span>
            <button
              type="button"
              disabled={isLoading || !textInput.trim()}
              onClick={() => runTranslation(textInput)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              Traducir y analizar
            </button>
          </div>
        </section>
      )}

      {/* Mode B: Speak */}
      {activeTab === 'speak' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Traductor por voz (Español o Inglés)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Habla en español para traducir al inglés, o en inglés para transcribir, corregir y traducir al español.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {!isRecording ? (
              <button
                type="button"
                disabled={isLoading}
                onClick={startRecording}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Mic className="w-4 h-4" />
                Presionar para hablar
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-4 h-4" />
                Detener grabación y traducir
              </button>
            )}

            {isLoading && (
              <span className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                Transcribiendo audio real...
              </span>
            )}
          </div>

          {voiceTranscript && (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Transcripción reconocida:
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {voiceTranscript}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Mode C: Photo / Gallery / PDF + Editable OCR */}
      {activeTab === 'photo' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Cámara y OCR para apuntes universitarios, libros, pizarras y PDF
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Primero extraemos el texto y clasificamos las palabras. Podrás editar cualquier error antes de traducir o guardar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 whitespace-nowrap shrink-0"
              >
                <Camera className="w-4 h-4" />
                Abrir cámara
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={capturePhotoFromCamera}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 whitespace-nowrap shrink-0"
                >
                  Capturar fotografía
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cancelar cámara
                </button>
              </>
            )}

            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0">
              <FileUp className="w-4 h-4 text-sky-600" />
              Subir imagen o PDF
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {cameraActive && (
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-black max-w-xl">
              <video ref={videoRef} playsInline muted className="w-full max-h-80 object-contain" />
            </div>
          )}

          {ocrProcessing && (
            <div className="flex items-center gap-2 text-sm text-sky-700 dark:text-sky-400 py-3">
              <Loader2 className="w-4 h-4 animate-spin" />
              Extrayendo texto y clasificando palabras del documento...
            </div>
          )}

          {(ocrRawText || ocrImagePreview) && !ocrProcessing && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-200 dark:border-slate-800">
              {ocrImagePreview && (
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold text-slate-500 mb-2">Vista previa capturada</p>
                  <img
                    src={ocrImagePreview}
                    alt="Captura de apuntes para OCR"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 object-contain max-h-64"
                  />
                </div>
              )}
              <div className={`${ocrImagePreview ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Contenido reconocido (edita el texto si necesitas corregir algo antes de traducir)
                  </label>
                  <textarea
                    rows={5}
                    value={ocrRawText}
                    onChange={(e) => setOcrRawText(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                {ocrItems.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Elementos identificados (toca uno para traducirlo individualmente):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {ocrItems.map((it, idx) => (
                        <button
                          key={`${it.text}-${idx}`}
                          type="button"
                          onClick={() => runTranslation(it.text)}
                          className="text-left px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-xs bg-slate-50 dark:bg-slate-800/70"
                        >
                          <span className="font-semibold text-slate-900 dark:text-slate-100">{it.text}</span>
                          <span className="text-slate-500 dark:text-slate-400"> · {it.category}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!ocrRawText.trim() || isLoading}
                  onClick={() => runTranslation(ocrRawText)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  Traducir texto verificado
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Mandatory Translation Result Format */}
      {results.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Resultado educativo ({results.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Idioma detectado: {detectedLang === 'es' ? 'Español' : detectedLang === 'en' ? 'Inglés' : 'Mixto'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  speakSequence(
                    results.map((r) => r.english),
                    { slow: slowAudio }
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5 text-sky-600" />
                Escuchar todo
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(results.map((r) => r.english).join('\n'));
                  notify('Texto en inglés copiado al portapapeles.', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar inglés
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {results.map((item, idx) => {
              const isSaved = Boolean(savedKeys[item.english]);
              return (
                <article
                  key={`${item.english}-${idx}`}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.partOfSpeech} · Nivel {item.cefrLevel} {item.ipa ? `· IPA ${item.ipa}` : ''}
                      </p>
                      <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        {item.english}
                      </h4>
                      <p className="text-base font-medium text-slate-700 dark:text-slate-300">
                        {item.spanish}
                      </p>
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        Pronunciación sencilla: {item.simplePronunciation.toLowerCase()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakEnglish(item.english, { slow: slowAudio })}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap shrink-0"
                      >
                        <Volume2 className="w-4 h-4" />
                        Escuchar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveVocab(item)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isSaved
                            ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30'
                            : 'border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isSaved ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                        {isSaved ? 'Guardado' : 'Guardar vocabulario'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveToUniversity(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <GraduationCap className="w-4 h-4 text-sky-600" />
                        Guardar en Mi Universidad
                      </button>
                    </div>
                  </div>

                  {/* Mandatory Example + Translation */}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Ejemplo en inglés
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.exampleEn}
                        </p>
                        <button
                          type="button"
                          onClick={() => speakEnglish(item.exampleEn, { slow: slowAudio })}
                          aria-label="Escuchar ejemplo"
                          className="p-1.5 rounded-md text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Traducción del ejemplo
                      </p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                        {item.exampleEs}
                      </p>
                    </div>
                  </div>

                  {item.grammarNote && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/70">
                      Nota pedagógica: {item.grammarNote}
                    </p>
                  )}

                  {item.contextMeanings && item.contextMeanings.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70 space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Otros significados según el contexto:
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {item.contextMeanings.map((cm, cIdx) => (
                          <div
                            key={cIdx}
                            className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1"
                          >
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {cm.meaning} <span className="font-normal text-slate-500">({cm.context})</span>
                            </p>
                            <p className="text-slate-700 dark:text-slate-300">{cm.exampleEn}</p>
                            <p className="text-slate-500 dark:text-slate-400">{cm.exampleEs}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
