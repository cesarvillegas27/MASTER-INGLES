import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import { computeNextSrsState, type ReviewGrade } from '../lib/srs';
import { VERBS_200 } from '../data/verbs200';
import type {
  AssessmentResult,
  CefrLevel,
  MasteryStatus,
  StudyLog,
  UniversityNote,
  UserProfile,
  VerbEntry,
  VerbProgressRecord,
  VocabularyEntry,
} from '../types';

const LOCAL_STORAGE_KEY = 'english_master_local_v1';

interface LocalSnapshot {
  profile: UserProfile;
  vocabulary: VocabularyEntry[];
  verbProgress: VerbProgressRecord[];
  universityNotes: UniversityNote[];
  assessments: AssessmentResult[];
  studyLogs: StudyLog[];
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function makeSlugId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function normalizeEnglishKey(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:"'()]/g, '');
}

function defaultProfile(uid = 'local_guest', email = 'invitado@local.app', displayName = 'Estudiante'): UserProfile {
  return {
    uid,
    email,
    displayName,
    cefrLevel: 'A1',
    dailyGoalMinutes: 30,
    streakDays: 1,
    lastStudyDate: todayStr(),
    themePreference: 'light',
    totalMinutesStudied: 0,
  };
}

function loadLocalSnapshot(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        profile: { ...defaultProfile(), ...(parsed.profile || {}) },
        vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary : [],
        verbProgress: Array.isArray(parsed.verbProgress) ? parsed.verbProgress : [],
        universityNotes: Array.isArray(parsed.universityNotes) ? parsed.universityNotes : [],
        assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
        studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
      };
    }
  } catch {
    // Ignore corrupt local state
  }
  return {
    profile: defaultProfile(),
    vocabulary: [],
    verbProgress: [],
    universityNotes: [],
    assessments: [],
    studyLogs: [],
  };
}

interface StudyContextValue {
  user: User | null;
  authReady: boolean;
  isSyncing: boolean;
  profile: UserProfile;
  vocabulary: VocabularyEntry[];
  verbProgressMap: Record<string, VerbProgressRecord>;
  allVerbs: VerbEntry[];
  universityNotes: UniversityNote[];
  assessments: AssessmentResult[];
  studyLogs: StudyLog[];
  slowAudio: boolean;
  setSlowAudio: (v: boolean) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfileSettings: (patch: Partial<Pick<UserProfile, 'displayName' | 'cefrLevel' | 'dailyGoalMinutes' | 'themePreference'>>) => Promise<void>;
  addOrLinkVocabulary: (entry: {
    english: string;
    spanish: string;
    simplePronunciation: string;
    ipa?: string;
    exampleEn: string;
    exampleEs: string;
    partOfSpeech: string;
    cefrLevel?: CefrLevel;
    source: VocabularyEntry['source'];
    linkedNoteId?: string;
    contextNotes?: string;
  }) => Promise<{ status: 'added' | 'linked'; entry: VocabularyEntry }>;
  reviewVocabularyItem: (vocabId: string, grade: ReviewGrade) => Promise<void>;
  deleteVocabularyItem: (vocabId: string) => Promise<void>;
  upsertVerbProgress: (verb: VerbEntry, masteryStatus: MasteryStatus, incrementPractice?: boolean) => Promise<void>;
  addOrEditCustomVerb: (verb: Omit<VerbEntry, 'id'> & { id?: string }) => Promise<void>;
  saveUniversityNote: (note: Omit<UniversityNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<UniversityNote>;
  deleteUniversityNote: (noteId: string) => Promise<void>;
  recordAssessment: (result: Omit<AssessmentResult, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  logStudyActivity: (delta: { minutes?: number; wordsLearned?: number; reviewsCompleted?: number; examsCompleted?: number }) => Promise<void>;
  toast: { text: string; tone: 'info' | 'success' | 'error' } | null;
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [initialLocal] = useState<LocalSnapshot>(() => loadLocalSnapshot());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [vocabulary, setVocabulary] = useState<VocabularyEntry[]>(initialLocal.vocabulary);
  const [verbProgress, setVerbProgress] = useState<VerbProgressRecord[]>(initialLocal.verbProgress);
  const [universityNotes, setUniversityNotes] = useState<UniversityNote[]>(initialLocal.universityNotes);
  const [assessments, setAssessments] = useState<AssessmentResult[]>(initialLocal.assessments);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>(initialLocal.studyLogs);

  const [slowAudio, setSlowAudio] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(initialLocal.profile.themePreference || 'light');
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'success' | 'error' } | null>(null);

  const notify = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Save local snapshot whenever guest data changes
  useEffect(() => {
    if (!user) {
      try {
        const snapshot: LocalSnapshot = {
          profile: { ...profile, themePreference: theme },
          vocabulary,
          verbProgress,
          universityNotes,
          assessments,
          studyLogs,
        };
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [user, profile, theme, vocabulary, verbProgress, universityNotes, assessments, studyLogs]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        setIsSyncing(true);
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const newProf: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || 'usuario@gmail.com',
              displayName: firebaseUser.displayName || 'Estudiante',
              cefrLevel: profile.cefrLevel || 'A1',
              dailyGoalMinutes: profile.dailyGoalMinutes || 30,
              streakDays: profile.streakDays || 1,
              lastStudyDate: todayStr(),
              themePreference: theme,
              totalMinutesStudied: profile.totalMinutesStudied || 0,
            };
            await setDoc(userRef, {
              ...newProf,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setProfile(newProf);
          } else {
            const data = snap.data() as UserProfile;
            setProfile(data);
            if (data.themePreference) setTheme(data.themePreference);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
        } finally {
          setIsSyncing(false);
        }
      }
    });
    return unsub;
  }, []);

