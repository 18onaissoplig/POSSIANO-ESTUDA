import { useMemo, useState } from 'react';
import { ArrowRight, Clock, Eye, EyeOff, Infinity as InfinityIcon, Sparkles, Timer } from 'lucide-react';
import {
  ALL_ANOS,
  ALL_TEMAS,
  AnoProva,
  AttemptRecord,
  Disciplina,
  ErrorEntry,
  getQuestionDisciplina,
  Question,
  Tema,
  TEMAS_MATEMATICA,
  TEMAS_PORTUGUES,
} from '../types';
import { buildTrainingQueue, getBlockedWrongIds, shuffleQuestions } from '../utils/shuffle';

interface PracticeSetupViewProps {
  questions: Question[];
  errors: Record<string, ErrorEntry>;
  attempts: AttemptRecord[];
  initialDisciplina?: Disciplina | 'Ambas';
  initialTema?: Tema | 'Todos';
  onStartSession: (config: {
    questions: Question[];
    title: string;
    disciplinaLabel: Disciplina | 'Misto';
    guided: boolean;
    showTimer: boolean;
    mode: 'treino' | 'simulado';
    durationLimitSec?: number;
    perQuestionLimitSec?: number;
  }) => void;
  defaultTab?: 'treino' | 'simulado';
  onOpenInfinite?: (disciplina: Disciplina | 'Misto', tema: Tema | 'Aleatório') => void;
}

