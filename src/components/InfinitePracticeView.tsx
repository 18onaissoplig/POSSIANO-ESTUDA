import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Baby,
  CheckCircle2,
  Clock,
  Infinity as InfinityIcon,
  Lightbulb,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import {
  ALL_TEMAS,
  Dificuldade,
  Disciplina,
  ErrorEntry,
  getQuestionDisciplina,
  OPTION_LETTERS,
  OptionLetter,
  Question,
  Tema,
  TEMAS_MATEMATICA,
  TEMAS_PORTUGUES,
} from '../types';
import { MathText } from './MathText';

interface InfinitePracticeViewProps {
  initialDisciplina?: Disciplina | 'Misto';
  initialTema?: Tema | 'Aleatório';
  initialOnlyErrors?: boolean;
  errors: Record<string, ErrorEntry>;
  onExit: () => void;
  onRecordAttempt: (params: {
    question: Question;
    selected: OptionLetter;
    timeMs: number;
    usedHint: boolean;
    mode: 'treino' | 'simulado' | 'erros';
  }) => void;
  onAddCustomQuestion: (q: Question) => void;
}

type DiffChoice = Dificuldade | 'Aleatória';
type PerQuestionTimer = 0 | 45 | 60 | 90 | 120;

interface FilterKey {
  onlyErrors: boolean;
  disciplina: Disciplina | 'Misto';
  tema: Tema | 'Aleatório';
  dificuldade: DiffChoice;
}

function makeFilterSignature(f: FilterKey): string {
  return `${f.onlyErrors ? 'ERR' : 'ALL'}::${f.disciplina}::${f.tema}::${f.dificuldade}`;
}

