import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Infinity as InfinityIcon,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ALL_ERROR_CATEGORIES,
  CategoriaErro,
  Disciplina,
  ERROR_CATEGORIES_MATEMATICA,
  ERROR_CATEGORIES_PORTUGUES,
  ErrorEntry,
  getQuestionDisciplina,
  Question,
} from '../types';
import { MathText } from './MathText';
import { QuestionChart } from './QuestionChart';

interface ErrorNotebookViewProps {
  errors: Record<string, ErrorEntry>;
  questions: Question[];
  onToggleMastered: (questionId: string) => void;
  onRemoveError: (questionId: string) => void;
  onTrainWeakPoints: (questions: Question[]) => void;
  onOpenInfiniteErrors?: () => void;
}

function getReviewStatus(entry: ErrorEntry, now: number): {
  isDue: boolean;
  label: string;
  stageText: string;
} {
  if (entry.mastered) {
    return { isDue: false, label: 'Dominada', stageText: 'Concluída' };
  }
  const stage = entry.reviewStage ?? 0;
  const stageMap: Record<number, string> = {
    0: 'Etapa 0/3',
    1: 'Etapa 1/3 · 1d',
    2: 'Etapa 2/3 · 3d',
    3: 'Etapa 3/3 · 7d',
  };
  const nextAt = entry.nextReviewAt ?? 0;
  if (!nextAt || nextAt <= now) {
    return {
      isDue: true,
      label: stage === 0 ? 'Rever agora' : 'Revisão de hoje',
      stageText: stageMap[stage] || 'Etapa 0/3',
    };
  }
  const diffMs = nextAt - now;
  const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
  const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const when = diffHours < 24 ? `em ${diffHours}h` : `em ${diffDays}d`;
  return {
    isDue: false,
    label: `Agendada ${when}`,
    stageText: stageMap[stage] || 'Etapa 1/3',
  };
}