export function PracticeSetupView({
  questions,
  errors,
  attempts,
  initialDisciplina = 'Ambas',
  initialTema = 'Todos',
  onStartSession,
  defaultTab = 'treino',
  onOpenInfinite,
}: PracticeSetupViewProps) {
  const [disciplina, setDisciplina] = useState<Disciplina | 'Ambas'>(initialDisciplina);
  const [filterBy, setFilterBy] = useState<'tema' | 'ano'>('tema');
  const [selectedTema, setSelectedTema] = useState<Tema | 'Todos'>(initialTema);
  const [selectedAno, setSelectedAno] = useState<AnoProva | 'Todos'>('Todos');
  const [guided, setGuided] = useState(false);
  const [showTimer, setShowTimer] = useState(true);
  const [perQSec, setPerQSec] = useState<0 | 45 | 60 | 90 | 120>(0);

  const mathQuestions = useMemo(
    () => questions.filter((q) => getQuestionDisciplina(q) === 'Matemática II'),
    [questions]
  );
  const porQuestions = useMemo(
    () => questions.filter((q) => getQuestionDisciplina(q) === 'Português II'),
    [questions]
  );

  const disciplinePool = useMemo(() => {
    if (disciplina === 'Matemática II') return mathQuestions;
    if (disciplina === 'Português II') return porQuestions;
    return questions;
  }, [disciplina, mathQuestions, porQuestions, questions]);

  const availableTemas = useMemo(() => {
    if (disciplina === 'Matemática II') return TEMAS_MATEMATICA;
    if (disciplina === 'Português II') return TEMAS_PORTUGUES;
    return ALL_TEMAS;
  }, [disciplina]);

  const filteredQuestions = useMemo(() => {
    if (filterBy === 'tema') {
      return selectedTema === 'Todos'
        ? disciplinePool
        : disciplinePool.filter((q) => q.tema === selectedTema);
    }
    return selectedAno === 'Todos'
      ? disciplinePool
      : disciplinePool.filter((q) => q.ano === selectedAno);
  }, [disciplinePool, filterBy, selectedTema, selectedAno]);

  const trainingQueue = useMemo(
    () => buildTrainingQueue(filteredQuestions, errors, attempts),
    [filteredQuestions, errors, attempts]
  );

  const handleChangeDisciplina = (next: Disciplina | 'Ambas') => {
    setDisciplina(next);
    setSelectedTema('Todos');
  };

  const startTraining = (allowReview = false) => {
    const fresh = buildTrainingQueue(filteredQuestions, errors, attempts, { allowReview });
    if (fresh.questions.length === 0) return;
    const discPrefix = disciplina === 'Ambas' ? 'Treino Misto' : disciplina;
    const baseTitle =
      filterBy === 'tema'
        ? selectedTema === 'Todos'
          ? `${discPrefix} · Aleatório`
          : `${discPrefix} · ${selectedTema}`
        : selectedAno === 'Todos'
          ? `${discPrefix} · Todos os anos`
          : selectedAno === 2027
            ? `${discPrefix} · Simulado 2027`
            : `${discPrefix} · UEM ${selectedAno}`;

    onStartSession({
      questions: fresh.questions,
      title: fresh.unseenCount === 0 && allowReview ? `${baseTitle} (Revisão)` : baseTitle,
      disciplinaLabel: disciplina === 'Ambas' ? 'Misto' : disciplina,
      guided,
      showTimer,
      mode: 'treino',
      perQuestionLimitSec: perQSec,
    });
  };

  const blockedWrongIds = useMemo(
    () => getBlockedWrongIds(errors, attempts),
    [errors, attempts]
  );

  const mathEligible = useMemo(
    () => mathQuestions.filter((q) => !blockedWrongIds.has(q.id)),
    [mathQuestions, blockedWrongIds]
  );
  const porEligible2026 = useMemo(
    () =>
      porQuestions
        .filter((q) => q.ano === 2026 && !blockedWrongIds.has(q.id))
        .sort((a, b) => (a.numeroOriginal ?? 0) - (b.numeroOriginal ?? 0)),
    [porQuestions, blockedWrongIds]
  );
  const allEligible = useMemo(
    () => questions.filter((q) => !blockedWrongIds.has(q.id)),
    [questions, blockedWrongIds]
  );

  const mathBlockedCount = mathQuestions.length - mathEligible.length;
  const porBlocked2026Count =
    porQuestions.filter((q) => q.ano === 2026).length - porEligible2026.length;
  const allBlockedCount = questions.length - allEligible.length;

  const startSimulado = (
    pool: Question[],
    count: number,
    minutes: number,
    label: string,
    disciplinaLabel: Disciplina | 'Misto',
    preserveOrder = false
  ) => {
    const freshBlocked = getBlockedWrongIds(errors, attempts);
    const eligible = pool.filter((q) => !freshBlocked.has(q.id));
    if (eligible.length === 0) return;

    const chosen = preserveOrder
      ? eligible.slice(0, Math.min(count, eligible.length))
      : shuffleQuestions(eligible).slice(0, Math.min(count, eligible.length));

    onStartSession({
      questions: chosen,
      title: label,
      disciplinaLabel,
      guided: false,
      showTimer: true,
      mode: 'simulado',
      durationLimitSec: minutes * 60,
    });
  };

  if (defaultTab === 'simulado') {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1729] dark:text-[#F1F5F9]">
            Simulado estilo exame UEM
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#526071] dark:text-[#94A3B8] max-w-2xl leading-relaxed">
            Escolhe Matemática II, o exame completo de Português II 2026 (40 questões, 41 a 80), ou faz o simulado misto com as duas disciplinas juntas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Matemática II */}
          <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                Aleatório · {mathEligible.length}q / 90 min
                {mathBlockedCount > 0 && (
                  <span className="text-[#C83232] dark:text-[#F87171]">
                    {' '}· {mathBlockedCount} no Caderno de Erros
                  </span>
                )}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                Prova de Matemática II
              </h2>
              <p className="mt-2 text-sm text-[#526071] dark:text-[#94A3B8] leading-relaxed">
                Questões baralhadas de Módulo, Radicais, Funções, Limites, Derivadas, Combinatória, Lógica, PA/PG e Percentagem e Gráficos.
              </p>
            </div>
            <button
              type="button"
              disabled={mathEligible.length === 0}
              onClick={() =>
                startSimulado(
                  mathQuestions,
                  mathEligible.length,
                  90,
                  `Simulado Matemática II (${mathEligible.length}q)`,
                  'Matemática II',
                  false
                )
              }
              className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Iniciar Matemática II</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Português II 2026 (Complete 40 questions Q41-Q80) */}
          <div className="rounded-2xl border-2 border-[#0D7A5F] bg-white dark:bg-[#131B26] p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399]">
                Exame completo · {porEligible2026.length}q (41–80) / 90 min
                {porBlocked2026Count > 0 && (
                  <span className="text-[#C83232] dark:text-[#F87171]">
                    {' '}· {porBlocked2026Count} no Caderno de Erros
                  </span>
                )}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                Português II — UEM 2026
              </h2>
              <p className="mt-2 text-sm text-[#526071] dark:text-[#94A3B8] leading-relaxed">
                Questões reais (41–80), incluindo o texto-base “O Facebook e as Eleições”, Gramática, Literatura e Orações.
              </p>
            </div>
            <button
              type="button"
              disabled={porEligible2026.length === 0}
              onClick={() =>
                startSimulado(
                  porQuestions
                    .filter((q) => q.ano === 2026)
                    .sort((a, b) => (a.numeroOriginal ?? 0) - (b.numeroOriginal ?? 0)),
                  40,
                  90,
                  'Exame Português II · UEM 2026 (Q41–Q80)',
                  'Português II',
                  true
                )
              }
              className="w-full min-h-[48px] rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Iniciar Português II</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Simulado Misto Completo */}
          <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                Misto aleatório · {allEligible.length}q / 180 min
                {allBlockedCount > 0 && (
                  <span className="text-[#C83232] dark:text-[#F87171]">
                    {' '}· {allBlockedCount} no Caderno de Erros
                  </span>
                )}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                Simulado Completo
              </h2>
              <p className="mt-2 text-sm text-[#526071] dark:text-[#94A3B8] leading-relaxed">
                Matemática II + Português II baralhadas no mesmo simulado (sem repetir questões já erradas).
              </p>
            </div>
            <button
              type="button"
              disabled={allEligible.length === 0}
              onClick={() =>
                startSimulado(
                  [...mathQuestions, ...porQuestions],
                  allEligible.length,
                  180,
                  `Simulado Completo (${allEligible.length}q)`,
                  'Misto',
                  false
                )
              }
              className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Iniciar misto ({allEligible.length}q)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick 10q sprints */}
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <Timer className="w-5 h-5 text-[#0D7A5F] dark:text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                Mini-Simulado rápido (10 questões · 22 min)
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Sorteio rápido de Matemática II e Português II sem questões que estão no Caderno de Erros.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={allEligible.length === 0}
            onClick={() =>
              startSimulado(questions, 10, 22, 'Mini-Simulado Misto (10q)', 'Misto', false)
            }
            className="min-h-[44px] px-5 rounded-xl bg-[#0F1729] text-white dark:bg-[#F1F5F9] dark:text-[#0F1729] text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
          >
            Fazer sprint 10q
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1729] dark:text-[#F1F5F9]">
          Escolhe o teu treino
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#526071] dark:text-[#94A3B8]">
          Seleciona a disciplina (Matemática II ou Português II), filtra por tema ou ano e começa com ou sem dicas.
        </p>
      </div>

      {/* Discipline Segmented Control */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E] border border-[#DDE3EC] dark:border-[#222E3F]">
          {(['Ambas', 'Matemática II', 'Português II'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleChangeDisciplina(d)}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                disciplina === d
                  ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
              }`}
            >
              {d === 'Ambas' ? 'Todas' : d}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E] border border-[#DDE3EC] dark:border-[#222E3F]">
          <button
            type="button"
            onClick={() => setFilterBy('tema')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterBy === 'tema'
                ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
            }`}
          >
            Por tema
          </button>
          <button
            type="button"
            onClick={() => setFilterBy('ano')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterBy === 'ano'
                ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
            }`}
          >
            Por ano
          </button>
        </div>
      </div>

      {/* Topic or Year Selector Grid */}
      <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6">
        {filterBy === 'tema' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(['Todos', ...availableTemas] as const).map((tema) => {
              const count =
                tema === 'Todos'
                  ? disciplinePool.length
                  : disciplinePool.filter((q) => q.tema === tema).length;
              const active = selectedTema === tema;
              return (
                <button
                  key={tema}
                  type="button"
                  onClick={() => setSelectedTema(tema)}
                  className={`min-h-[64px] rounded-xl border px-4 py-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#0D7A5F] bg-[#0D7A5F]/8 dark:bg-[#0D7A5F]/20 text-[#0F1729] dark:text-[#F1F5F9]'
                      : 'border-[#E2E6EC] dark:border-[#222E3F] hover:border-[#94A3B8] dark:hover:border-[#475569] text-[#334155] dark:text-[#CBD5E1]'
                  }`}
                >
                  <span className="block text-sm font-semibold truncate">{tema}</span>
                  <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums mt-0.5">
                    {count} {count === 1 ? 'questão' : 'questões'}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {(['Todos', ...ALL_ANOS] as const).map((ano) => {
              const count =
                ano === 'Todos'
                  ? disciplinePool.length
                  : disciplinePool.filter((q) => q.ano === ano).length;
              const active = selectedAno === ano;
              const label =
                ano === 'Todos' ? 'Todos' : ano === 2027 ? 'Simulado 2027' : `UEM ${ano}`;
              return (
                <button
                  key={String(ano)}
                  type="button"
                  onClick={() => setSelectedAno(ano)}
                  className={`min-h-[64px] rounded-xl border px-4 py-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#0D7A5F] bg-[#0D7A5F]/8 dark:bg-[#0D7A5F]/20 text-[#0F1729] dark:text-[#F1F5F9]'
                      : 'border-[#E2E6EC] dark:border-[#222E3F] hover:border-[#94A3B8] dark:hover:border-[#475569] text-[#334155] dark:text-[#CBD5E1]'
                  }`}
                >
                  <span className="block text-sm font-semibold truncate">{label}</span>
                  <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums mt-0.5">
                    {count} {count === 1 ? 'questão' : 'questões'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Mode Options */}
        <div className="mt-6 pt-6 border-t border-[#EDF0F4] dark:border-[#1E293B] grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
              Estilo de apoio
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setGuided(false)}
                className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  !guided
                    ? 'border-[#0F1729] bg-[#0F1729] text-white dark:border-[#F1F5F9] dark:bg-[#F1F5F9] dark:text-[#0F1729]'
                    : 'border-[#E2E6EC] dark:border-[#222E3F] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118]'
                }`}
              >
                <EyeOff className="w-4 h-4 shrink-0" />
                <span>
                  <span className="block text-xs font-semibold">Sem dica</span>
                  <span className="block text-[11px] opacity-75">Realismo de exame</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setGuided(true)}
                className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  guided
                    ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                    : 'border-[#E2E6EC] dark:border-[#222E3F] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118]'
                }`}
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>
                  <span className="block text-xs font-semibold">Modo guiado</span>
                  <span className="block text-[11px] opacity-85">Dica 1 e Dica 2</span>
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
              Cronómetro opcional
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowTimer(true)}
                className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  showTimer
                    ? 'border-[#0F1729] bg-[#0F1729] text-white dark:border-[#F1F5F9] dark:bg-[#F1F5F9] dark:text-[#0F1729]'
                    : 'border-[#E2E6EC] dark:border-[#222E3F] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>
                  <span className="block text-xs font-semibold">Mostrar tempo</span>
                  <span className="block text-[11px] opacity-75">Ritmo por questão</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowTimer(false)}
                className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  !showTimer
                    ? 'border-[#0F1729] bg-[#0F1729] text-white dark:border-[#F1F5F9] dark:bg-[#F1F5F9] dark:text-[#0F1729]'
                    : 'border-[#E2E6EC] dark:border-[#222E3F] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118]'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  <span className="block text-xs font-semibold">Sem pressão</span>
                  <span className="block text-[11px] opacity-75">Ocultar relógio</span>
                </span>
              </button>
            </div>
          </div>
          <div className="space-y-2 md:col-span-2">
            <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
              Desafio contra o relógio por questão individual
            </p>
            <div className="flex flex-wrap gap-2">
              {([0, 45, 60, 90, 120] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setPerQSec(sec)}
                  className={`min-h-[42px] px-4 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    perQSec === sec
                      ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                      : 'border-[#E2E6EC] dark:border-[#222E3F] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118]'
                  }`}
                >
                  {sec === 0 ? 'Desligado' : `${sec}s / questão`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Start Button */}
        <div className="mt-6 pt-6 border-t border-[#EDF0F4] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-sm text-[#526071] dark:text-[#94A3B8] space-y-0.5">
            {trainingQueue.unseenCount > 0 ? (
              <p>
                <strong className="font-mono text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
                  {trainingQueue.unseenCount}
                </strong>{' '}
                {trainingQueue.unseenCount === 1 ? 'questão nova disponível' : 'questões novas disponíveis'}{' '}
                em ordem aleatória (sem repetir).
              </p>
            ) : trainingQueue.reviewQuestions.length > 0 ? (
              <p>
                Já completaste todas as questões base deste filtro. Gera exercícios inéditos no{' '}
                <strong className="text-[#0F1729] dark:text-[#F1F5F9]">Modo Infinito</strong> ou revê as{' '}
                <strong className="font-mono text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
                  {trainingQueue.reviewQuestions.length}
                </strong>{' '}
                já acertadas.
              </p>
            ) : (
              <p>Não há questões novas fora do Caderno de Erros para este filtro.</p>
            )}
            {trainingQueue.excludedWrongCount > 0 && (
              <p className="text-xs text-[#C83232] dark:text-[#F87171]">
                {trainingQueue.excludedWrongCount}{' '}
                {trainingQueue.excludedWrongCount === 1
                  ? 'questão errada foi removida deste treino'
                  : 'questões erradas foram removidas deste treino'}{' '}
                (ficam no Caderno de Erros).
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {trainingQueue.unseenCount === 0 && trainingQueue.reviewQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => startTraining(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-[#0F1729] dark:text-[#F1F5F9] font-semibold text-sm hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Rever acertadas ({trainingQueue.reviewQuestions.length})</span>
              </button>
            )}

            {trainingQueue.unseenCount === 0 && onOpenInfinite ? (
              <button
                type="button"
                onClick={() =>
                  onOpenInfinite(
                    disciplina === 'Ambas' ? 'Misto' : disciplina,
                    filterBy === 'tema' && selectedTema !== 'Todos' ? selectedTema : 'Aleatório'
                  )
                }
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-xl bg-[#0D7A5F] text-white font-semibold text-sm hover:bg-[#0A624C] transition-colors cursor-pointer whitespace-nowrap"
              >
                <InfinityIcon className="w-4 h-4" />
                <span>Gerar questões novas</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={trainingQueue.unseenCount === 0}
                onClick={() => startTraining(false)}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-xl bg-[#0D7A5F] text-white font-semibold text-sm hover:bg-[#0A624C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Começar treino aleatório</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {onOpenInfinite && (
        <div className="rounded-2xl border border-[#0D7A5F]/35 bg-[#0D7A5F]/[0.05] dark:bg-[#0D7A5F]/12 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <InfinityIcon
              className="w-5 h-5 text-[#0D7A5F] dark:text-[#34D399] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="font-display text-base font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                Gerar exercícios novos infinitamente
              </p>
              <p className="text-xs sm:text-sm text-[#526071] dark:text-[#94A3B8] mt-0.5">
                Cria questões inéditas aleatórias de{' '}
                {disciplina === 'Ambas' ? 'Matemática II e Português II' : disciplina}
                {filterBy === 'tema' && selectedTema !== 'Todos' ? ` · ${selectedTema}` : ''}{' '}
                sem repetir — com dicas, iscas e modo bebé.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenInfinite(
                disciplina === 'Ambas' ? 'Misto' : disciplina,
                filterBy === 'tema' && selectedTema !== 'Todos' ? selectedTema : 'Aleatório'
              )
            }
            className="min-h-[44px] px-5 rounded-xl bg-[#0F1729] text-white dark:bg-[#F1F5F9] dark:text-[#0F1729] text-xs sm:text-sm font-semibold hover:opacity-90 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
          >
            <InfinityIcon className="w-4 h-4" />
            <span>Abrir Modo Infinito</span>
          </button>
        </div>
      )}
    </div>
  );
}