  // Firestore real-time subscriptions when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const qVocab = query(
      collection(db, `users/${uid}/vocabulary`),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(400)
    );
    const unsubVocab = onSnapshot(
      qVocab,
      (snap) => {
        setVocabulary(snap.docs.map((d) => d.data() as VocabularyEntry));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/vocabulary`)
    );

    const qVerbs = query(
      collection(db, `users/${uid}/verbProgress`),
      where('ownerId', '==', uid),
      limit(400)
    );
    const unsubVerbs = onSnapshot(
      qVerbs,
      (snap) => {
        setVerbProgress(snap.docs.map((d) => d.data() as VerbProgressRecord));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/verbProgress`)
    );

    const qNotes = query(
      collection(db, `users/${uid}/universityNotes`),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(300)
    );
    const unsubNotes = onSnapshot(
      qNotes,
      (snap) => {
        setUniversityNotes(snap.docs.map((d) => d.data() as UniversityNote));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/universityNotes`)
    );

    const qAssess = query(
      collection(db, `users/${uid}/assessments`),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unsubAssess = onSnapshot(
      qAssess,
      (snap) => {
        setAssessments(snap.docs.map((d) => d.data() as AssessmentResult));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/assessments`)
    );

    const qLogs = query(
      collection(db, `users/${uid}/studyLogs`),
      where('ownerId', '==', uid),
      limit(90)
    );
    const unsubLogs = onSnapshot(
      qLogs,
      (snap) => {
        setStudyLogs(snap.docs.map((d) => d.data() as StudyLog));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/studyLogs`)
    );

    return () => {
      unsubVocab();
      unsubVerbs();
      unsubNotes();
      unsubAssess();
      unsubLogs();
    };
  }, [authReady, user]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithGoogle();
      notify('Sesión iniciada con Google. Tus datos se sincronizan en la nube.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión.';
      notify(msg, 'error');
    }
  }, [notify]);

  const logout = useCallback(async () => {
    await signOutUser();
    notify('Sesión cerrada correctamente.', 'info');
  }, [notify]);

  const updateProfileSettings = useCallback(
    async (
      patch: Partial<
        Pick<UserProfile, 'displayName' | 'cefrLevel' | 'dailyGoalMinutes' | 'themePreference'>
      >
    ) => {
      const next = { ...profile, ...patch };
      setProfile(next);
      if (patch.themePreference) setTheme(patch.themePreference);

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, path), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [profile, user]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    void updateProfileSettings({ themePreference: nextTheme });
  }, [theme, updateProfileSettings]);

  const logStudyActivity = useCallback(
    async (delta: {
      minutes?: number;
      wordsLearned?: number;
      reviewsCompleted?: number;
      examsCompleted?: number;
    }) => {
      const dateId = todayStr();
      const uid = user?.uid || 'local_guest';
      const existing = studyLogs.find((l) => l.id === dateId);
      const nextLog: StudyLog = {
        id: dateId,
        ownerId: uid,
        date: dateId,
        minutes: Math.min(1440, (existing?.minutes || 0) + (delta.minutes || 0)),
        wordsLearned: Math.min(5000, (existing?.wordsLearned || 0) + (delta.wordsLearned || 0)),
        reviewsCompleted: Math.min(
          5000,
          (existing?.reviewsCompleted || 0) + (delta.reviewsCompleted || 0)
        ),
        examsCompleted: Math.min(500, (existing?.examsCompleted || 0) + (delta.examsCompleted || 0)),
      };

      setStudyLogs((prev) => {
        const others = prev.filter((l) => l.id !== dateId);
        return [nextLog, ...others];
      });

      if (user) {
        const path = `users/${user.uid}/studyLogs/${dateId}`;
        try {
          if (existing) {
            await updateDoc(doc(db, path), {
              minutes: nextLog.minutes,
              wordsLearned: nextLog.wordsLearned,
              reviewsCompleted: nextLog.reviewsCompleted,
              examsCompleted: nextLog.examsCompleted,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, path), {
              ...nextLog,
              updatedAt: serverTimestamp(),
            });
          }
          // Update streak & total minutes cleanly in separate action branch
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yStr = yesterday.toISOString().slice(0, 10);
          const newStreak =
            profile.lastStudyDate === dateId
              ? Math.max(1, profile.streakDays)
              : profile.lastStudyDate === yStr
                ? profile.streakDays + 1
                : 1;
          const addedMins = delta.minutes || 0;
          if (addedMins > 0 || profile.lastStudyDate !== dateId) {
            await updateDoc(doc(db, `users/${user.uid}`), {
              streakDays: newStreak,
              lastStudyDate: dateId,
              totalMinutesStudied: profile.totalMinutesStudied + addedMins,
              updatedAt: serverTimestamp(),
            });
            setProfile((p) => ({
              ...p,
              streakDays: newStreak,
              lastStudyDate: dateId,
              totalMinutesStudied: p.totalMinutesStudied + addedMins,
            }));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [user, studyLogs, profile]
  );

  const addOrLinkVocabulary = useCallback(
    async (input: {
      english: string;
      spanish: string;
      simplePronunciation: string;
      ipa?: string;
      exampleEn: string;
      exampleEs: string;
      partOfSpeech: string;
      cefrLevel?: CefrLevel;
      source: VocabularyEntry['source'];
      linkedNoteId?: string;
      contextNotes?: string;
    }): Promise<{ status: 'added' | 'linked'; entry: VocabularyEntry }> => {
      const uid = user?.uid || 'local_guest';
      const normalized = normalizeEnglishKey(input.english);
      const existing = vocabulary.find((v) => v.normalizedEnglish === normalized);

      if (existing) {
        const mergedLinks = input.linkedNoteId
          ? Array.from(new Set([...existing.linkedNoteIds, input.linkedNoteId])).slice(0, 20)
          : existing.linkedNoteIds;
        const updated: VocabularyEntry = {
          ...existing,
          spanish: existing.spanish || input.spanish.slice(0, 600),
          simplePronunciation: (existing.simplePronunciation || input.simplePronunciation).toLowerCase().slice(0, 500),
          linkedNoteIds: mergedLinks,
          contextNotes: input.contextNotes
            ? `${existing.contextNotes ? existing.contextNotes + ' · ' : ''}${input.contextNotes}`.slice(0, 1000)
            : existing.contextNotes,
        };

        if (user) {
          const path = `users/${uid}/vocabulary/${existing.id}`;
          try {
            await updateDoc(doc(db, path), {
              spanish: updated.spanish,
              simplePronunciation: updated.simplePronunciation,
              ipa: updated.ipa || '',
              exampleEn: updated.exampleEn,
              exampleEs: updated.exampleEs,
              partOfSpeech: updated.partOfSpeech,
              cefrLevel: updated.cefrLevel,
              linkedNoteIds: updated.linkedNoteIds,
              contextNotes: updated.contextNotes || '',
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, path);
          }
        } else {
          setVocabulary((prev) => prev.map((v) => (v.id === existing.id ? updated : v)));
        }
        return { status: 'linked', entry: updated };
      }

      const id = makeSlugId('voc');
      const newEntry: VocabularyEntry = {
        id,
        ownerId: uid,
        english: input.english.trim().slice(0, 400),
        normalizedEnglish: normalized.slice(0, 400) || id,
        spanish: input.spanish.trim().slice(0, 600),
        simplePronunciation: input.simplePronunciation.trim().toLowerCase().slice(0, 500),
        ipa: (input.ipa || '').slice(0, 200),
        exampleEn: (input.exampleEn || '').slice(0, 600),
        exampleEs: (input.exampleEs || '').slice(0, 600),
        partOfSpeech: (input.partOfSpeech || 'expresión').slice(0, 60),
        cefrLevel: input.cefrLevel || profile.cefrLevel || 'A1',
        source: input.source,
        masteryStatus: 'nuevo',
        srsIntervalDays: 0,
        srsEaseFactor: 2.5,
        srsRepetitions: 0,
        nextReviewAt: new Date().toISOString(),
        lastResult: 'none',
        mistakeCount: 0,
        linkedNoteIds: input.linkedNoteId ? [input.linkedNoteId] : [],
        contextNotes: (input.contextNotes || '').slice(0, 1000),
      };

      if (user) {
        const path = `users/${uid}/vocabulary/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...newEntry,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setVocabulary((prev) => [newEntry, ...prev]);
      }

      await logStudyActivity({ wordsLearned: 1, minutes: 1 });
      return { status: 'added', entry: newEntry };
    },
    [user, vocabulary, profile.cefrLevel, logStudyActivity]
  );

  const reviewVocabularyItem = useCallback(
    async (vocabId: string, grade: ReviewGrade) => {
      const target = vocabulary.find((v) => v.id === vocabId);
      if (!target) return;
      const nextSrs = computeNextSrsState(target, grade);
      const updated = { ...target, ...nextSrs };

      if (user) {
        const path = `users/${user.uid}/vocabulary/${vocabId}`;
        try {
          await updateDoc(doc(db, path), {
            ...nextSrs,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setVocabulary((prev) => prev.map((v) => (v.id === vocabId ? updated : v)));
      }
      await logStudyActivity({ reviewsCompleted: 1, minutes: 1 });
    },
    [user, vocabulary, logStudyActivity]
  );

  const deleteVocabularyItem = useCallback(
    async (vocabId: string) => {
      if (user) {
        const path = `users/${user.uid}/vocabulary/${vocabId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setVocabulary((prev) => prev.filter((v) => v.id !== vocabId));
      }
    },
    [user]
  );

  const verbProgressMap = useMemo(() => {
    const map: Record<string, VerbProgressRecord> = {};
    for (const r of verbProgress) map[r.id] = r;
    return map;
  }, [verbProgress]);

  const allVerbs = useMemo(() => {
    const customEntries: VerbEntry[] = verbProgress
      .filter((r) => r.isCustom && !VERBS_200.some((v) => v.id === r.id))
      .map((r) => ({
        id: r.id,
        base: r.base,
        basePron: r.base.toLowerCase(),
        past: r.past,
        pastPron: r.past.toLowerCase(),
        participle: r.participle,
        participlePron: r.participle.toLowerCase(),
        gerund: r.gerund,
        gerundPron: r.gerund.toLowerCase(),
        thirdPerson: r.thirdPerson,
        thirdPersonPron: r.thirdPerson.toLowerCase(),
        spanish: r.spanish,
        isRegular: false,
        level: 'intermedio',
        tags: ['academico'],
        exampleEn: `I use the verb "${r.base}" in class.`,
        exampleEs: `Uso el verbo "${r.base}" en clase.`,
        isCustom: true,
      }));
    return [...VERBS_200, ...customEntries].sort((a, b) => a.base.localeCompare(b.base));
  }, [verbProgress]);

  const upsertVerbProgress = useCallback(
    async (verb: VerbEntry, masteryStatus: MasteryStatus, incrementPractice = true) => {
      const uid = user?.uid || 'local_guest';
      const existing = verbProgressMap[verb.id];
      const nextRec: VerbProgressRecord = {
        id: verb.id,
        ownerId: uid,
        base: verb.base.slice(0, 80),
        past: verb.past.slice(0, 100),
        participle: verb.participle.slice(0, 100),
        gerund: verb.gerund.slice(0, 100),
        thirdPerson: verb.thirdPerson.slice(0, 100),
        spanish: verb.spanish.slice(0, 200),
        masteryStatus,
        isCustom: existing?.isCustom || Boolean(verb.isCustom),
        practiceCount: (existing?.practiceCount || 0) + (incrementPractice ? 1 : 0),
      };

      if (user) {
        const path = `users/${uid}/verbProgress/${verb.id}`;
        try {
          if (existing) {
            await updateDoc(doc(db, path), {
              masteryStatus: nextRec.masteryStatus,
              practiceCount: nextRec.practiceCount,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, path), {
              ...nextRec,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      } else {
        setVerbProgress((prev) => {
          const rest = prev.filter((p) => p.id !== verb.id);
          return [nextRec, ...rest];
        });
      }
      if (incrementPractice) {
        await logStudyActivity({ reviewsCompleted: 1, minutes: 1 });
      }
    },
    [user, verbProgressMap, logStudyActivity]
  );

  const addOrEditCustomVerb = useCallback(
    async (verb: Omit<VerbEntry, 'id'> & { id?: string }) => {
      const uid = user?.uid || 'local_guest';
      const id = verb.id || makeSlugId('cverb');
      const existing = verbProgressMap[id];
      const rec: VerbProgressRecord = {
        id,
        ownerId: uid,
        base: verb.base.trim().slice(0, 80),
        past: verb.past.trim().slice(0, 100),
        participle: verb.participle.trim().slice(0, 100),
        gerund: verb.gerund.trim().slice(0, 100),
        thirdPerson: verb.thirdPerson.trim().slice(0, 100),
        spanish: verb.spanish.trim().slice(0, 200),
        masteryStatus: existing?.masteryStatus || 'en_aprendizaje',
        isCustom: true,
        practiceCount: existing?.practiceCount || 0,
      };

      if (user) {
        const path = `users/${uid}/verbProgress/${id}`;
        try {
          if (existing) {
            await updateDoc(doc(db, path), {
              base: rec.base,
              past: rec.past,
              participle: rec.participle,
              gerund: rec.gerund,
              thirdPerson: rec.thirdPerson,
              spanish: rec.spanish,
              masteryStatus: rec.masteryStatus,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, path), {
              ...rec,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      } else {
        setVerbProgress((prev) => [rec, ...prev.filter((p) => p.id !== id)]);
      }
      notify('Verbo guardado y validado en tu diccionario.', 'success');
    },
    [user, verbProgressMap, notify]
  );

  const saveUniversityNote = useCallback(
    async (
      input: Omit<UniversityNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<UniversityNote> => {
      const uid = user?.uid || 'local_guest';
      const id = input.id || makeSlugId('note');
      const existing = universityNotes.find((n) => n.id === id);

      const cleanNote: UniversityNote = {
        id,
        ownerId: uid,
        academicCycle: input.academicCycle.trim().slice(0, 80) || 'Ciclo 1',
        course: input.course.trim().slice(0, 120) || 'Inglés I',
        unit: input.unit.trim().slice(0, 80),
        week: input.week.trim().slice(0, 40),
        classDate: input.classDate.trim().slice(0, 32) || todayStr(),
        topic: input.topic.trim().slice(0, 160) || 'Apunte de clase',
        classTitle: input.classTitle.trim().slice(0, 160),
        professor: input.professor.trim().slice(0, 120),
        category: input.category,
        title: input.title.trim().slice(0, 200),
        explanationEs: input.explanationEs.trim().slice(0, 3000),
        englishContent: input.englishContent.trim().slice(0, 3000),
        translationEs: input.translationEs.trim().slice(0, 3000),
        pronunciation: input.pronunciation.trim().toLowerCase().slice(0, 1500),
        examples: input.examples.slice(0, 15).map((e) => e.slice(0, 400)),
        difficulty: input.difficulty,
        masteryStatus: input.masteryStatus,
        inputMethod: input.inputMethod,
      };

      if (user) {
        const path = `users/${uid}/universityNotes/${id}`;
        try {
          if (existing) {
            await updateDoc(doc(db, path), {
              academicCycle: cleanNote.academicCycle,
              course: cleanNote.course,
              unit: cleanNote.unit,
              week: cleanNote.week,
              classDate: cleanNote.classDate,
              topic: cleanNote.topic,
              classTitle: cleanNote.classTitle,
              professor: cleanNote.professor,
              category: cleanNote.category,
              title: cleanNote.title,
              explanationEs: cleanNote.explanationEs,
              englishContent: cleanNote.englishContent,
              translationEs: cleanNote.translationEs,
              pronunciation: cleanNote.pronunciation,
              examples: cleanNote.examples,
              difficulty: cleanNote.difficulty,
              masteryStatus: cleanNote.masteryStatus,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, path), {
              ...cleanNote,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      } else {
        setUniversityNotes((prev) => [cleanNote, ...prev.filter((n) => n.id !== id)]);
      }

      await logStudyActivity({ minutes: 2, wordsLearned: existing ? 0 : 1 });
      return cleanNote;
    },
    [user, universityNotes, logStudyActivity]
  );

  const deleteUniversityNote = useCallback(
    async (noteId: string) => {
      if (user) {
        const path = `users/${user.uid}/universityNotes/${noteId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setUniversityNotes((prev) => prev.filter((n) => n.id !== noteId));
      }
    },
    [user]
  );

  const recordAssessment = useCallback(
    async (input: Omit<AssessmentResult, 'id' | 'ownerId' | 'createdAt'>) => {
      const uid = user?.uid || 'local_guest';
      const id = makeSlugId('exam');
      const rec: AssessmentResult = {
        id,
        ownerId: uid,
        assessmentType: input.assessmentType.slice(0, 60),
        cefrLevel: input.cefrLevel,
        scorePercent: Math.round(Math.max(0, Math.min(100, input.scorePercent))),
        correctCount: input.correctCount,
        totalCount: input.totalCount,
        weakTopics: input.weakTopics.slice(0, 15).map((t) => t.slice(0, 120)),
        durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
      };

      if (user) {
        const path = `users/${uid}/assessments/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...rec,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setAssessments((prev) => [rec, ...prev]);
      }

      await logStudyActivity({
        examsCompleted: 1,
        minutes: Math.max(1, Math.round(rec.durationSeconds / 60)),
      });
    },
    [user, logStudyActivity]
  );

  const value: StudyContextValue = {
    user,
    authReady,
    isSyncing,
    profile,
    vocabulary,
    verbProgressMap,
    allVerbs,
    universityNotes,
    assessments,
    studyLogs,
    slowAudio,
    setSlowAudio,
    theme,
    toggleTheme,
    loginWithGoogle,
    logout,
    updateProfileSettings,
    addOrLinkVocabulary,
    reviewVocabularyItem,
    deleteVocabularyItem,
    upsertVerbProgress,
    addOrEditCustomVerb,
    saveUniversityNote,
    deleteUniversityNote,
    recordAssessment,
    logStudyActivity,
    toast,
    notify,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used inside StudyProvider');
  return ctx;
}