export function InfinitePracticeView({
  initialDisciplina = 'Misto',
  initialTema = 'Aleatório',
  initialOnlyErrors = false,
  errors,
  onExit,
  onRecordAttempt,
  onAddCustomQuestion,
}: InfinitePracticeViewProps) {
  const [onlyErrors, setOnlyErrors] = useState(initialOnlyErrors);
  const [disciplina, setDisciplina] = useState<Disciplina | 'Misto'>(initialDisciplina);
  const [tema, setTema] = useState<Tema | 'Aleatório'>(initialTema);
  const [dificuldade, setDificuldade] = useState<DiffChoice>('Aleatória');
  const [perQSec, setPerQSec] = useState<PerQuestionTimer>(60);

  const [current, setCurrent] = useState<Question | null>(null);
  const [focusLabel, setFocusLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<OptionLetter | null>(null);
  const [checked, setChecked] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [hintLevel, setHintLevel] = useState(0);
  const [showBaby, setShowBaby] = useState(false);

  const [solvedCount, setSolvedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);

  const questionStartRef = useRef<number>(Date.now());
  const recentPromptsRef = useRef<string[]>([]);
  const prefetchedRef = useRef<{ sig: string; question: Question; focusLabel: string | null } | null>(null);
  const prefetchPromiseRef = useRef<{
    sig: string;
    promise: Promise<{ question: Question; focusLabel: string | null } | null>;
  } | null>(null);
  const activeSigRef = useRef<string>('');
  const mountedRef = useRef(true);

  const activeErrorsList = useMemo(
    () => Object.values(errors).filter((e) => !e.mastered),
    [errors]
  );

  const activeErrorsRef = useRef<ErrorEntry[]>(activeErrorsList);
  useEffect(() => {
    activeErrorsRef.current = activeErrorsList;
  }, [activeErrorsList]);

  const filterSig = useMemo(
    () => makeFilterSignature({ onlyErrors, disciplina, tema, dificuldade }),
    [onlyErrors, disciplina, tema, dificuldade]
  );

  useEffect(() => {
    activeSigRef.current = filterSig;
  }, [filterSig]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const availableTemas = useMemo(() => {
    if (disciplina === 'Matemática II') return TEMAS_MATEMATICA;
    if (disciplina === 'Português II') return TEMAS_PORTUGUES;
    return ALL_TEMAS;
  }, [disciplina]);

  const requestNewQuestion = useCallback(
    async (
      f: FilterKey,
      extraAvoid?: string
    ): Promise<{ question: Question; focusLabel: string | null }> => {
      const avoid = [...recentPromptsRef.current];
      if (extraAvoid) avoid.push(extraAvoid);

      let payload: Record<string, unknown>;
      let label: string | null = null;

      if (f.onlyErrors) {
        const pool = activeErrorsRef.current.filter((e) => {
          const disc = e.disciplina || getQuestionDisciplina({ tema: e.tema });
          if (f.disciplina !== 'Misto' && disc !== f.disciplina) return false;
          if (f.tema !== 'Aleatório' && e.tema !== f.tema) return false;
          return true;
        });

        const sourceList = pool.length > 0 ? pool : activeErrorsRef.current;
        if (sourceList.length === 0) {
          throw new Error(
            'Ainda não tens erros pendentes no Caderno de Erros. Muda para "Todos os temas" ou treina primeiro!'
          );
        }

        const picked = sourceList[Math.floor(Math.random() * sourceList.length)];
        const pickedDisc = picked.disciplina || getQuestionDisciplina({ tema: picked.tema });
        label = `Reforço do teu erro: ${picked.tema} (${picked.categoriaErro})`;
        payload = {
          disciplina: pickedDisc,
          tema: picked.tema,
          dificuldade: f.dificuldade === 'Aleatória' ? undefined : f.dificuldade,
          focusErrorCategory: picked.categoriaErro,
          focusIsca: picked.iscaTexto,
          avoidPrompts: avoid.slice(-10),
        };
      } else {
        payload = {
          disciplina: f.disciplina,
          tema: f.tema === 'Aleatório' ? undefined : f.tema,
          dificuldade: f.dificuldade === 'Aleatória' ? undefined : f.dificuldade,
          avoidPrompts: avoid.slice(-10),
        };
      }

      const res = await fetch('/api/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.question) {
        throw new Error(data?.error || 'Não foi possível gerar um novo exercício agora.');
      }
      return { question: data.question as Question, focusLabel: label };
    },
    []
  );

  const startPrefetch = useCallback(
    (f: FilterKey, currentEnunciado?: string) => {
      const sig = makeFilterSignature(f);
      if (prefetchedRef.current?.sig === sig) return;
      if (prefetchPromiseRef.current?.sig === sig) return;

      const promise = requestNewQuestion(f, currentEnunciado)
        .then((res) => {
          if (mountedRef.current && activeSigRef.current === sig) {
            prefetchedRef.current = { sig, ...res };
          }
          return res;
        })
        .catch(() => null)
        .finally(() => {
          if (prefetchPromiseRef.current?.sig === sig) {
            prefetchPromiseRef.current = null;
          }
        });

      prefetchPromiseRef.current = { sig, promise };
    },
    [requestNewQuestion]
  );

  const applyQuestion = useCallback(
    (q: Question, label: string | null, f: FilterKey) => {
      recentPromptsRef.current = [...recentPromptsRef.current, q.enunciado.slice(0, 140)].slice(-10);
      setCurrent(q);
      setFocusLabel(label);
      setSelected(null);
      setChecked(false);
      setTimedOut(false);
      setTimeLeft(perQSec || 60);
      setHintLevel(0);
      setShowBaby(false);
      setError(null);
      questionStartRef.current = Date.now();
      onAddCustomQuestion(q);
      startPrefetch(f, q.enunciado);
    },
    [onAddCustomQuestion, startPrefetch, perQSec]
  );

  const loadNext = useCallback(
    async (override?: Partial<FilterKey>, forceFresh = false) => {
      const f: FilterKey = {
        onlyErrors: override?.onlyErrors ?? onlyErrors,
        disciplina: override?.disciplina ?? disciplina,
        tema: override?.tema ?? tema,
        dificuldade: override?.dificuldade ?? dificuldade,
      };
      const sig = makeFilterSignature(f);
      activeSigRef.current = sig;

      if (forceFresh) {
        prefetchedRef.current = null;
        prefetchPromiseRef.current = null;
      }

      if (!forceFresh && prefetchedRef.current?.sig === sig) {
        const nextItem = prefetchedRef.current;
        prefetchedRef.current = null;
        applyQuestion(nextItem.question, nextItem.focusLabel, f);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        let nextItem: { question: Question; focusLabel: string | null } | null = null;
        if (!forceFresh && prefetchPromiseRef.current?.sig === sig) {
          nextItem = await prefetchPromiseRef.current.promise;
          if (prefetchedRef.current?.sig === sig) {
            prefetchedRef.current = null;
          }
        }
        if (!nextItem) {
          nextItem = await requestNewQuestion(f);
        }
        if (!mountedRef.current || activeSigRef.current !== sig) return;
        applyQuestion(nextItem.question, nextItem.focusLabel, f);
      } catch (err: unknown) {
        if (!mountedRef.current || activeSigRef.current !== sig) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Sem ligação ao servidor para gerar exercícios novos.'
        );
      } finally {
        if (mountedRef.current && activeSigRef.current === sig) {
          setLoading(false);
        }
      }
    },
    [onlyErrors, disciplina, tema, dificuldade, applyQuestion, requestNewQuestion]
  );

  const didAutoStartRef = useRef(false);
  useEffect(() => {
    if (didAutoStartRef.current) return;
    didAutoStartRef.current = true;
    loadNext();
  }, [loadNext]);

  const handleConfirm = useCallback(
    (forcedSelection?: OptionLetter) => {
      const choice = forcedSelection ?? selected;
      if (!current || checked) return;
      if (!choice) {
        setChecked(true);
        setTimedOut(true);
        setSolvedCount((n) => n + 1);
        setStreak(0);
        return;
      }
      const timeMs = Math.max(1000, Date.now() - questionStartRef.current);
      const ok = choice === current.correta;
      setChecked(true);
      setSolvedCount((n) => n + 1);
      if (ok) {
        setCorrectCount((n) => n + 1);
        setStreak((n) => n + 1);
      } else {
        setStreak(0);
      }
      onRecordAttempt({
        question: current,
        selected: choice,
        timeMs,
        usedHint: hintLevel > 0,
        mode: 'treino',
      });
    },
    [current, selected, checked, hintLevel, onRecordAttempt]
  );

  // Per-question countdown timer
  useEffect(() => {
    if (!current || loading || checked || perQSec === 0) return;
    setTimeLeft(perQSec);
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [current?.id, loading, checked, perQSec]);

  useEffect(() => {
    if (perQSec > 0 && timeLeft === 0 && current && !loading && !checked) {
      setTimedOut(true);
      handleConfirm(selected ?? undefined);
    }
  }, [timeLeft, perQSec, current, loading, checked, selected, handleConfirm]);

  const handleToggleOnlyErrors = (next: boolean) => {
    setOnlyErrors(next);
    prefetchedRef.current = null;
    prefetchPromiseRef.current = null;
    loadNext({ onlyErrors: next }, true);
  };

  const handleChangeDisciplina = (nextDisc: Disciplina | 'Misto') => {
    setDisciplina(nextDisc);
    setTema('Aleatório');
    prefetchedRef.current = null;
    prefetchPromiseRef.current = null;
    loadNext({ disciplina: nextDisc, tema: 'Aleatório' }, true);
  };

  const handleChangeTema = (nextTema: Tema | 'Aleatório') => {
    setTema(nextTema);
    prefetchedRef.current = null;
    prefetchPromiseRef.current = null;
    loadNext({ tema: nextTema }, true);
  };

  const handleChangeDificuldade = (nextDiff: DiffChoice) => {
    setDificuldade(nextDiff);
    prefetchedRef.current = null;
    prefetchPromiseRef.current = null;
    loadNext({ dificuldade: nextDiff }, true);
  };

  const isCorrect = checked && current && selected === current.correta;
  const iscaForSelected =
    checked && current && selected && selected !== current.correta
      ? current.iscas[selected] ||
        `Atenção ao raciocínio de ${current.categoriaErro.toLowerCase()}. Revê os passos e o modo bebé.`
      : null;

  const accuracyPct = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
  const timerPct = perQSec > 0 ? Math.max(0, Math.min(100, (timeLeft / perQSec) * 100)) : 100;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] text-sm font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Sair</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-base sm:text-lg text-[#0F1729] dark:text-[#F1F5F9] flex items-center gap-2 truncate">
              <InfinityIcon className="w-4 h-4 text-[#0D7A5F] dark:text-[#34D399] shrink-0" />
              <span>Modo Infinito</span>
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {onlyErrors
                ? `A criar questões inéditas baseadas nos teus ${activeErrorsList.length} erros`
                : 'Exercícios novos gerados aleatoriamente sem repetir'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
          <span>
            <strong className="text-[#0F1729] dark:text-[#F1F5F9]">{solvedCount}</strong> feitas
          </span>
          <span>
            <strong className="text-[#0D7A5F] dark:text-[#34D399]">{accuracyPct}%</strong> acerto
          </span>
          <span>
            <strong className="text-[#B45309] dark:text-[#FBBF24]">{streak}</strong> seguidas
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E] border border-[#DDE3EC] dark:border-[#222E3F]">
            <button
              type="button"
              onClick={() => handleToggleOnlyErrors(false)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                !onlyErrors
                  ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
              }`}
            >
              Todos os temas
            </button>
            <button
              type="button"
              onClick={() => handleToggleOnlyErrors(true)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                onlyErrors
                  ? 'bg-white dark:bg-[#0C1118] text-[#C83232] dark:text-[#F87171] shadow-xs'
                  : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
              }`}
            >
              Só dos meus erros ({activeErrorsList.length})
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => loadNext(undefined, true)}
            className="min-h-[40px] px-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0C1118] text-xs sm:text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Trocar por outro</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E] border border-[#DDE3EC] dark:border-[#222E3F]">
            {(['Misto', 'Matemática II', 'Português II'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleChangeDisciplina(d)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  disciplina === d
                    ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                    : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
                }`}
              >
                {d === 'Misto' ? 'Ambas' : d}
              </button>
            ))}
          </div>

          <select
            aria-label="Escolher tema"
            value={tema}
            onChange={(e) => handleChangeTema(e.target.value as Tema | 'Aleatório')}
            className="min-h-[40px] px-3 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F7F8FA] dark:bg-[#0C1118] text-xs sm:text-sm font-medium text-[#0F1729] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0D7A5F] cursor-pointer"
          >
            <option value="Aleatório">Tema: Aleatório</option>
            {availableTemas.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Escolher dificuldade"
            value={dificuldade}
            onChange={(e) => handleChangeDificuldade(e.target.value as DiffChoice)}
            className="min-h-[40px] px-3 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F7F8FA] dark:bg-[#0C1118] text-xs sm:text-sm font-medium text-[#0F1729] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0D7A5F] cursor-pointer"
          >
            <option value="Aleatória">Nível: Aleatório</option>
            <option value="Fácil">Fácil</option>
            <option value="Média">Média</option>
            <option value="Difícil">Difícil</option>
          </select>

          <select
            aria-label="Tempo limite por questão"
            value={perQSec}
            onChange={(e) => setPerQSec(Number(e.target.value) as PerQuestionTimer)}
            className="min-h-[40px] px-3 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F7F8FA] dark:bg-[#0C1118] text-xs sm:text-sm font-medium text-[#0F1729] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0D7A5F] cursor-pointer"
          >
            <option value={0}>Relógio: Sem limite</option>
            <option value={45}>Desafio: 45s / questão</option>
            <option value={60}>Desafio: 60s / questão</option>
            <option value={90}>Desafio: 90s / questão</option>
            <option value={120}>Desafio: 120s / questão</option>
          </select>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-12 sm:p-16 text-center space-y-4">
          <Loader2 className="w-8 h-8 text-[#0D7A5F] dark:text-[#34D399] animate-spin mx-auto" />
          <div>
            <p className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
              {onlyErrors
                ? 'A criar um exercício focado no teu ponto fraco...'
                : 'A criar um exercício novo...'}
            </p>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
              {disciplina === 'Misto' ? 'Matemática II ou Português II' : disciplina} ·{' '}
              {tema === 'Aleatório' ? 'tema sorteado' : tema}
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#C83232]/35 bg-[#C83232]/[0.05] dark:bg-[#C83232]/15 p-8 text-center space-y-4">
          <AlertTriangle className="w-8 h-8 text-[#C83232] dark:text-[#F87171] mx-auto" />
          <div className="max-w-md mx-auto space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
              {onlyErrors && activeErrorsList.length === 0
                ? 'Sem erros pendentes ainda'
                : 'Não foi possível gerar agora'}
            </h2>
            <p className="text-sm text-[#526071] dark:text-[#CBD5E1]">{error}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onlyErrors && activeErrorsList.length === 0 ? (
              <button
                type="button"
                onClick={() => handleToggleOnlyErrors(false)}
                className="min-h-[44px] px-5 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] cursor-pointer"
              >
                Gerar de todos os temas
              </button>
            ) : (
              <button
                type="button"
                onClick={() => loadNext(undefined, true)}
                className="min-h-[44px] px-5 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Tentar novamente</span>
              </button>
            )}
          </div>
        </div>
      ) : current ? (
        <article className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] overflow-hidden">
          {/* Live Countdown Progress Bar */}
          {perQSec > 0 && !checked && (
            <div className="h-1.5 w-full bg-[#EDF0F4] dark:bg-[#1E293B]">
              <div
                className={`h-full transition-all duration-1000 ease-linear ${
                  timeLeft <= 10
                    ? 'bg-[#C83232]'
                    : timeLeft <= 20
                      ? 'bg-[#B45309]'
                      : 'bg-[#0D7A5F]'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          )}

          <div className="p-5 sm:p-8 space-y-6">
            {/* Metadata + Per-Question Clock */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EDF0F4] dark:border-[#1E293B]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                <span className="text-[#0D7A5F] dark:text-[#34D399] font-semibold">
                  {getQuestionDisciplina(current)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#0F1729] dark:text-[#F1F5F9] font-semibold">
                  {current.tema}
                </span>
                <span aria-hidden="true">·</span>
                <span>{current.dificuldade}</span>
                {focusLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#C83232] dark:text-[#F87171] font-semibold">
                      {focusLabel}
                    </span>
                  </>
                )}
              </div>

              {perQSec > 0 && (
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-mono text-xs font-bold tabular-nums ${
                    checked
                      ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B]'
                      : timeLeft <= 10
                        ? 'bg-[#C83232]/12 text-[#C83232] dark:text-[#F87171]'
                        : timeLeft <= 20
                          ? 'bg-[#B45309]/12 text-[#B45309] dark:text-[#FBBF24]'
                          : 'bg-[#0D7A5F]/10 text-[#0D7A5F] dark:text-[#34D399]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{timedOut && checked ? 'Tempo esgotado' : `${timeLeft}s`}</span>
                </div>
              )}
            </div>

            {/* Enunciado */}
            <div className="text-base sm:text-lg leading-relaxed text-[#0F1729] dark:text-[#F1F5F9] font-medium whitespace-pre-line">
              <MathText text={current.enunciado} />
            </div>

            {/* Hints */}
            {!checked && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setHintLevel((l) => Math.max(l, 1))}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#B45309]/8 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Ver Dica 1</span>
                  </button>
                  {hintLevel >= 1 && (
                    <button
                      type="button"
                      onClick={() => setHintLevel(2)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#B45309]/8 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>Dica 2 (1º passo)</span>
                    </button>
                  )}
                </div>
                {hintLevel >= 1 && (
                  <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/20 border border-[#F59E0B]/30 p-4 text-sm text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                    <strong>Dica 1:</strong> <MathText text={current.dica1} />
                  </div>
                )}
                {hintLevel >= 2 && (
                  <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/20 border border-[#F59E0B]/30 p-4 text-sm text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                    <strong>Dica 2:</strong> <MathText text={current.dica2} />
                  </div>
                )}
              </div>
            )}

            {/* Optical Options A-E */}
            <div className="space-y-2.5" role="radiogroup" aria-label="Alternativas">
              {OPTION_LETTERS.map((letter) => {
                const isSelected = selected === letter;
                const isAnswer = current.correta === letter;

                let rowClass =
                  'border-[#E2E6EC] dark:border-[#222E3F] bg-[#FBFDFE] dark:bg-[#0F1620] hover:border-[#94A3B8] dark:hover:border-[#475569]';
                let bubbleClass =
                  'border-[#0F1729]/45 dark:border-[#CBD5E1]/50 text-[#0F1729] dark:text-[#F1F5F9] bg-transparent';

                if (!checked && isSelected) {
                  rowClass =
                    'border-[#0F1729] dark:border-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B]';
                  bubbleClass =
                    'border-[#0F1729] bg-[#0F1729] text-white dark:border-[#F1F5F9] dark:bg-[#F1F5F9] dark:text-[#0F1729]';
                } else if (checked && isAnswer) {
                  rowClass = 'border-[#0D7A5F] bg-[#0D7A5F]/10 dark:bg-[#0D7A5F]/20';
                  bubbleClass = 'border-[#0D7A5F] bg-[#0D7A5F] text-white';
                } else if (checked && isSelected && !isAnswer) {
                  rowClass = 'border-[#C83232] bg-[#C83232]/10 dark:bg-[#C83232]/20';
                  bubbleClass = 'border-[#C83232] bg-[#C83232] text-white';
                }

                return (
                  <button
                    key={letter}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={checked}
                    onClick={() => !checked && setSelected(letter)}
                    className={`w-full min-h-[58px] px-4 py-3 rounded-xl border flex items-center gap-4 text-left transition-all ${
                      checked ? 'cursor-default' : 'cursor-pointer active:scale-[0.995]'
                    } ${rowClass}`}
                  >
                    <span
                      className={`w-9 h-9 rounded-full border-2 font-mono text-sm font-semibold flex items-center justify-center shrink-0 transition-colors ${bubbleClass}`}
                    >
                      {letter}
                    </span>
                    <span className="flex-1 text-sm sm:text-base text-[#0F1729] dark:text-[#F1F5F9] overflow-x-auto leading-snug">
                      <MathText text={current.opcoes[letter]} />
                    </span>
                    {checked && isAnswer && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399] shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Correta</span>
                      </span>
                    )}
                    {checked && isSelected && !isAnswer && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83232] dark:text-[#F87171] shrink-0">
                        <XCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">Tua escolha</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Primary Action */}
            <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
              {!checked ? (
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => handleConfirm()}
                  className="min-h-[48px] px-6 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                >
                  Confirmar resposta
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => loadNext()}
                  className="min-h-[48px] px-6 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Gerar próximo exercício</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Smart Correction */}
            {checked && (
              <section
                className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${
                  isCorrect
                    ? 'border-[#0D7A5F]/40 bg-[#0D7A5F]/[0.06] dark:bg-[#0D7A5F]/12'
                    : 'border-[#C83232]/40 bg-[#C83232]/[0.06] dark:bg-[#C83232]/12'
                }`}
                aria-live="polite"
              >
                <div className="flex items-start gap-3">
                  {isCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-[#0D7A5F] dark:text-[#34D399] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-[#C83232] dark:text-[#F87171] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F1729] dark:text-[#F1F5F9]">
                      {isCorrect
                        ? 'Gabaritaste!'
                        : timedOut && !selected
                          ? 'Tempo esgotado!'
                          : `Caíste na isca da Letra ${selected}!`}
                    </h2>
                    <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8] mt-0.5">
                      Resposta certa: Letra {current.correta} · Tipo de armadilha:{' '}
                      {current.categoriaErro}
                      {!isCorrect && selected && ' · Agendado no Caderno de Erros (1, 3 e 7 dias)'}
                    </p>
                  </div>
                </div>

                {iscaForSelected && (
                  <div className="rounded-xl bg-white/80 dark:bg-[#0C1118]/70 border border-[#C83232]/25 p-4 text-sm text-[#7F1D1D] dark:text-[#FECACA] leading-relaxed">
                    <strong>Diagnóstico do erro:</strong> <MathText text={iscaForSelected} />
                  </div>
                )}

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    Resolução passo a passo
                  </h3>
                  <ol className="space-y-2">
                    {current.passos.map((passo, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-sm text-[#0F1729] dark:text-[#E2E8F0] leading-relaxed"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#0F1729]/10 dark:bg-white/10 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span className="flex-1">
                          <MathText text={passo} />
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <button
                  type="button"
                  onClick={() => setShowBaby((b) => !b)}
                  className="min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131B26] text-xs sm:text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#1E293B] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Baby className="w-4 h-4 text-[#0D7A5F] dark:text-[#34D399]" />
                  <span>
                    {showBaby ? 'Esconder explicação simples' : 'Explicar como se fosse bebé'}
                  </span>
                </button>

                {showBaby && (
                  <div className="rounded-xl bg-white dark:bg-[#0C1118] border border-[#E2E6EC] dark:border-[#222E3F] p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399]">
                      Explicação simples (Modo Bebé)
                    </p>
                    <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                      <MathText text={current.modo_bebe} />
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>
        </article>
      ) : null}
    </div>
  );
}
