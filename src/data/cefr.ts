import type { CefrLevel } from '../types';

export interface CefrDescriptor {
  level: CefrLevel;
  nameEs: string;
  canDoEs: string;
  equivalences: string;
  vocabTarget: number;
}

export const CEFR_LEVELS: CefrDescriptor[] = [
  {
    level: 'Pre-A1',
    nameEs: 'Inicio (Nivel 0)',
    canDoEs: 'Reconoces el alfabeto, números, saludos y palabras sueltas muy frecuentes.',
    equivalences: 'Inicio absoluto · Base diaria',
    vocabTarget: 150,
  },
  {
    level: 'A1',
    nameEs: 'Acceso',
    canDoEs: 'Entiendes palabras y frases simples sobre ti y tu entorno si te hablan despacio. Escribes mensajes cortos.',
    equivalences: 'Cambridge Starters/Movers · IELTS 2.5 · Duolingo 10-25',
    vocabTarget: 500,
  },
  {
    level: 'A2',
    nameEs: 'Plataforma',
    canDoEs: 'Entiendes frases de uso frecuente (compras, trabajo, universidad). Lees textos cortos y describes tu rutina.',
    equivalences: 'Cambridge KET · IELTS 3.5 · TOEFL 30 · Duolingo 30-55',
    vocabTarget: 1200,
  },
  {
    level: 'B1',
    nameEs: 'Umbral',
    canDoEs: 'Comprendes ideas principales, te desenvuelves en viajes y conectas frases para describir experiencias y metas.',
    equivalences: 'Cambridge PET · IELTS 4.5-5.0 · TOEFL 42-71 · Duolingo 60-85',
    vocabTarget: 2500,
  },
  {
    level: 'B2',
    nameEs: 'Avanzado',
    canDoEs: 'Interactúas con fluidez, argumentas opiniones y entiendes textos académicos o técnicos complejos.',
    equivalences: 'Cambridge FCE · IELTS 5.5-6.5 · TOEFL 72-94 · Duolingo 90-115',
    vocabTarget: 4500,
  },
  {
    level: 'C1',
    nameEs: 'Dominio operativo',
    canDoEs: 'Usas el idioma con flexibilidad y precisión en contextos universitarios, profesionales y exposiciones.',
    equivalences: 'Cambridge CAE · IELTS 7.0-8.0 · TOEFL 95-113 · Duolingo 120-135',
    vocabTarget: 8000,
  },
  {
    level: 'C2',
    nameEs: 'Maestría',
    canDoEs: 'Comprendes prácticamente todo lo que lees u oyes y produces textos fluidos, precisos y sin errores.',
    equivalences: 'Cambridge CPE · IELTS 8.5-9.0 · TOEFL 114-120 · Duolingo 140-160',
    vocabTarget: 12000,
  },
];

export const DAILY_ROUTINE_BLOCKS = [
  { id: 'srs', title: 'Repaso espaciado', minutes: 8, description: 'Tarjetas con recuperación activa', module: 'srs' as const },
  { id: 'vocab', title: 'Palabras nuevas', minutes: 5, description: 'Traductor o Mi Universidad', module: 'translator' as const },
  { id: 'pronunciation', title: 'Escucha y shadowing', minutes: 8, description: 'Audio corto y repetición real', module: 'pronunciation' as const },
  { id: 'grammar', title: 'Gramática y lectura', minutes: 5, description: 'Estructura y ejemplos guiados', module: 'grammar' as const },
  { id: 'tutor', title: 'Escritura y Feynman', minutes: 5, description: 'Explica y corrige con tu profesor', module: 'tutor' as const },
  { id: 'exams', title: 'Evaluación breve', minutes: 5, description: 'Mide tu retención y refuerza fallos', module: 'exams' as const },
];
