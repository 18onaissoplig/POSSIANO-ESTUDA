import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Check,
  Flame,
  Infinity as InfinityIcon,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Target,
  Timer,
} from 'lucide-react';
import { Disciplina, Tema } from '../types';
import { PWAInstallCard } from './PWAInstallButton';

interface TopicStat {
  disciplina: Disciplina;
  tema: Tema;
  totalQuestions: number;
  solvedCount: number;
  unseenCount: number;
  attemptCount: number;
  accuracy: number;
  masteryPct: number;
  avgSec: number;
  pendingErrors: number;
}

interface DisciplineStat {
  disciplina: Disciplina;
  totalQuestions: number;
  solvedCount: number;
  unseenCount: number;
  attemptCount: number;
  accuracy: number;
  masteryPct: number;
  pendingErrors: number;
}

interface DashboardViewProps {
  profileName: string;
  theme: 'light' | 'dark';
  streakDays: number;
  topicStats: TopicStat[];
  disciplineStats: DisciplineStat[];
  overallStats: {
    totalAttempts: number;
    allSolvedUnique: number;
    accuracy: number;
    estimatedScore20: number;
    avgSec: number;
    pendingErrorsCount: number;
  };
  totalQuestionsCount: number;
  checklist: {
    papelEmBranco: boolean;
    reviseiIscas: boolean;
    foco10Min: boolean;
  };
  onToggleChecklist: (field: 'papelEmBranco' | 'reviseiIscas' | 'foco10Min') => void;
  onToggleTheme: () => void;
  onContinueTraining: () => void;
  onTrainTema: (tema: Tema) => void;
  onTrainDisciplina: (disciplina: Disciplina) => void;
  onOpenSimulado: () => void;
  onOpenErrors: () => void;
  onOpenInfinite: (disciplina?: Disciplina | 'Misto', tema?: Tema | 'Aleatório') => void;
  onOpenResumos?: () => void;
}

const FOCUS_SECONDS = 10 * 60;

