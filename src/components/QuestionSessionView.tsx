import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Baby,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flag,
  Lightbulb,
  Loader2,
  Shuffle,
  X,
  XCircle,
} from 'lucide-react';
import { Disciplina, getQuestionDisciplina, OPTION_LETTERS, OptionLetter, Question, Tema } from '../types';
import { TEXTOS_BASE } from '../data/texts';
import { MathText } from './MathText';
import { QuestionChart } from './QuestionChart';

interface QuestionSessionViewProps {
  questions: Question[];
  title: string;
  disciplinaLabel?: Disciplina | 'Misto';
  guided: boolean;
  showTimer: boolean;
  mode: 'treino' | 'simulado' | 'erros';
  durationLimitSec?: number;
  perQuestionLimitSec?: number;
  onExit: () => void;
  onRecordAttempt: (params: {
    question: Question;
    selected: OptionLetter;
    timeMs: number;
    usedHint: boolean;
    mode: 'treino' | 'simulado' | 'erros';
  }) => void;
  onFinishSimulado: (result: {
    disciplina?: Disciplina | 'Misto';
    totalQuestions: number;
    correctCount: number;
    score20: number;
    durationSec: number;
    avgSecPerQuestion: number;
    temaBreakdown: Partial<Record<Tema, { correct: number; total: number }>>;
  }) => void;
  onAddCustomQuestion: (q: Question) => void;
}

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function QuestionSessionView({
  questions: initialList,
  title,
  disciplinaLabel,
  guided,
  showTimer,
  mode,
  durationLimitSec,
  perQuestionLimitSec = 0,
  onExit,
  onRecordAttempt,
  onFinishSimulado,
  onAddCustomQuestion,
}: QuestionSessionViewProps) {
  const [list, setList] = useState<Question[]>(initialList);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selections, setSelections] = useState<Record<string, OptionLetter>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [hintLevel, setHintLevel] = useState<Record<string, number>>({});
  const [showBaby, setShowBaby] = useState<Record<string, boolean>>({});
  const [simuladoSubmitted, setSimuladoSubmitted] = useState(false);

  // Reading passage drawer / panel for Portuguese II
  const [showPassage, setShowPassage] = useState(false);

  // Variation generator
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Timing
  const [elapsedSec, setElapsedSec] = useState(0);
  const [qTimeLeft, setQTimeLeft] = useState<number>(perQuestionLimitSec);
  const [timedOutMap, setTimedOutMap] = useState<Record<string, boolean>>({});
  const questionStartRef = useRef<number>(Date.now());
  const sessionStartRef = useRef<number>(Date.now());

  const currentQuestion = list[currentIdx];
  const currentDisciplina = getQuestionDisciplina(currentQuestion);
  const textoBase = currentQuestion.textoBaseId
    ? TEXTOS_BASE[currentQuestion.textoBaseId]
    : undefined;

  const selected = selections[currentQuestion.id];
  const isChecked = mode === 'simulado' ? simuladoSubmitted : !!checkedMap[currentQuestion.id];
  const isCorrect = isChecked && selected === currentQuestion.correta;
  const isTimedOut = !!timedOutMap[currentQuestion.id];
  const currentHintLevel = hintLevel[currentQuestion.id] || 0;
  const isBabyOpen = !!showBaby[currentQuestion.id];
  const isFlagged = !!flaggedMap[currentQuestion.id];

  useEffect(() => {
    questionStartRef.current = Date.now();
    setGenError(null);
    if (perQuestionLimitSec > 0) {
      setQTimeLeft(perQuestionLimitSec);
    }
  }, [currentIdx, currentQuestion.id, perQuestionLimitSec]);

  // Close passage automatically if moving to a question without text
  useEffect(() => {
    if (!textoBase && showPassage) {
      setShowPassage(false);
    }
  }, [textoBase, showPassage]);

  const submitSimulado = useCallback(() => {
    if (simuladoSubmitted) return;
    setSimuladoSubmitted(true);
    const durationSec = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000));
    let correctCount = 0;
    const temaBreakdown: Partial<Record<Tema, { correct: number; total: number }>> = {};

    list.forEach((q) => {
      const sel = selections[q.id];
      const ok = sel === q.correta;
      if (ok) correctCount++;
      const prev = temaBreakdown[q.tema] || { correct: 0, total: 0 };
      temaBreakdown[q.tema] = {
        correct: prev.correct + (ok ? 1 : 0),
        total: prev.total + 1,
      };
      if (sel) {
        onRecordAttempt({
          question: q,
          selected: sel,
          timeMs: Math.round((durationSec / Math.max(1, list.length)) * 1000),
          usedHint: false,
          mode: 'simulado',
        });
      }
    });

    const score20 = Math.round((correctCount / Math.max(1, list.length)) * 200) / 10;
    onFinishSimulado({
      disciplina: disciplinaLabel,
      totalQuestions: list.length,
      correctCount,
      score20,
      durationSec,
      avgSecPerQuestion: Math.round(durationSec / Math.max(1, list.length)),
      temaBreakdown,
    });
  }, [simuladoSubmitted, list, selections, onRecordAttempt, onFinishSimulado, disciplinaLabel]);

  useEffect(() => {
    if (mode === 'simulado' && simuladoSubmitted) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (mode === 'simulado' && durationLimitSec && next >= durationLimitSec) {
          submitSimulado();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, simuladoSubmitted, durationLimitSec, submitSimulado]);

  const handleSelectOption = (letter: OptionLetter) => {
    if (isChecked) return;
    setSelections((prev) => ({ ...prev, [currentQuestion.id]: letter }));
  };

  const handleConfirmAnswer = useCallback(
    (forcedLetter?: OptionLetter) => {
      const choice = forcedLetter ?? selected;
      if (isChecked) return;
      if (!choice) {
        setTimedOutMap((prev) => ({ ...prev, [currentQuestion.id]: true }));
        setCheckedMap((prev) => ({ ...prev, [currentQuestion.id]: true }));
        return;
      }
      const timeMs = Math.max(1000, Date.now() - questionStartRef.current);
      setCheckedMap((prev) => ({ ...prev, [currentQuestion.id]: true }));
      onRecordAttempt({
        question: currentQuestion,
        selected: choice,
        timeMs,
        usedHint: currentHintLevel > 0,
        mode: mode === 'erros' ? 'erros' : 'treino',
      });
    },
    [selected, isChecked, currentQuestion, currentHintLevel, mode, onRecordAttempt]
  );

  // Per-question countdown challenge
  useEffect(() => {
    if (mode === 'simulado' || isChecked || perQuestionLimitSec <= 0) return;
    const id = window.setInterval(() => {
      setQTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, isChecked, perQuestionLimitSec, currentQuestion.id]);

  useEffect(() => {
    if (mode !== 'simulado' && perQuestionLimitSec > 0 && qTimeLeft === 0 && !isChecked) {
      setTimedOutMap((prev) => ({ ...prev, [currentQuestion.id]: true }));
      handleConfirmAnswer(selected);
    }
  }, [qTimeLeft, perQuestionLimitSec, mode, isChecked, currentQuestion.id, selected, handleConfirmAnswer]);

  const handleGenerateVariation = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          disciplina: currentDisciplina,
          tema: currentQuestion.tema,
          baseEnunciado: currentQuestion.enunciado,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.question) {
        setGenError(data?.error || 'Não foi possível gerar variação agora.');
        return;
      }
      const newQ = data.question as Question;
      onAddCustomQuestion(newQ);
      setList((prev) => {
        const next = [...prev];
        next.splice(currentIdx + 1, 0, newQ);
        return next;
      });
      setCurrentIdx((idx) => idx + 1);
    } catch {
      setGenError('Sem ligação ao servidor. Continua a treinar offline!');
    } finally {
      setGenerating(false);
    }
  };

  const answeredCount = list.filter((q) => !!selections[q.id]).length;
  const remainingSec = durationLimitSec ? Math.max(0, durationLimitSec - elapsedSec) : elapsedSec;

  const iscaForSelected =
    isChecked && selected && selected !== currentQuestion.correta
      ? currentQuestion.iscas[selected] ||
        `Cuidado com ${currentQuestion.categoriaErro.toLowerCase()}. Revê os passos abaixo para não caíres nesta armadilha outra vez.`
      : null;

  const simuladoCorrectCount = simuladoSubmitted
    ? list.filter((q) => selections[q.id] === q.correta).length
    : 0;
  const simuladoScore20 = simuladoSubmitted
    ? Math.round((simuladoCorrectCount / Math.max(1, list.length)) * 200) / 10
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Session Bar */}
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
            <h1 className="font-display font-semibold text-base sm:text-lg text-[#0F1729] dark:text-[#F1F5F9] truncate">
              {title}
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
              Questão {currentIdx + 1} de {list.length} · {answeredCount} marcadas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {mode !== 'simulado' && perQuestionLimitSec > 0 && (
            <div
              className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl border font-mono text-sm font-semibold tabular-nums ${
                isChecked
                  ? 'border-[#E2E6EC] dark:border-[#222E3F] bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B]'
                  : qTimeLeft <= 10
                    ? 'border-[#C83232]/40 bg-[#C83232]/10 text-[#C83232] dark:text-[#F87171]'
                    : qTimeLeft <= 20
                      ? 'border-[#B45309]/40 bg-[#B45309]/10 text-[#B45309] dark:text-[#FBBF24]'
                      : 'border-[#0D7A5F]/40 bg-[#0D7A5F]/10 text-[#0D7A5F] dark:text-[#34D399]'
              }`}
            >
              <Clock className="w-4 h-4 opacity-75" />
              <span>{isTimedOut ? '0s' : `${qTimeLeft}s`}</span>
            </div>
          )}

          {showTimer && !(mode !== 'simulado' && perQuestionLimitSec > 0) && (
            <div
              className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl border font-mono text-sm font-semibold tabular-nums ${
                mode === 'simulado' && durationLimitSec && remainingSec < 180 && !simuladoSubmitted
                  ? 'border-[#C83232]/40 bg-[#C83232]/10 text-[#C83232] dark:text-[#F87171]'
                  : 'border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] text-[#0F1729] dark:text-[#F1F5F9]'
              }`}
            >
              <Clock className="w-4 h-4 opacity-75" />
              <span>{formatTime(remainingSec)}</span>
            </div>
          )}

          {mode === 'simulado' && !simuladoSubmitted && (
            <button
              type="button"
              onClick={submitSimulado}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F1729] text-white dark:bg-[#F1F5F9] dark:text-[#0F1729] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              Entregar prova
            </button>
          )}
        </div>
      </div>

      {/* Simulado Result Summary Banner */}
      {simuladoSubmitted && (
        <section className="rounded-2xl border-2 border-[#0D7A5F] bg-white dark:bg-[#131B26] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399]">
              Prova corrigida
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
              {simuladoScore20.toFixed(1).replace('.', ',')} / 20 valores
            </h2>
            <p className="mt-1 text-sm text-[#526071] dark:text-[#94A3B8]">
              Acertaste <strong>{simuladoCorrectCount}</strong> de <strong>{list.length}</strong> em{' '}
              {formatTime(elapsedSec)}. Navega abaixo pelas questões para rever todas as iscas!
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="min-h-[44px] px-5 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] cursor-pointer whitespace-nowrap"
          >
            Voltar ao painel
          </button>
        </section>
      )}

      {/* Main 2-column Layout (or Reading Split Pane + Question when textoBase is open on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop side-by-side Reading Pane when open */}
        {textoBase && showPassage && (
          <aside className="hidden lg:block lg:col-span-5 sticky top-20 rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 max-h-[calc(100vh-7rem)] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EDF0F4] dark:border-[#1E293B]">
              <div>
                <p className="text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399]">
                  Texto-base
                </p>
                <h2 className="font-display text-lg font-bold text-[#0F1729] dark:text-[#F1F5F9]">
                  {textoBase.titulo}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {textoBase.fonte}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPassage(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shrink-0"
                aria-label="Fechar texto-base"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3.5 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
              {textoBase.paragrafos.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </aside>
        )}

        {/* Question Card + Optical Sheet */}
        <article
          className={`${
            textoBase && showPassage ? 'lg:col-span-7' : 'lg:col-span-8'
          } rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] overflow-hidden`}
        >
          {mode !== 'simulado' && perQuestionLimitSec > 0 && !isChecked && (
            <div className="h-1.5 w-full bg-[#EDF0F4] dark:bg-[#1E293B]">
              <div
                className={`h-full transition-all duration-1000 ease-linear ${
                  qTimeLeft <= 10
                    ? 'bg-[#C83232]'
                    : qTimeLeft <= 20
                      ? 'bg-[#B45309]'
                      : 'bg-[#0D7A5F]'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, (qTimeLeft / perQuestionLimitSec) * 100))}%` }}
              />
            </div>
          )}
          <div className="p-5 sm:p-8 space-y-6">
          {/* Metadata row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EDF0F4] dark:border-[#1E293B]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
              <span className="text-[#0D7A5F] dark:text-[#34D399] font-semibold">
                {currentDisciplina}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0F1729] dark:text-[#F1F5F9] font-semibold">
                {currentQuestion.tema}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.prova}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.dificuldade}</span>
            </div>

            <button
              type="button"
              onClick={() =>
                setFlaggedMap((prev) => ({
                  ...prev,
                  [currentQuestion.id]: !prev[currentQuestion.id],
                }))
              }
              className={`min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isFlagged
                  ? 'bg-[#B45309]/10 text-[#B45309] dark:text-[#FBBF24]'
                  : 'text-[#64748B] hover:text-[#0F1729] dark:text-[#94A3B8] dark:hover:text-white'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{isFlagged ? 'Marcada' : 'Marcar'}</span>
            </button>
          </div>

          {/* Reading Passage Toggle Button (for Português II Q41-49, Q57-58) */}
          {textoBase && (
            <button
              type="button"
              onClick={() => setShowPassage((v) => !v)}
              className={`w-full sm:w-auto min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                showPassage
                  ? 'border-[#0D7A5F] bg-[#0D7A5F]/10 text-[#0D7A5F] dark:text-[#34D399]'
                  : 'border-[#CBD5E1] dark:border-[#334155] bg-[#F7F8FA] dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] hover:border-[#0D7A5F]'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>
                {showPassage
                  ? `Esconder texto: ${textoBase.titulo}`
                  : `Ler texto: ${textoBase.titulo}`}
              </span>
            </button>
          )}

          {/* Question Statement (supports multi-line enunciados cleanly) */}
          <div className="text-base sm:text-lg leading-relaxed text-[#0F1729] dark:text-[#F1F5F9] font-medium whitespace-pre-line">
            <MathText text={currentQuestion.enunciado} />
          </div>

          {/* Embedded Chart / Graph (bar, line, pie, function plot) */}
          {currentQuestion.grafico && (
            <QuestionChart chart={currentQuestion.grafico} />
          )}

          {/* Hints Bar */}
          {mode !== 'simulado' && !isChecked && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setHintLevel((prev) => ({
                      ...prev,
                      [currentQuestion.id]: Math.max(prev[currentQuestion.id] || 0, 1),
                    }))
                  }
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#B45309]/8 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{guided ? 'Dica 1' : 'Ver Dica 1'}</span>
                </button>

                {currentHintLevel >= 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setHintLevel((prev) => ({
                        ...prev,
                        [currentQuestion.id]: 2,
                      }))
                    }
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#B45309]/8 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Dica 2 (1º passo)</span>
                  </button>
                )}
              </div>

              {currentHintLevel >= 1 && (
                <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/20 border border-[#F59E0B]/30 p-4 text-sm text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                  <strong>Dica 1:</strong> <MathText text={currentQuestion.dica1} />
                </div>
              )}

              {currentHintLevel >= 2 && (
                <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/20 border border-[#F59E0B]/30 p-4 text-sm text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                  <strong>Dica 2:</strong> <MathText text={currentQuestion.dica2} />
                </div>
              )}
            </div>
          )}

          {/* Optical Sheet Options A-E */}
          <div className="space-y-2.5" role="radiogroup" aria-label="Alternativas da folha óptica">
            {OPTION_LETTERS.map((letter) => {
              const isSelected = selected === letter;
              const isAnswer = currentQuestion.correta === letter;

              let rowClass =
                'border-[#E2E6EC] dark:border-[#222E3F] bg-[#FBFDFE] dark:bg-[#0F1620] hover:border-[#94A3B8] dark:hover:border-[#475569]';
              let bubbleClass =
                'border-[#0F1729]/45 dark:border-[#CBD5E1]/50 text-[#0F1729] dark:text-[#F1F5F9] bg-transparent';

              if (!isChecked && isSelected) {
                rowClass =
                  'border-[#0F1729] dark:border-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B]';
                bubbleClass =
                  'border-[#0F1729] bg-[#0F1729] text-white dark:border-[#F1F5F9] dark:bg-[#F1F5F9] dark:text-[#0F1729]';
              } else if (isChecked && isAnswer) {
                rowClass =
                  'border-[#0D7A5F] bg-[#0D7A5F]/10 dark:bg-[#0D7A5F]/20';
                bubbleClass =
                  'border-[#0D7A5F] bg-[#0D7A5F] text-white';
              } else if (isChecked && isSelected && !isAnswer) {
                rowClass =
                  'border-[#C83232] bg-[#C83232]/10 dark:bg-[#C83232]/20';
                bubbleClass =
                  'border-[#C83232] bg-[#C83232] text-white';
              }

              return (
                <button
                  key={letter}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isChecked}
                  onClick={() => handleSelectOption(letter)}
                  className={`w-full min-h-[58px] px-4 py-3 rounded-xl border flex items-center gap-4 text-left transition-all ${
                    isChecked ? 'cursor-default' : 'cursor-pointer active:scale-[0.995]'
                  } ${rowClass}`}
                >
                  <span
                    className={`w-9 h-9 rounded-full border-2 font-mono text-sm font-semibold flex items-center justify-center shrink-0 transition-colors ${bubbleClass}`}
                  >
                    {letter}
                  </span>

                  <span className="flex-1 text-sm sm:text-base text-[#0F1729] dark:text-[#F1F5F9] overflow-x-auto leading-snug">
                    <MathText text={currentQuestion.opcoes[letter]} />
                  </span>

                  {isChecked && isAnswer && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399] shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Correta</span>
                    </span>
                  )}
                  {isChecked && isSelected && !isAnswer && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83232] dark:text-[#F87171] shrink-0">
                      <XCircle className="w-4 h-4" />
                      <span className="hidden sm:inline">Tua escolha</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Primary Confirm / Navigation */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="min-h-[44px] px-4 rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] text-sm font-medium text-[#334155] dark:text-[#CBD5E1] disabled:opacity-35 hover:bg-[#F7F8FA] dark:hover:bg-[#1E293B] inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>

            {mode !== 'simulado' && !isChecked ? (
              <button
                type="button"
                disabled={!selected}
                onClick={() => handleConfirmAnswer()}
                className="min-h-[48px] px-6 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                Confirmar resposta
              </button>
            ) : currentIdx < list.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(list.length - 1, i + 1))}
                className="min-h-[48px] px-6 rounded-xl bg-[#0F1729] text-white dark:bg-[#F1F5F9] dark:text-[#0F1729] text-sm font-semibold hover:opacity-90 inline-flex items-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <span>Próxima questão</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : mode === 'simulado' && !simuladoSubmitted ? (
              <button
                type="button"
                onClick={submitSimulado}
                className="min-h-[48px] px-6 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] transition-colors cursor-pointer whitespace-nowrap"
              >
                Entregar prova
              </button>
            ) : (
              <button
                type="button"
                onClick={onExit}
                className="min-h-[48px] px-6 rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] transition-colors cursor-pointer whitespace-nowrap"
              >
                Terminar sessão
              </button>
            )}
          </div>

          {/* Correção Inteligente */}
          {isChecked && (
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
                      : isTimedOut && !selected
                        ? 'Tempo esgotado!'
                        : selected
                          ? `Caíste na isca da Letra ${selected}!`
                          : 'Questão em branco'}
                  </h2>
                  <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8] mt-0.5">
                    Resposta certa: Letra {currentQuestion.correta} · Tipo de armadilha:{' '}
                    {currentQuestion.categoriaErro}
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
                  {currentQuestion.passos.map((passo, i) => (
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

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setShowBaby((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className="min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131B26] text-xs sm:text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#1E293B] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Baby className="w-4 h-4 text-[#0D7A5F] dark:text-[#34D399]" />
                  <span>
                    {isBabyOpen ? 'Esconder explicação simples' : 'Explicar como se fosse bebé'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerateVariation}
                  className="min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131B26] text-xs sm:text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#1E293B] inline-flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Shuffle className="w-4 h-4 text-[#0D7A5F] dark:text-[#34D399]" />
                  )}
                  <span>{generating ? 'A criar variação...' : 'Gerar questão parecida'}</span>
                </button>
              </div>

              {genError && (
                <p className="text-xs text-[#C83232] dark:text-[#F87171]">{genError}</p>
              )}

              {isBabyOpen && (
                <div className="rounded-xl bg-white dark:bg-[#0C1118] border border-[#E2E6EC] dark:border-[#222E3F] p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399]">
                    Explicação simples (Modo Bebé)
                  </p>
                  <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    <MathText text={currentQuestion.modo_bebe} />
                  </p>
                </div>
              )}
            </section>
          )}
          </div>
        </article>

        {/* Optical Sheet Map (Hidden on desktop while reading pane is open to keep 2-col clean, accessible below!) */}
        <aside
          className={`${
            textoBase && showPassage ? 'lg:col-span-12' : 'lg:col-span-4'
          } rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5 space-y-4`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-sm text-[#0F1729] dark:text-[#F1F5F9]">
              Mapa da folha óptica
            </h2>
            <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              {answeredCount}/{list.length}
            </span>
          </div>

          <div
            className={`grid gap-2 ${
              textoBase && showPassage
                ? 'grid-cols-6 sm:grid-cols-10 lg:grid-cols-12'
                : 'grid-cols-5 sm:grid-cols-8 lg:grid-cols-5'
            }`}
          >
            {list.map((q, idx) => {
              const sel = selections[q.id];
              const qChecked = mode === 'simulado' ? simuladoSubmitted : !!checkedMap[q.id];
              const qOk = qChecked && sel === q.correta;
              const qWrong = qChecked && sel && sel !== q.correta;
              const qFlag = !!flaggedMap[q.id];
              const isCurrent = idx === currentIdx;

              let btnStyle =
                'border-[#E2E6EC] dark:border-[#222E3F] text-[#526071] dark:text-[#94A3B8] bg-[#F7F8FA] dark:bg-[#0C1118]';
              if (qOk) {
                btnStyle = 'border-[#0D7A5F] bg-[#0D7A5F] text-white';
              } else if (qWrong) {
                btnStyle = 'border-[#C83232] bg-[#C83232] text-white';
              } else if (sel) {
                btnStyle =
                  'border-[#0F1729] bg-[#0F1729] text-white dark:border-[#F1F5F9] dark:bg-[#F1F5F9] dark:text-[#0F1729]';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`relative min-h-[42px] rounded-xl border font-mono text-xs font-semibold tabular-nums transition-all cursor-pointer ${btnStyle} ${
                    isCurrent ? 'ring-2 ring-[#0D7A5F] ring-offset-2 dark:ring-offset-[#131B26]' : ''
                  }`}
                  aria-label={`Ir para questão ${q.numeroOriginal ?? idx + 1}`}
                >
                  {q.numeroOriginal ?? idx + 1}
                  {qFlag && (
                    <span
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#F59E0B]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#EDF0F4] dark:border-[#1E293B] space-y-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <div className="flex items-center justify-between">
              <span>Modo atual</span>
              <span className="font-medium text-[#0F1729] dark:text-[#F1F5F9]">
                {mode === 'simulado' ? 'Simulado' : guided ? 'Guiado' : 'Sem dica'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Armadilha clássica</span>
              <span className="font-medium text-[#0F1729] dark:text-[#F1F5F9] truncate max-w-[180px]">
                {currentQuestion.categoriaErro}
              </span>
            </div>
          </div>

          {currentIdx < list.length - 1 && (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(list.length - 1, i + 1))}
              className="w-full min-h-[40px] rounded-xl border border-[#E2E6EC] dark:border-[#222E3F] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>
                Saltar para #{list[currentIdx + 1]?.numeroOriginal ?? currentIdx + 2}
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </aside>
      </div>

      {/* Mobile Reading Passage Slide-Over Sheet */}
      {textoBase && showPassage && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="passage-mobile-title"
        >
          <div className="bg-white dark:bg-[#131B26] rounded-t-3xl border-t border-[#E2E6EC] dark:border-[#222E3F] max-h-[82vh] flex flex-col shadow-2xl">
            <div className="pt-3 pb-2 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-[#CBD5E1] dark:bg-[#475569]" />
            </div>
            <div className="px-5 pb-3 border-b border-[#EDF0F4] dark:border-[#1E293B] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399]">
                  Texto-base
                </p>
                <h2
                  id="passage-mobile-title"
                  className="font-display text-lg font-bold text-[#0F1729] dark:text-[#F1F5F9]"
                >
                  {textoBase.titulo}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{textoBase.fonte}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPassage(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shrink-0"
                aria-label="Fechar texto"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3.5 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
              {textoBase.paragrafos.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
            <div className="p-4 border-t border-[#EDF0F4] dark:border-[#1E293B]">
              <button
                type="button"
                onClick={() => setShowPassage(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold cursor-pointer"
              >
                Voltar à questão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