export function ErrorNotebookView({
  errors,
  questions,
  onToggleMastered,
  onRemoveError,
  onTrainWeakPoints,
  onOpenInfiniteErrors,
}: ErrorNotebookViewProps) {
  const [selectedDisc, setSelectedDisc] = useState<Disciplina | 'Todas'>('Todas');
  const [selectedCategory, setSelectedCategory] = useState<CategoriaErro | 'Todas'>('Todas');
  const [statusFilter, setStatusFilter] = useState<'ativas' | 'prontas' | 'agendadas' | 'todas'>('ativas');
  const now = useMemo(() => Date.now(), [errors]);

  const entries = useMemo(() => {
    const qMap = new Map(questions.map((q) => [q.id, q]));
    return Object.values(errors)
      .filter((e) => qMap.has(e.questionId))
      .sort((a, b) => {
        const aDue = !a.mastered && (!a.nextReviewAt || a.nextReviewAt <= now) ? 0 : 1;
        const bDue = !b.mastered && (!b.nextReviewAt || b.nextReviewAt <= now) ? 0 : 1;
        if (aDue !== bDue) return aDue - bDue;
        return b.lastAt - a.lastAt;
      })
      .map((entry) => ({
        entry,
        question: qMap.get(entry.questionId)!,
        disciplina: getQuestionDisciplina(qMap.get(entry.questionId)!),
        status: getReviewStatus(entry, now),
      }));
  }, [errors, questions, now]);

  const disciplineEntries = useMemo(() => {
    if (selectedDisc === 'Todas') return entries;
    return entries.filter((x) => x.disciplina === selectedDisc);
  }, [entries, selectedDisc]);

  const activeEntries = useMemo(
    () => disciplineEntries.filter((x) => !x.entry.mastered),
    [disciplineEntries]
  );

  const dueEntries = useMemo(
    () => activeEntries.filter((x) => x.status.isDue),
    [activeEntries]
  );

  const scheduledEntries = useMemo(
    () => activeEntries.filter((x) => !x.status.isDue),
    [activeEntries]
  );

  const availableCategories = useMemo(() => {
    if (selectedDisc === 'Matemática II') return ERROR_CATEGORIES_MATEMATICA;
    if (selectedDisc === 'Português II') return ERROR_CATEGORIES_PORTUGUES;
    return ALL_ERROR_CATEGORIES;
  }, [selectedDisc]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    availableCategories.forEach((cat) => {
      counts[cat] = 0;
    });
    activeEntries.forEach(({ entry }) => {
      counts[entry.categoriaErro] = (counts[entry.categoriaErro] || 0) + entry.count;
    });
    return counts;
  }, [activeEntries, availableCategories]);

  const visibleEntries = useMemo(() => {
    return disciplineEntries.filter(({ entry, status }) => {
      if (statusFilter === 'ativas' && entry.mastered) return false;
      if (statusFilter === 'prontas' && (entry.mastered || !status.isDue)) return false;
      if (statusFilter === 'agendadas' && (entry.mastered || status.isDue)) return false;
      if (selectedCategory !== 'Todas' && entry.categoriaErro !== selectedCategory) return false;
      return true;
    });
  }, [disciplineEntries, statusFilter, selectedCategory]);

  const handleTrainWeak = () => {
    const target =
      dueEntries.length > 0 && statusFilter !== 'todas' && statusFilter !== 'agendadas'
        ? dueEntries.map((x) => x.question)
        : visibleEntries.length > 0
          ? visibleEntries.map((x) => x.question)
          : activeEntries.map((x) => x.question);
    if (target.length === 0) return;
    onTrainWeakPoints(target);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1729] dark:text-[#F1F5F9]">
            Caderno de Erros
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#526071] dark:text-[#94A3B8] max-w-2xl">
            Revisão espaçada automática em <strong>1, 3 e 7 dias</strong>: cada erro só volta ao treino normal depois de superares as revisões ou marcares como dominada.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenInfiniteErrors && activeEntries.length > 0 && (
            <button
              type="button"
              onClick={onOpenInfiniteErrors}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131B26] text-[#0F1729] dark:text-[#F1F5F9] text-sm font-semibold hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <InfinityIcon className="w-4 h-4 text-[#0D7A5F] dark:text-[#34D399]" />
              <span>Gerar inéditas dos erros</span>
            </button>
          )}
          <button
            type="button"
            disabled={activeEntries.length === 0 && visibleEntries.length === 0}
            onClick={handleTrainWeak}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>
              {dueEntries.length > 0
                ? `Rever prontas agora (${dueEntries.length})`
                : 'Treinar pontos fracos'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Spaced Repetition Overview Strip */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter('prontas')}
          className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
            statusFilter === 'prontas'
              ? 'border-[#C83232] bg-[#C83232]/[0.06] dark:bg-[#C83232]/15'
              : 'border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26]'
          }`}
        >
          <p className="font-mono text-2xl font-bold text-[#C83232] dark:text-[#F87171] tabular-nums">
            {dueEntries.length}
          </p>
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8] mt-0.5">
            Prontas agora
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('agendadas')}
          className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
            statusFilter === 'agendadas'
              ? 'border-[#B45309] bg-[#B45309]/[0.06] dark:bg-[#B45309]/15'
              : 'border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26]'
          }`}
        >
          <p className="font-mono text-2xl font-bold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
            {scheduledEntries.length}
          </p>
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8] mt-0.5">
            Agendadas (1/3/7d)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('todas')}
          className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
            statusFilter === 'todas'
              ? 'border-[#0D7A5F] bg-[#0D7A5F]/[0.06] dark:bg-[#0D7A5F]/15'
              : 'border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26]'
          }`}
        >
          <p className="font-mono text-2xl font-bold text-[#0D7A5F] dark:text-[#34D399] tabular-nums">
            {disciplineEntries.filter((x) => x.entry.mastered).length}
          </p>
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8] mt-0.5">
            Já dominadas
          </p>
        </button>
      </div>

      {/* Discipline Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E] border border-[#DDE3EC] dark:border-[#222E3F]">
          {(['Todas', 'Matemática II', 'Português II'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setSelectedDisc(d);
                setSelectedCategory('Todas');
              }}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                selectedDisc === d
                  ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E] border border-[#DDE3EC] dark:border-[#222E3F]">
          {([
            ['ativas', 'Ativas'],
            ['prontas', 'Prontas'],
            ['agendadas', 'Agendadas'],
            ['todas', 'Todas'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === key
                  ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Category summary grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {availableCategories.map((cat) => {
          const count = categoryCounts[cat] || 0;
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(active ? 'Todas' : cat)}
              className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#C83232] bg-[#C83232]/8 dark:bg-[#C83232]/20'
                  : 'border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] hover:border-[#94A3B8]'
              }`}
            >
              <p className="font-mono text-xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
                {count}
              </p>
              <p className="mt-1 text-xs font-medium text-[#526071] dark:text-[#94A3B8] leading-snug">
                {cat}
              </p>
            </button>
          );
        })}
      </div>

      {/* Error List */}
      {visibleEntries.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#0D7A5F] dark:text-[#34D399] mx-auto" />
          <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
            {entries.length === 0
              ? 'Caderno limpo!'
              : 'Nenhuma isca nesta vista'}
          </h2>
          <p className="text-sm text-[#526071] dark:text-[#94A3B8] max-w-md mx-auto">
            {entries.length === 0
              ? 'Quando errares alguma questão no treino ou no simulado, a armadilha aparece automaticamente aqui com revisão em 1, 3 e 7 dias.'
              : 'Troca o filtro acima para ver questões agendadas ou já dominadas.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleEntries.map(({ entry, question, disciplina, status }) => (
            <article
              key={entry.questionId}
              className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#526071] dark:text-[#94A3B8]">
                  <span className="font-semibold text-[#0D7A5F] dark:text-[#34D399]">
                    {disciplina}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                    {question.tema}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{question.prova}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#C83232] dark:text-[#F87171] font-medium">
                    {entry.categoriaErro} ({entry.count}x)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      entry.mastered
                        ? 'text-[#0D7A5F] dark:text-[#34D399]'
                        : status.isDue
                          ? 'text-[#C83232] dark:text-[#F87171]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                    }`}
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>
                      {status.label} ({status.stageText})
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleMastered(entry.questionId)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#E2E6EC] dark:border-[#222E3F] text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {entry.mastered ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reabrir</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0D7A5F] dark:text-[#34D399]" />
                        <span>Dominada</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveError(entry.questionId)}
                    className="w-9 h-9 rounded-lg border border-[#E2E6EC] dark:border-[#222E3F] text-[#64748B] hover:text-[#C83232] dark:hover:text-[#F87171] flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Apagar do caderno de erros"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="text-sm sm:text-base font-medium text-[#0F1729] dark:text-[#F1F5F9] leading-relaxed whitespace-pre-line">
                <MathText text={question.enunciado} />
              </div>

              {question.grafico && (
                <QuestionChart chart={question.grafico} />
              )}

              <div className="rounded-xl bg-[#C83232]/[0.06] dark:bg-[#C83232]/15 border border-[#C83232]/20 p-4 text-sm text-[#7F1D1D] dark:text-[#FECACA] leading-relaxed">
                <strong>Isca da Letra {entry.wrongLetter}:</strong>{' '}
                <MathText text={entry.iscaTexto} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#526071] dark:text-[#94A3B8]">
                <span>
                  Resposta correta:{' '}
                  <strong className="text-[#0D7A5F] dark:text-[#34D399]">
                    Letra {question.correta}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => onTrainWeakPoints([question])}
                  className="font-semibold text-[#0D7A5F] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Voltar a resolver</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