export function DashboardView({
  profileName,
  theme,
  streakDays,
  topicStats,
  disciplineStats,
  overallStats,
  totalQuestionsCount,
  checklist,
  onToggleChecklist,
  onToggleTheme,
  onContinueTraining,
  onTrainTema,
  onTrainDisciplina,
  onOpenSimulado,
  onOpenErrors,
  onOpenInfinite,
  onOpenResumos,
}: DashboardViewProps) {
  const [focusLeft, setFocusLeft] = useState(FOCUS_SECONDS);
  const [focusRunning, setFocusRunning] = useState(false);
  const [activeDiscTab, setActiveDiscTab] = useState<Disciplina>('Matemática II');

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          if (!checklist.foco10Min) {
            onToggleChecklist('foco10Min');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, checklist.foco10Min, onToggleChecklist]);

  const mins = String(Math.floor(focusLeft / 60)).padStart(2, '0');
  const secs = String(focusLeft % 60).padStart(2, '0');
  const focusProgress = Math.round(((FOCUS_SECONDS - focusLeft) / FOCUS_SECONDS) * 100);

  const visibleTopics = topicStats.filter((t) => t.disciplina === activeDiscTab);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 sm:p-8 lg:p-10">
        <div className="optical-grid absolute inset-0 opacity-60 pointer-events-none" aria-hidden="true" />
        <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
              <span>Olá, {profileName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FBBF24] font-semibold">
                <Flame className="w-3.5 h-3.5" />
                {streakDays === 0
                  ? 'Começa a tua sequência hoje'
                  : streakDays === 1
                    ? '1 dia seguido'
                    : `${streakDays} dias seguidos`}
              </span>
              <span aria-hidden="true">·</span>
              <span>Matemática II e Português II</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.12] text-[#0F1729] dark:text-[#F1F5F9] text-balance">
              Descobre a isca antes do examinador.
            </h1>

            <p className="text-[15px] sm:text-base text-[#526071] dark:text-[#94A3B8] leading-relaxed max-w-xl">
              Bora, pae! Banco completo com 52 questões de Matemática II (incluindo % e gráficos) e 48 de Português II (3 textos-base), folha óptica, resumos e explicações em modo simples.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onContinueTraining}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-xl bg-[#0D7A5F] text-white font-semibold text-sm sm:text-base hover:bg-[#0A624C] active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer"
            >
              <span>Continuar treino</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenInfinite('Misto', 'Aleatório')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl bg-[#0F1729] text-white dark:bg-[#F1F5F9] dark:text-[#0F1729] font-semibold text-sm hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              <InfinityIcon className="w-4 h-4" />
              <span>Modo Infinito</span>
            </button>

            <button
              type="button"
              onClick={onOpenSimulado}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] font-semibold text-sm hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Timer className="w-4 h-4" />
              <span>Abrir simulado</span>
            </button>

            {onOpenResumos && (
              <button
                type="button"
                onClick={onOpenResumos}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] font-semibold text-sm hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookMarked className="w-4 h-4" />
                <span>Resumos</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              className="w-12 h-12 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] bg-[#F7F8FA] dark:bg-[#0C1118] text-[#334155] dark:text-[#CBD5E1] flex items-center justify-center hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
              aria-label={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </section>

      {/* Discipline Comparison Cards (Matemática II vs Português II) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-label="Disciplinas">
        {disciplineStats.map((disc) => (
          <button
            key={disc.disciplina}
            type="button"
            onClick={() => onTrainDisciplina(disc.disciplina)}
            className="text-left rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 hover:border-[#0D7A5F] transition-colors group cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                  {disc.totalQuestions} questões offline
                  {disc.pendingErrors > 0 && (
                    <span className="text-[#C83232] dark:text-[#F87171]">
                      {' '}· {disc.pendingErrors} {disc.pendingErrors === 1 ? 'erro' : 'erros'}
                    </span>
                  )}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0F1729] dark:text-[#F1F5F9] group-hover:text-[#0D7A5F] dark:group-hover:text-[#34D399] transition-colors">
                  {disc.disciplina}
                </h2>
              </div>
              <span className="font-mono text-lg font-bold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
                {disc.masteryPct}%
              </span>
            </div>

            <div className="mt-4 h-2.5 w-full rounded-full bg-[#EDF0F4] dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0D7A5F] dark:bg-[#10B981] transition-all duration-300"
                style={{ width: `${disc.masteryPct}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
              <span>
                {disc.solvedCount}/{disc.totalQuestions} dominadas
                {disc.unseenCount > 0
                  ? ` · ${disc.unseenCount} ${disc.unseenCount === 1 ? 'nova' : 'novas'}`
                  : disc.pendingErrors >= disc.totalQuestions
                    ? ' · no Caderno de Erros'
                    : ' · base concluída'}
              </span>
              <span className="font-semibold text-[#0D7A5F] dark:text-[#34D399] inline-flex items-center gap-1">
                {disc.unseenCount > 0
                  ? 'Treinar novas'
                  : disc.pendingErrors >= disc.totalQuestions
                    ? 'Rever erros'
                    : 'Modo Infinito'}{' '}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        ))}
      </section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Resumo de desempenho">
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5">
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Nota estimada</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
            {overallStats.totalAttempts > 0 ? overallStats.estimatedScore20.toFixed(1).replace('.', ',') : '—'}
            <span className="text-sm font-normal text-[#64748B]"> / 20</span>
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {overallStats.totalAttempts > 0
              ? `${overallStats.accuracy}% de acerto geral`
              : 'Responde 1ª questão'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5">
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Dominadas</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
            {overallStats.allSolvedUnique}
            <span className="text-sm font-normal text-[#64748B]"> / {totalQuestionsCount}</span>
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Questões acertadas
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5">
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Tempo médio</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
            {overallStats.avgSec > 0 ? `${overallStats.avgSec}s` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Meta real: até 135s
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenErrors}
          className="text-left rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5 hover:border-[#C83232]/50 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Caderno de Erros</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#C83232] dark:text-[#F87171] tabular-nums">
            {overallStats.pendingErrorsCount}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {overallStats.pendingErrorsCount === 0
              ? 'Zero iscas pendentes'
              : 'Toca para rever agora'}
          </p>
        </button>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Progress by Topic (switchable between Matemática II and Português II) */}
        <section className="lg:col-span-7 rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EDF0F4] dark:border-[#1E293B]">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                Progresso por tema
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E]">
              {(['Matemática II', 'Português II'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDiscTab(d)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeDiscTab === d
                      ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-[#526071] dark:text-[#94A3B8]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 divide-y divide-[#EDF0F4] dark:divide-[#1E293B]">
            {visibleTopics.map((item) => (
              <button
                key={item.tema}
                type="button"
                onClick={() => onTrainTema(item.tema)}
                className="w-full py-3.5 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A5F] rounded-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-sm text-[#0F1729] dark:text-[#F1F5F9] group-hover:text-[#0D7A5F] dark:group-hover:text-[#34D399] transition-colors truncate">
                      {item.tema}
                    </span>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                      {item.solvedCount}/{item.totalQuestions}
                    </span>
                    {item.unseenCount > 0 ? (
                      <span className="text-xs font-medium text-[#0D7A5F] dark:text-[#34D399] whitespace-nowrap">
                        · {item.unseenCount} {item.unseenCount === 1 ? 'nova' : 'novas'}
                      </span>
                    ) : item.pendingErrors >= item.totalQuestions ? (
                      <span className="text-xs font-medium text-[#C83232] dark:text-[#F87171] whitespace-nowrap">
                        · nos Erros
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#0D7A5F] dark:text-[#34D399] whitespace-nowrap">
                        · gerar novas
                      </span>
                    )}
                    {item.pendingErrors > 0 && item.pendingErrors < item.totalQuestions && (
                      <span className="text-xs font-medium text-[#C83232] dark:text-[#F87171] whitespace-nowrap">
                        · {item.pendingErrors} {item.pendingErrors === 1 ? 'erro' : 'erros'}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] tabular-nums shrink-0">
                    {item.masteryPct}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-[#EDF0F4] dark:bg-[#1E293B] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.masteryPct >= 75
                        ? 'bg-[#0D7A5F] dark:bg-[#10B981]'
                        : item.masteryPct >= 35
                          ? 'bg-[#B45309] dark:bg-[#F59E0B]'
                          : 'bg-[#64748B] dark:bg-[#475569]'
                    }`}
                    style={{ width: `${item.masteryPct}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Save Game Mode & Active Recall */}
        <aside className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                  Modo Save Game
                </h2>
                <p className="text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5 leading-relaxed">
                  Ritual pós-treino para fixar a matéria na memória antes de abrir o telemóvel.
                </p>
              </div>
              <Target className="w-4 h-4 text-[#0D7A5F] dark:text-[#34D399] shrink-0 mt-1" aria-hidden="true" />
            </div>

            <div className="mt-5 rounded-xl bg-[#F7F8FA] dark:bg-[#0C1118] border border-[#E2E6EC] dark:border-[#222E3F] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                    Bloqueio de Reels (10 min)
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
                    {mins}:{secs}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (focusLeft === 0) setFocusLeft(FOCUS_SECONDS);
                      setFocusRunning((r) => !r);
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-[#0D7A5F] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#0A624C] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {focusRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{focusRunning ? 'Pausar' : focusLeft === 0 ? 'Recomeçar' : 'Iniciar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusRunning(false);
                      setFocusLeft(FOCUS_SECONDS);
                    }}
                    className="w-11 h-11 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] text-[#526071] dark:text-[#94A3B8] flex items-center justify-center hover:text-[#0F1729] dark:hover:text-white transition-colors cursor-pointer"
                    aria-label="Reiniciar cronómetro de foco"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-[#E2E6EC] dark:bg-[#1E293B] overflow-hidden">
                <div
                  className="h-full bg-[#0D7A5F] dark:bg-[#10B981] transition-all duration-300"
                  style={{ width: `${focusProgress}%` }}
                />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {[
                {
                  key: 'papelEmBranco' as const,
                  title: 'Técnica do papel em branco',
                  desc: 'Escreve de cabeça as fórmulas ou regras de orações que estudaste hoje.',
                },
                {
                  key: 'reviseiIscas' as const,
                  title: 'Rever as iscas do dia',
                  desc: 'Abre o Caderno de Erros e identifica onde o examinador tentou enganar.',
                },
                {
                  key: 'foco10Min' as const,
                  title: '10 minutos longe de Reels',
                  desc: 'Deixa o cérebro gravar o que estudaste em silêncio.',
                },
              ].map((step) => {
                const checked = checklist[step.key];
                return (
                  <button
                    key={step.key}
                    type="button"
                    onClick={() => onToggleChecklist(step.key)}
                    className="w-full flex items-start gap-3 p-3 rounded-xl border border-transparent hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118] text-left transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-[#0D7A5F] border-[#0D7A5F] text-white'
                          : 'border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0C1118]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-medium ${
                          checked
                            ? 'line-through text-[#64748B]'
                            : 'text-[#0F1729] dark:text-[#F1F5F9]'
                        }`}
                      >
                        {step.title}
                      </span>
                      <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                        {step.desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <PWAInstallCard />
        </aside>
      </div>
    </div>
  );
}
