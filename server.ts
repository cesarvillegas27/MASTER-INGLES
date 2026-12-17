import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Simple bounded in-memory LRU cache for TTS WAV clips (reduces latency and API usage)
const ttsCache = new Map<string, string>();
const MAX_TTS_CACHE = 120;

function getApiErrorDetails(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message: "La clave de Gemini API no es válida o no está configurada en Settings > Secrets.",
    };
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Se alcanzó el límite temporal de solicitudes de IA. Intenta nuevamente en unos segundos.",
    };
  }
  return {
    status: 500,
    message: msg || "Error interno al procesar la solicitud con Gemini.",
  };
}

function cleanJsonResponse(raw: string | undefined): string {
  if (!raw) return "{}";
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

const app = express();
app.use(express.json({ limit: "25mb" }));

// 1. Intelligent Translator (Text, Sentences, Paragraphs, Dialogues)
app.post("/api/translate", async (req, res) => {
  try {
    const text = String(req.body?.text || "").trim();
    const targetDirection = String(req.body?.targetDirection || "auto");
    if (!text) {
      res.status(400).json({ error: "Ingresa una palabra, frase o texto para traducir." });
      return;
    }
    if (text.length > 4000) {
      res.status(400).json({ error: "El texto supera el límite de 4000 caracteres por consulta." });
      return;
    }

    const directionInstruction =
      targetDirection === "es-to-en"
        ? "El usuario escribe en español y quiere la traducción al inglés."
        : targetDirection === "en-to-es"
          ? "El usuario escribe en inglés y quiere la traducción y análisis al español."
          : "Detecta automáticamente el idioma de origen (español o inglés).";

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      system_instruction:
        "Eres un profesor experto de inglés para hispanohablantes (niveles Pre-A1 a C2). " +
        "Responde SIEMPRE en JSON válido siguiendo exactamente el esquema pedido. " +
        "REGLA OBLIGATORIA DE PRONUNCIACIÓN: En 'simplePronunciation', escribe cómo suena en inglés usando sílabas fáciles de leer para un hispanohablante, TODO EN MINÚSCULAS (puedes usar tildes para marcar el acento si ayuda, ej. 'Beautiful' -> 'biú-ti-ful', 'How are you?' -> 'jáu ar iú', 'Wednesday' -> 'uéns-dei'). NUNCA uses letras mayúsculas ni únicamente IPA en 'simplePronunciation'. " +
        "Si el usuario escribió en inglés con errores ortográficos o gramaticales, corrígelo en el campo 'english' e indica la corrección en español en 'grammarNote'. " +
        "Si una palabra tiene múltiples significados según el contexto (ej. 'run', 'get', 'bank', 'book'), inclúyelos en 'contextMeanings'.",
      input:
        `${directionInstruction}\n\nAnaliza y traduce línea por línea o por unidades claras el siguiente texto:\n"""\n${text}\n"""`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            detectedLanguage: { type: "string", enum: ["es", "en", "mixed"] },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  english: { type: "string" },
                  spanish: { type: "string" },
                  simplePronunciation: { type: "string" },
                  ipa: { type: "string" },
                  exampleEn: { type: "string" },
                  exampleEs: { type: "string" },
                  partOfSpeech: { type: "string" },
                  cefrLevel: { type: "string", enum: ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"] },
                  grammarNote: { type: "string" },
                  contextMeanings: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        meaning: { type: "string" },
                        context: { type: "string" },
                        exampleEn: { type: "string" },
                        exampleEs: { type: "string" },
                      },
                      required: ["meaning", "context", "exampleEn", "exampleEs"],
                    },
                  },
                },
                required: [
                  "english",
                  "spanish",
                  "simplePronunciation",
                  "ipa",
                  "exampleEn",
                  "exampleEs",
                  "partOfSpeech",
                  "cefrLevel",
                  "grammarNote",
                  "contextMeanings",
                ],
              },
            },
          },
          required: ["detectedLanguage", "items"],
        },
      },
    });

    const parsed = JSON.parse(cleanJsonResponse(interaction.output_text));
    if (Array.isArray(parsed.items)) {
      parsed.items = parsed.items.map((item: { simplePronunciation?: string }) => ({
        ...item,
        simplePronunciation: String(item.simplePronunciation || "").toLowerCase(),
      }));
    }
    res.json(parsed);
  } catch (err) {
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 2. OCR Extraction from Camera Photos, Gallery Images, or PDFs (extract FIRST, user edits before translating)
app.post("/api/ocr", async (req, res) => {
  try {
    const fileBase64 = String(req.body?.fileBase64 || "").trim();
    const mimeType = String(req.body?.mimeType || "image/jpeg").trim();
    if (!fileBase64) {
      res.status(400).json({ error: "No se recibió ninguna imagen o documento PDF." });
      return;
    }

    const isPdf = mimeType === "application/pdf";
    const mediaBlock = isPdf
      ? { type: "document" as const, data: fileBase64, mime_type: "application/pdf" as const }
      : { type: "image" as const, data: fileBase64, mime_type: mimeType as "image/jpeg" | "image/png" | "image/webp" };

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      system_instruction:
        "Eres un sistema OCR académico de alta precisión para apuntes universitarios de inglés, libros, pizarras y diapositivas. " +
        "Extrae fielmente TODO el texto visible sin inventar palabras. Además clasifica las palabras clave y oraciones útiles encontradas.",
      input: [
        mediaBlock,
        {
          type: "text",
          text:
            "Extrae el texto completo del documento o fotografía exactamente como aparece en 'rawText'. " +
            "Además identifica las palabras y expresiones relevantes clasificándolas en 'verbo', 'sustantivo', 'adjetivo', 'expresión' u 'oración' dentro de 'detectedItems'.",
        },
      ],
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            rawText: { type: "string" },
            detectedItems: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  text: { type: "string" },
                  category: {
                    type: "string",
                    enum: ["verbo", "sustantivo", "adjetivo", "expresión", "oración"],
                  },
                },
                required: ["text", "category"],
              },
            },
          },
          required: ["rawText", "detectedItems"],
        },
      },
    });

    const parsed = JSON.parse(cleanJsonResponse(interaction.output_text));
    res.json(parsed);
  } catch (err) {
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 3. Speech-to-Text Transcription & Real Pronunciation Assessment
app.post("/api/transcribe", async (req, res) => {
  try {
    const audioBase64 = String(req.body?.audioBase64 || "").trim();
    const mimeType = String(req.body?.mimeType || "audio/webm").trim();
    const expectedEnglish = String(req.body?.expectedEnglish || "").trim();
    const languageHint = String(req.body?.languageHint || "auto").trim();

    if (!audioBase64) {
      res.status(400).json({ error: "No se detectó audio para analizar." });
      return;
    }

    const transcribeInteraction = await audioAi.interactions.create({
      model: "gemini-3.5-transcribe",
      input: [
        {
          type: "audio",
          data: audioBase64,
          mime_type: mimeType,
        },
        {
          type: "text",
          text:
            languageHint === "es"
              ? "Transcribe exactly what was spoken in Spanish or English. If silent or unintelligible, return empty text."
              : "Transcribe literally what the speaker pronounced in English or Spanish without silently correcting pronunciation mistakes. If silent, return empty.",
        },
      ],
      store: false,
    });

    const transcript = (transcribeInteraction.output_text || "").trim();

    if (!transcript) {
      res.json({
        transcript: "",
        hasAudio: false,
        evaluation: expectedEnglish
          ? {
              accuracyPercent: 0,
              isCorrect: false,
              feedbackEs: "No se detectó voz clara en la grabación. Acércate al micrófono e intenta pronunciar nuevamente.",
              wordIssues: [],
              tipEs: "Asegúrate de hablar después de presionar grabar.",
            }
          : null,
      });
      return;
    }

    let evaluation = null;
    if (expectedEnglish) {
      const evalInteraction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        system_instruction:
          "Eres un evaluador estricto y honesto de pronunciación en inglés para hispanohablantes. " +
          "REGLA CRÍTICA: Nunca digas que la pronunciación fue perfecta si la transcripción real del audio difiere de la frase esperada. " +
          "Compara la transcripción real del hablante con la frase objetivo y explica en español qué sonidos o palabras necesitan mejora.",
        input: `Frase objetivo en inglés: "${expectedEnglish}"\nTranscripción real escuchada del estudiante: "${transcript}"\nEvalúa con honestidad.`,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              accuracyPercent: { type: "number" },
              isCorrect: { type: "boolean" },
              feedbackEs: { type: "string" },
              wordIssues: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    expectedWord: { type: "string" },
                    heardWord: { type: "string" },
                    howToFixEs: { type: "string" },
                  },
                  required: ["expectedWord", "heardWord", "howToFixEs"],
                },
              },
              tipEs: { type: "string" },
            },
            required: ["accuracyPercent", "isCorrect", "feedbackEs", "wordIssues", "tipEs"],
          },
        },
      });
      evaluation = JSON.parse(cleanJsonResponse(evalInteraction.output_text));
    }

    res.json({ transcript, hasAudio: true, evaluation });
  } catch (err) {
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 4. Native English Text-to-Speech via Gemini TTS (WAV output)
app.post("/api/tts", async (req, res) => {
  try {
    const text = String(req.body?.text || "").trim();
    const slow = Boolean(req.body?.slow);
    const voice = String(req.body?.voice || "Kore");
    if (!text) {
      res.status(400).json({ error: "Texto vacío para audio." });
      return;
    }
    const clipped = text.slice(0, 500);
    const cacheKey = `${voice}|${slow ? "slow" : "normal"}|${clipped}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: "audio/wav" });
      return;
    }

    const styleDesc = slow
      ? "Speak slowly, clearly, and distinctly for an English learner"
      : "Speak naturally, clearly, and warmly as an English teacher";

    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: clipped,
          annotations: [
            {
              type: "speech_metadata",
              style: styleDesc,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: "en-US",
            voice,
          },
        ],
      },
      store: false,
    });

    const audioData = interaction.output_audio?.data;
    if (!audioData) {
      res.status(502).json({ error: "El servicio de voz no devolvió audio." });
      return;
    }

    if (ttsCache.size >= MAX_TTS_CACHE) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cacheKey, audioData);

    res.json({ audioBase64: audioData, mimeType: "audio/wav" });
  } catch (err) {
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 5. Personal Virtual English Tutor (Feynman Method + Conversation Roleplay)
app.post("/api/tutor", async (req, res) => {
  try {
    const userMessage = String(req.body?.userMessage || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    const level = String(req.body?.level || "A1");
    const mode = String(req.body?.mode || "feynman");
    const topic = String(req.body?.topic || "Fundamentos del inglés");
    const weakTopics = Array.isArray(req.body?.weakTopics) ? req.body.weakTopics.slice(0, 8) : [];
    const slowMode = Boolean(req.body?.slowMode);

    if (!userMessage) {
      res.status(400).json({ error: "Escribe o dicta un mensaje para tu profesor." });
      return;
    }

    const modePrompt =
      mode === "conversation"
        ? `Modo CONVERSACIÓN REAL (${topic}). Responde en inglés adaptado al nivel ${level}${slowMode ? " con frases muy cortas y claras" : ""}. Si el estudiante comete errores en inglés, explícalos amablemente en español en 'replyEs' y 'corrections' sin cortar el flujo de la charla, y continúa el diálogo haciendo una pregunta relevante en 'replyEn'.`
        : `Modo PROFESOR PARTICULAR (MÉTODO FEYNMAN) sobre "${topic}".
Pasos del método Feynman:
1. Explicar el tema en español sencillo.
2. Mostrar 2-3 ejemplos cotidianos (inglés + pronunciación sencilla + español).
3. Pedir al estudiante que explique con sus propias palabras lo aprendido o responda un ejercicio breve.
4. Detectar errores conceptuales en la respuesta del estudiante y explicar POR QUÉ es correcta o incorrecta.
5. Reforzar y volver a enseñar con claridad si algo no quedó claro antes de avanzar.
No avances demasiado rápido. Adapta todo al nivel ${level}. Temas débiles del alumno a reforzar: ${weakTopics.join(", ") || "ninguno registrado aún"}.`;

    const formattedHistory = history
      .map((h: { role?: string; text?: string }) => `${h.role === "user" ? "Estudiante" : "Profesor"}: ${String(h.text || "")}`)
      .join("\n");

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      system_instruction:
        `Eres el profesor particular personal de ENGLISH MASTER. Hablas en español para explicar y corregir, y en inglés claro para practicar. ` +
        `Siempre incluyes pronunciación sencilla legible para hispanohablantes TODO EN MINÚSCULAS (ej. 'jáu ar iú', 'biú-ti-ful').\n${modePrompt}`,
      input: `${formattedHistory ? `Historial reciente:\n${formattedHistory}\n\n` : ""}Mensaje actual del estudiante: "${userMessage}"`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            replyEs: { type: "string", description: "Explicación pedagógica en español, retroalimentación y corrección." },
            replyEn: { type: "string", description: "Frase o pregunta en inglés para practicar." },
            replyEnPron: { type: "string", description: "Pronunciación sencilla en español de replyEn." },
            isCorrect: { type: "boolean" },
            feynmanStep: { type: "integer", description: "Paso Feynman del 1 al 5" },
            corrections: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  original: { type: "string" },
                  corrected: { type: "string" },
                  explanationEs: { type: "string" },
                },
                required: ["original", "corrected", "explanationEs"],
              },
            },
            nextPromptHint: { type: "string", description: "Sugerencia breve en español de qué responder." },
            suggestedVocab: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  english: { type: "string" },
                  spanish: { type: "string" },
                  simplePronunciation: { type: "string" },
                  exampleEn: { type: "string" },
                  exampleEs: { type: "string" },
                },
                required: ["english", "spanish", "simplePronunciation", "exampleEn", "exampleEs"],
              },
            },
          },
          required: [
            "replyEs",
            "replyEn",
            "replyEnPron",
            "isCorrect",
            "feynmanStep",
            "corrections",
            "nextPromptHint",
            "suggestedVocab",
          ],
        },
      },
    });

    const parsed = JSON.parse(cleanJsonResponse(interaction.output_text));
    if (typeof parsed.replyEnPron === "string") {
      parsed.replyEnPron = parsed.replyEnPron.toLowerCase();
    }
    if (Array.isArray(parsed.suggestedVocab)) {
      parsed.suggestedVocab = parsed.suggestedVocab.map((sv: { simplePronunciation?: string }) => ({
        ...sv,
        simplePronunciation: String(sv.simplePronunciation || "").toLowerCase(),
      }));
    }
    res.json(parsed);
  } catch (err) {
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 6. Generate Adaptive Exam or Practice Questions
app.post("/api/generate-exam", async (req, res) => {
  try {
    const level = String(req.body?.level || "A1");
    const examType = String(req.body?.examType || "mixed");
    const count = Math.min(12, Math.max(4, Number(req.body?.count) || 6));
    const focusTopics = Array.isArray(req.body?.focusTopics) ? req.body.focusTopics.slice(0, 6) : [];

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      system_instruction:
        "Eres un diseñador de evaluaciones académicas de inglés calibradas al Marco Común Europeo (CEFR). " +
        "Crea preguntas claras y sin ambigüedades, con explicaciones pedagógicas en español para cada respuesta.",
      input:
        `Genera un examen de exactamente ${count} preguntas de nivel ${level}, tipo "${examType}". ` +
        `${focusTopics.length ? `Incluye estos temas o palabras del estudiante: ${focusTopics.join(", ")}.` : ""} ` +
        `Varía los formatos entre: 'multiple_choice' (Inglés->Español, Español->Inglés, gramática, verbos), 'fill_blank' (completar oración), 'word_order' (ordenar palabras dadas en words[]), y 'reading' (breve texto de lectura + pregunta).`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  kind: { type: "string", enum: ["multiple_choice", "fill_blank", "word_order", "reading"] },
                  topic: { type: "string" },
                  passage: { type: "string" },
                  promptEs: { type: "string" },
                  promptEn: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  words: { type: "array", items: { type: "string" } },
                  correctAnswer: { type: "string" },
                  explanationEs: { type: "string" },
                  pronunciationHint: { type: "string" },
                },
                required: [
                  "id",
                  "kind",
                  "topic",
                  "promptEs",
                  "correctAnswer",
                  "explanationEs",
                ],
              },
            },
          },
          required: ["title", "questions"],
        },
      },
    });

    const parsed = JSON.parse(cleanJsonResponse(interaction.output_text));
    if (Array.isArray(parsed.questions)) {
      parsed.questions = parsed.questions.map((q: { pronunciationHint?: string }) => ({
        ...q,
        pronunciationHint:
          typeof q.pronunciationHint === "string"
            ? q.pronunciationHint.toLowerCase()
            : q.pronunciationHint,
      }));
    }
    res.json(parsed);
  } catch (err) {
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 7. Evaluate Guided Writing (CEFR Rubric + Corrections)
app.post("/api/evaluate-writing", async (req, res) => {
  try {
    const text = String(req.body?.text || "").trim();
    const level = String(req.body?.level || "A1");
    const promptTopic = String(req.body?.promptTopic || "Escritura libre");
    if (!text) {
      res.status(400).json({ error: "Escribe tu texto en inglés antes de enviarlo a corrección." });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      system_instruction:
        "Eres un evaluador de escritura en inglés según rúbrica CEFR. Evalúa con amabilidad y rigor pedagógico en español. " +
        "Escribe 'correctedPronunciation' completamente en minúsculas para lectura sencilla de un hispanohablante.",
      input: `Nivel objetivo: ${level}. Consigna: "${promptTopic}". Texto del estudiante:\n"""\n${text}\n"""`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            estimatedCefr: { type: "string" },
            scorePercent: { type: "number" },
            correctedVersion: { type: "string" },
            correctedPronunciation: { type: "string" },
            overallFeedbackEs: { type: "string" },
            mistakes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  original: { type: "string" },
                  correction: { type: "string" },
                  reasonEs: { type: "string" },
                },
                required: ["original", "correction", "reasonEs"],
              },
            },
          },
          required: ["estimatedCefr", "scorePercent", "correctedVersion", "correctedPronunciation", "overallFeedbackEs", "mistakes"],
        },
      },
    });

    const parsed = JSON.parse(cleanJsonResponse(interaction.output_text));
    if (typeof parsed.correctedPronunciation === "string") {
      parsed.correctedPronunciation = parsed.correctedPronunciation.toLowerCase();
    }
    res.json(parsed);
  } catch (err) {
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ENGLISH MASTER server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
