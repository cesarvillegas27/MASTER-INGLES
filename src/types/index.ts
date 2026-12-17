export type CefrLevel = 'Pre-A1' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type MasteryStatus = 'nuevo' | 'en_aprendizaje' | 'dominado';
export type NavModule =
  | 'dashboard'
  | 'translator'
  | 'foundations'
  | 'verbs'
  | 'university'
  | 'tutor'
  | 'pronunciation'
  | 'grammar'
  | 'srs'
  | 'exams';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  cefrLevel: CefrLevel;
  dailyGoalMinutes: number;
  streakDays: number;
  lastStudyDate: string;
  themePreference: 'light' | 'dark';
  totalMinutesStudied: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VocabularyEntry {
  id: string;
  ownerId: string;
  english: string;
  normalizedEnglish: string;
  spanish: string;
  simplePronunciation: string;
  ipa?: string;
  exampleEn: string;
  exampleEs: string;
  partOfSpeech: string;
  cefrLevel: CefrLevel;
  source: 'translator' | 'university' | 'dictionary' | 'ocr' | 'tutor';
  masteryStatus: MasteryStatus;
  srsIntervalDays: number;
  srsEaseFactor: number;
  srsRepetitions: number;
  nextReviewAt: string;
  lastResult: 'correct' | 'hard' | 'wrong' | 'none';
  mistakeCount: number;
  linkedNoteIds: string[];
  contextNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type VerbCategoryFilter =
  | 'todos'
  | 'mas_usados'
  | 'basico'
  | 'intermedio'
  | 'avanzado'
  | 'regular'
  | 'irregular'
  | 'academico'
  | 'cotidiano'
  | 'trabajo_tecnologia';

export interface VerbEntry {
  id: string;
  base: string;
  basePron: string;
  past: string;
  pastPron: string;
  participle: string;
  participlePron: string;
  gerund: string;
  gerundPron: string;
  thirdPerson: string;
  thirdPersonPron: string;
  spanish: string;
  isRegular: boolean;
  level: 'basico' | 'intermedio' | 'avanzado';
  tags: Array<'mas_usados' | 'academico' | 'cotidiano' | 'trabajo_tecnologia'>;
  exampleEn: string;
  exampleEs: string;
  isCustom?: boolean;
}

export interface VerbProgressRecord {
  id: string;
  ownerId: string;
  base: string;
  past: string;
  participle: string;
  gerund: string;
  thirdPerson: string;
  spanish: string;
  masteryStatus: MasteryStatus;
  isCustom: boolean;
  practiceCount: number;
  updatedAt?: unknown;
}

export type UniversityCategory =
  | 'Vocabulario nuevo'
  | 'Verbos'
  | 'Gramática'
  | 'Tiempos verbales'
  | 'Pronombres'
  | 'Sustantivos'
  | 'Adjetivos'
  | 'Preposiciones'
  | 'Adverbios'
  | 'Oraciones'
  | 'Conversaciones'
  | 'Ejercicios'
  | 'Tareas'
  | 'Exámenes'
  | 'Apuntes personales';

export interface UniversityNote {
  id: string;
  ownerId: string;
  academicCycle: string;
  course: string;
  unit: string;
  week: string;
  classDate: string;
  topic: string;
  classTitle: string;
  professor: string;
  category: UniversityCategory;
  title: string;
  explanationEs: string;
  englishContent: string;
  translationEs: string;
  pronunciation: string;
  examples: string[];
  difficulty: CefrLevel;
  masteryStatus: MasteryStatus;
  inputMethod: 'escrito' | 'voz' | 'foto';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentResult {
  id: string;
  ownerId: string;
  assessmentType: string;
  cefrLevel: CefrLevel;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  weakTopics: string[];
  durationSeconds: number;
  createdAt?: unknown;
}

export interface StudyLog {
  id: string;
  ownerId: string;
  date: string;
  minutes: number;
  wordsLearned: number;
  reviewsCompleted: number;
  examsCompleted: number;
  updatedAt?: unknown;
}

export interface TranslationItem {
  english: string;
  spanish: string;
  simplePronunciation: string;
  ipa: string;
  exampleEn: string;
  exampleEs: string;
  partOfSpeech: string;
  cefrLevel: CefrLevel;
  grammarNote: string;
  contextMeanings: Array<{
    meaning: string;
    context: string;
    exampleEn: string;
    exampleEs: string;
  }>;
}
