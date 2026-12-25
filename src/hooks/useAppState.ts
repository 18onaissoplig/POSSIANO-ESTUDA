import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ALL_DISCIPLINAS,
  ALL_TEMAS,
  AppState,
  AttemptRecord,
  Disciplina,
  getQuestionDisciplina,
  OptionLetter,
  Question,
  SimuladoRecord,
  Tema,
} from '../types';
import { INITIAL_QUESTIONS } from '../data/questions';
import { PORTUGUESE_QUESTIONS } from '../data/portugueseQuestions';
import { getBlockedWrongIds } from '../utils/shuffle';

const STORAGE_KEY = 'gabarito_mz_state_v1';

function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultState(): AppState {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    profileName: 'Candidato UEM',
    theme: prefersDark ? 'dark' : 'light',
    attempts: [],
    errors: {},
    simulados: [],
    dailyLogs: {},
    customQuestions: [],
    saveGameChecklist: {
      papelEmBranco: false,
      reviseiIscas: false,
      foco10Min: false,
      lastResetDate: getTodayKey(),
    },
    lastActiveSession: {
      tema: 'Módulo',
      ano: 'Todos',
      index: 0,
    },
  };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = getDefaultState();
    const today = getTodayKey();
    const checklist = parsed.saveGameChecklist;
    const isNewDay = !checklist || checklist.lastResetDate !== today;

    return {
      ...defaults,
      ...parsed,
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      errors: parsed.errors && typeof parsed.errors === 'object' ? parsed.errors : {},
      simulados: Array.isArray(parsed.simulados) ? parsed.simulados : [],
      dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {},
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      saveGameChecklist: isNewDay ? defaults.saveGameChecklist : checklist,
    };
  } catch {
    return getDefaultState();
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(loadState);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const allQuestions = useMemo(() => {
    const mathTagged = INITIAL_QUESTIONS.map((q, idx) => ({
      ...q,
      disciplina: 'Matemática II' as Disciplina,
      numeroOriginal: q.numeroOriginal ?? idx + 1,
    }));
    const porTagged = PORTUGUESE_QUESTIONS.map((q) => ({
      ...q,
      disciplina: 'Português II' as Disciplina,
    }));
    const customTagged = state.customQuestions.map((q) => ({
      ...q,
      disciplina: getQuestionDisciplina(q),
    }));
    return [...mathTagged, ...porTagged, ...customTagged];
  }, [state.customQuestions]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setProfileName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, profileName: name.trim() || 'Candidato UEM' }));
  }, []);

  const recordAttempt = useCallback(
    (params: {
      question: Question;
      selected: OptionLetter;
      timeMs: number;
      usedHint: boolean;
      mode: 'treino' | 'simulado' | 'erros';
    }) => {
      const { question, selected, timeMs, usedHint, mode } = params;
      const disciplina = getQuestionDisciplina(question);
      const correct = selected === question.correta;
      const now = Date.now();
      const dateKey = getTodayKey(new Date(now));
      const iscaTexto = !correct
        ? question.iscas[selected] ||
          `Atenção ao raciocínio de ${question.categoriaErro.toLowerCase()}. Revê os passos e o modo bebé.`
        : undefined;

      const attempt: AttemptRecord = {
        questionId: question.id,
        disciplina,
        tema: question.tema,
        selected,
        correct,
        categoriaErro: question.categoriaErro,
        iscaTexto,
        timeMs,
        timestamp: now,
        usedHint,
        mode,
      };

      setState((prev) => {
        const nextErrors = { ...prev.errors };
        const DAY_MS = 24 * 60 * 60 * 1000;
        if (!correct) {
          const existing = nextErrors[question.id];
          nextErrors[question.id] = {
            questionId: question.id,
            disciplina,
            tema: question.tema,
            categoriaErro: question.categoriaErro,
            wrongLetter: selected,
            iscaTexto: iscaTexto || '',
            count: existing ? existing.count + 1 : 1,
            lastAt: now,
            mastered: false,
            reviewStage: 0,
            nextReviewAt: now,
          };
        } else if (mode === 'erros' && nextErrors[question.id]) {
          const existing = nextErrors[question.id];
          const currentStage = existing.reviewStage ?? 0;
          if (currentStage === 0) {
            nextErrors[question.id] = {
              ...existing,
              reviewStage: 1,
              nextReviewAt: now + 1 * DAY_MS,
              mastered: false,
            };
          } else if (currentStage === 1) {
            nextErrors[question.id] = {
              ...existing,
              reviewStage: 2,
              nextReviewAt: now + 3 * DAY_MS,
              mastered: false,
            };
          } else if (currentStage === 2) {
            nextErrors[question.id] = {
              ...existing,
              reviewStage: 3,
              nextReviewAt: now + 7 * DAY_MS,
              mastered: false,
            };
          } else {
            nextErrors[question.id] = {
              ...existing,
              reviewStage: 3,
              nextReviewAt: undefined,
              mastered: true,
            };
          }
        }

        const prevDay = prev.dailyLogs[dateKey] || { dateKey, answered: 0, correct: 0 };
        const nextDailyLogs = {
          ...prev.dailyLogs,
          [dateKey]: {
            dateKey,
            answered: prevDay.answered + 1,
            correct: prevDay.correct + (correct ? 1 : 0),
          },
        };

        return {
          ...prev,
          attempts: [...prev.attempts, attempt].slice(-1000),
          errors: nextErrors,
          dailyLogs: nextDailyLogs,
        };
      });
    },
    []
  );

  const toggleErrorMastered = useCallback((questionId: string) => {
    setState((prev) => {
      const existing = prev.errors[questionId];
      if (!existing) return prev;
      const nextMastered = !existing.mastered;
      return {
        ...prev,
        errors: {
          ...prev.errors,
          [questionId]: {
            ...existing,
            mastered: nextMastered,
            reviewStage: nextMastered ? 3 : 0,
            nextReviewAt: nextMastered ? undefined : Date.now(),
          },
        },
      };
    });
  }, []);

  const removeError = useCallback((questionId: string) => {
    setState((prev) => {
      const next = { ...prev.errors };
      delete next[questionId];
      return { ...prev, errors: next };
    });
  }, []);

  const recordSimulado = useCallback((record: Omit<SimuladoRecord, 'id' | 'date'>) => {
    const newRec: SimuladoRecord = {
      ...record,
      id: `sim_${Date.now()}`,
      date: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      simulados: [newRec, ...prev.simulados].slice(0, 30),
    }));
    return newRec;
  }, []);

  const addCustomQuestion = useCallback((q: Question) => {
    setState((prev) => ({
      ...prev,
      customQuestions: [
        { ...q, disciplina: getQuestionDisciplina(q) },
        ...prev.customQuestions,
      ].slice(0, 50),
    }));
  }, []);

  const toggleChecklist = useCallback(
    (field: 'papelEmBranco' | 'reviseiIscas' | 'foco10Min') => {
      setState((prev) => ({
        ...prev,
        saveGameChecklist: {
          ...prev.saveGameChecklist,
          [field]: !prev.saveGameChecklist[field],
          lastResetDate: getTodayKey(),
        },
      }));
    },
    []
  );

  const setLastActiveSession = useCallback(
    (tema: Tema | 'Todos', ano: NonNullable<AppState['lastActiveSession']>['ano'], index = 0) => {
      setState((prev) => ({
        ...prev,
        lastActiveSession: { tema, ano, index },
      }));
    },
    []
  );

  const resetProgress = useCallback(() => {
    const fresh = getDefaultState();
    fresh.theme = state.theme;
    fresh.profileName = state.profileName;
    setState(fresh);
  }, [state.theme, state.profileName]);

  const exportBackup = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackup = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<AppState>;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.attempts)) {
        return false;
      }
      setState((prev) => ({
        ...prev,
        ...parsed,
        errors: parsed.errors || {},
        dailyLogs: parsed.dailyLogs || {},
        simulados: Array.isArray(parsed.simulados) ? parsed.simulados : [],
        customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const streakDays = useMemo(() => {
    let streak = 0;
    const today = new Date();
    const todayKey = getTodayKey(today);
    const hasToday = (state.dailyLogs[todayKey]?.answered ?? 0) > 0;
    const startOffset = hasToday ? 0 : 1;

    for (let i = startOffset; i < 365; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getTodayKey(d);
      if ((state.dailyLogs[key]?.answered ?? 0) > 0) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }, [state.dailyLogs]);

  const topicStats = useMemo(() => {
    const blockedWrongIds = getBlockedWrongIds(state.errors, state.attempts);
    const attemptedIds = new Set(state.attempts.map((a) => a.questionId));

    return ALL_TEMAS.map((tema) => {
      const temaQuestions = allQuestions.filter((q) => q.tema === tema);
      const disciplina: Disciplina = temaQuestions[0]
        ? getQuestionDisciplina(temaQuestions[0])
        : getQuestionDisciplina({ tema });
      const temaAttempts = state.attempts.filter((a) => a.tema === tema);
      const solvedIds = new Set(
        temaAttempts.filter((a) => a.correct).map((a) => a.questionId)
      );
      const unseenCount = temaQuestions.filter(
        (q) => !blockedWrongIds.has(q.id) && !attemptedIds.has(q.id)
      ).length;
      const correctCount = temaAttempts.filter((a) => a.correct).length;
      const accuracy = temaAttempts.length > 0 ? Math.round((correctCount / temaAttempts.length) * 100) : 0;
      const masteryPct =
        temaQuestions.length > 0 ? Math.round((solvedIds.size / temaQuestions.length) * 100) : 0;
      const avgSec =
        temaAttempts.length > 0
          ? Math.round(temaAttempts.reduce((acc, a) => acc + a.timeMs, 0) / temaAttempts.length / 1000)
          : 0;
      const pendingErrors = Object.values(state.errors).filter(
        (e) => e.tema === tema && !e.mastered
      ).length;

      return {
        disciplina,
        tema,
        totalQuestions: temaQuestions.length,
        solvedCount: solvedIds.size,
        unseenCount,
        attemptCount: temaAttempts.length,
        accuracy,
        masteryPct,
        avgSec,
        pendingErrors,
      };
    });
  }, [allQuestions, state.attempts, state.errors]);

  const disciplineStats = useMemo(() => {
    const blockedWrongIds = getBlockedWrongIds(state.errors, state.attempts);
    const attemptedIds = new Set(state.attempts.map((a) => a.questionId));

    return ALL_DISCIPLINAS.map((disciplina) => {
      const dQuestions = allQuestions.filter((q) => getQuestionDisciplina(q) === disciplina);
      const dAttempts = state.attempts.filter(
        (a) => (a.disciplina || getQuestionDisciplina({ tema: a.tema })) === disciplina
      );
      const solvedIds = new Set(dAttempts.filter((a) => a.correct).map((a) => a.questionId));
      const unseenCount = dQuestions.filter(
        (q) => !blockedWrongIds.has(q.id) && !attemptedIds.has(q.id)
      ).length;
      const correctCount = dAttempts.filter((a) => a.correct).length;
      const accuracy = dAttempts.length > 0 ? Math.round((correctCount / dAttempts.length) * 100) : 0;
      const masteryPct =
        dQuestions.length > 0 ? Math.round((solvedIds.size / dQuestions.length) * 100) : 0;
      const pendingErrors = Object.values(state.errors).filter(
        (e) => (e.disciplina || getQuestionDisciplina({ tema: e.tema })) === disciplina && !e.mastered
      ).length;

      return {
        disciplina,
        totalQuestions: dQuestions.length,
        solvedCount: solvedIds.size,
        unseenCount,
        attemptCount: dAttempts.length,
        accuracy,
        masteryPct,
        pendingErrors,
      };
    });
  }, [allQuestions, state.attempts, state.errors]);

  const overallStats = useMemo(() => {
    const totalAttempts = state.attempts.length;
    const totalCorrect = state.attempts.filter((a) => a.correct).length;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    const estimatedScore20 =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 200) / 10 : 0;
    const avgSec =
      totalAttempts > 0
        ? Math.round(state.attempts.reduce((sum, a) => sum + a.timeMs, 0) / totalAttempts / 1000)
        : 0;
    const activeErrorEntries = Object.values(state.errors).filter((e) => !e.mastered);
    const allSolvedUnique = new Set(
      state.attempts.filter((a) => a.correct).map((a) => a.questionId)
    ).size;

    const last7Days = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      const key = getTodayKey(d);
      const log = state.dailyLogs[key];
      const dayLabel = d.toLocaleDateString('pt-PT', { weekday: 'short' }).replace('.', '');
      return {
        dateKey: key,
        dayLabel: dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1, 3),
        answered: log?.answered ?? 0,
        correct: log?.correct ?? 0,
        accuracy: log && log.answered > 0 ? Math.round((log.correct / log.answered) * 100) : 0,
      };
    });

    return {
      totalAttempts,
      totalCorrect,
      allSolvedUnique,
      accuracy,
      estimatedScore20,
      avgSec,
      pendingErrorsCount: activeErrorEntries.length,
      totalErrorsCount: Object.keys(state.errors).length,
      last7Days,
    };
  }, [state.attempts, state.errors, state.dailyLogs]);

  return {
    state,
    allQuestions,
    streakDays,
    topicStats,
    disciplineStats,
    overallStats,
    toggleTheme,
    setProfileName,
    recordAttempt,
    toggleErrorMastered,
    removeError,
    recordSimulado,
    addCustomQuestion,
    toggleChecklist,
    setLastActiveSession,
    resetProgress,
    exportBackup,
    importBackup,
  };
}
