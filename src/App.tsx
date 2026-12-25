import { useRef, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardList,
  Home,
  Timer,
  X,
} from 'lucide-react';
import { AppTab, Disciplina, getQuestionDisciplina, Question, Tema } from './types';
import { useAppState } from './hooks/useAppState';
import { buildTrainingQueue, getBlockedWrongIds, shuffleQuestions } from './utils/shuffle';
import { DashboardView } from './components/DashboardView';
import { PracticeSetupView } from './components/PracticeSetupView';
import { QuestionSessionView } from './components/QuestionSessionView';
import { InfinitePracticeView } from './components/InfinitePracticeView';
import { ErrorNotebookView } from './components/ErrorNotebookView';
import { StatsView } from './components/StatsView';
import { ResumosView } from './components/ResumosView';
import { OfflineBanner } from './components/OfflineBanner';

interface ActiveSession {
  id: number;
  questions: Question[];
  title: string;
  disciplinaLabel: Disciplina | 'Misto';
  guided: boolean;
  showTimer: boolean;
  mode: 'treino' | 'simulado' | 'erros';
  durationLimitSec?: number;
  perQuestionLimitSec?: number;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'treinar', label: 'Treinar', icon: BookOpen },
  { id: 'resumos', label: 'Resumos', icon: BookMarked },
  { id: 'simulado', label: 'Simulado', icon: Timer },
  { id: 'erros', label: 'Erros', icon: ClipboardList },
  { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
];

const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) => item.id !== 'resumos');

export default function App() {
  const {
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
    resetProgress,
    exportBackup,
    importBackup,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<AppTab>('inicio');
  const [practiceDisc, setPracticeDisc] = useState<Disciplina | 'Ambas'>('Ambas');
  const [practiceTema, setPracticeTema] = useState<Tema | 'Todos'>('Todos');
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [infiniteConfig, setInfiniteConfig] = useState<{
    id: number;
    disciplina: Disciplina | 'Misto';
    tema: Tema | 'Aleatório';
    onlyErrors: boolean;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const sessionIdRef = useRef(0);

  const openSession = (config: Omit<ActiveSession, 'id'>) => {
    sessionIdRef.current += 1;
    setInfiniteConfig(null);
    setSession({ ...config, id: sessionIdRef.current });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInfinite = (
    disciplina: Disciplina | 'Misto' = 'Misto',
    tema: Tema | 'Aleatório' = 'Aleatório',
    onlyErrors = false
  ) => {
    sessionIdRef.current += 1;
    setSession(null);
    setNotice(null);
    setInfiniteConfig({ id: sessionIdRef.current, disciplina, tema, onlyErrors });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTab = (tab: AppTab) => {
    setSession(null);
    setInfiniteConfig(null);
    setNotice(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrainDisciplina = (disciplina: Disciplina) => {
    const rawPool = allQuestions.filter((q) => getQuestionDisciplina(q) === disciplina);
    const { unseenQuestions, excludedWrongCount } = buildTrainingQueue(
      rawPool,
      state.errors,
      state.attempts
    );

    if (unseenQuestions.length === 0) {
      if (excludedWrongCount >= rawPool.length && rawPool.length > 0) {
        setNotice(
          `Todas as questões pendentes de ${disciplina} estão no Caderno de Erros. Revê-as aqui quando quiseres.`
        );
        setActiveTab('erros');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      openInfinite(disciplina, 'Aleatório', false);
      setNotice(
        `Já respondeste a todas as questões base de ${disciplina} sem repetir! Abrimos o Modo Infinito com exercícios novos.`
      );
      return;
    }

    setNotice(
      excludedWrongCount > 0
        ? `Só questões novas e baralhadas · ${excludedWrongCount} ${
            excludedWrongCount === 1 ? 'questão errada foi saltada' : 'questões erradas foram saltadas'
          } (guardadas no Caderno de Erros).`
        : null
    );
    openSession({
      questions: unseenQuestions,
      title:
        disciplina === 'Português II'
          ? 'Português II · Aleatório'
          : 'Matemática II · Aleatório',
      disciplinaLabel: disciplina,
      guided: false,
      showTimer: true,
      mode: 'treino',
    });
  };

  const handleTrainTema = (tema: Tema) => {
    const rawPool = allQuestions.filter((q) => q.tema === tema);
    if (rawPool.length === 0) {
      setPracticeTema(tema);
      navigateTab('treinar');
      return;
    }

    const disc = getQuestionDisciplina(rawPool[0]);
    const { unseenQuestions, excludedWrongCount } = buildTrainingQueue(
      rawPool,
      state.errors,
      state.attempts
    );

    if (unseenQuestions.length === 0) {
      if (excludedWrongCount >= rawPool.length) {
        setNotice(
          `As questões que erraste em ${tema} não voltam ao treino normal. Estão guardadas aqui no Caderno de Erros!`
        );
        setActiveTab('erros');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      openInfinite(disc, tema, false);
      setNotice(
        `Já concluíste todas as questões base de ${tema} sem repetir! Abrimos o Modo Infinito com exercícios inéditos deste tema.`
      );
      return;
    }

    setNotice(
      excludedWrongCount > 0
        ? `Só questões novas · ${excludedWrongCount} ${
            excludedWrongCount === 1 ? 'errada saltada' : 'erradas saltadas'
          } (guardadas no Caderno de Erros).`
        : null
    );
    openSession({
      questions: unseenQuestions,
      title: `${disc} · ${tema}`,
      disciplinaLabel: disc,
      guided: false,
      showTimer: true,
      mode: 'treino',
    });
  };

  const handleContinueTraining = () => {
    const orderedTopics = [...topicStats].sort((a, b) => a.masteryPct - b.masteryPct);
    const nextTopic = orderedTopics.find((t) => {
      const pool = allQuestions.filter((q) => q.tema === t.tema);
      const { unseenQuestions } = buildTrainingQueue(pool, state.errors, state.attempts);
      return unseenQuestions.length > 0;
    });

    if (nextTopic) {
      handleTrainTema(nextTopic.tema);
    } else {
      const blockedWrongIds = getBlockedWrongIds(state.errors, state.attempts);
      const weakQuestions = shuffleQuestions(
        allQuestions.filter((q) => blockedWrongIds.has(q.id))
      );
      if (weakQuestions.length > 0) {
        handleTrainWeakPoints(weakQuestions);
      } else {
        openInfinite('Misto', 'Aleatório', false);
        setNotice('Já fizeste todas as questões base! Abrimos o Modo Infinito com exercícios inéditos.');
      }
    }
  };

  const handleTrainWeakPoints = (weakQuestions: Question[]) => {
    if (weakQuestions.length === 0) return;
    setNotice(null);
    openSession({
      questions: shuffleQuestions(weakQuestions),
      title: 'Revisão de pontos fracos',
      disciplinaLabel: 'Misto',
      guided: true,
      showTimer: false,
      mode: 'erros',
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] flex flex-col">
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/90 dark:bg-[#0C1118]/90 backdrop-blur-md border-b border-[#E2E6EC] dark:border-[#222E3F]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTab('inicio')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F1729] dark:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Possiano Estuda
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const active = !session && !infiniteConfig && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#0D7A5F] dark:text-[#34D399]'
                      : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {item.label}
                  {item.id === 'erros' && overallStats.pendingErrorsCount > 0 && (
                    <span className="ml-1 font-mono text-xs text-[#C83232] dark:text-[#F87171] tabular-nums">
                      ({overallStats.pendingErrorsCount})
                    </span>
                  )}
                  {active && (
                    <span
                      className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-[#0D7A5F] dark:bg-[#34D399]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleContinueTraining}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0D7A5F] text-white text-xs sm:text-sm font-semibold hover:bg-[#0A624C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Treinar agora
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {notice && (
          <div className="mb-5 rounded-xl border border-[#0D7A5F]/30 bg-[#0D7A5F]/[0.07] dark:bg-[#0D7A5F]/15 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#0F1729] dark:text-[#E2E8F0]">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {infiniteConfig ? (
          <InfinitePracticeView
            key={infiniteConfig.id}
            initialDisciplina={infiniteConfig.disciplina}
            initialTema={infiniteConfig.tema}
            initialOnlyErrors={infiniteConfig.onlyErrors}
            errors={state.errors}
            onExit={() => setInfiniteConfig(null)}
            onRecordAttempt={recordAttempt}
            onAddCustomQuestion={addCustomQuestion}
          />
        ) : session ? (
          <QuestionSessionView
            key={session.id}
            questions={session.questions}
            title={session.title}
            disciplinaLabel={session.disciplinaLabel}
            guided={session.guided}
            showTimer={session.showTimer}
            mode={session.mode}
            durationLimitSec={session.durationLimitSec}
            perQuestionLimitSec={session.perQuestionLimitSec}
            onExit={() => {
              setSession(null);
              setNotice(null);
            }}
            onRecordAttempt={recordAttempt}
            onFinishSimulado={recordSimulado}
            onAddCustomQuestion={addCustomQuestion}
          />
        ) : activeTab === 'inicio' ? (
          <DashboardView
            profileName={state.profileName}
            theme={state.theme}
            streakDays={streakDays}
            topicStats={topicStats}
            disciplineStats={disciplineStats}
            overallStats={overallStats}
            totalQuestionsCount={allQuestions.length}
            checklist={state.saveGameChecklist}
            onToggleChecklist={toggleChecklist}
            onToggleTheme={toggleTheme}
            onContinueTraining={handleContinueTraining}
            onTrainTema={handleTrainTema}
            onTrainDisciplina={handleTrainDisciplina}
            onOpenSimulado={() => navigateTab('simulado')}
            onOpenErrors={() => navigateTab('erros')}
            onOpenInfinite={openInfinite}
            onOpenResumos={() => navigateTab('resumos')}
          />
        ) : activeTab === 'treinar' ? (
          <PracticeSetupView
            questions={allQuestions}
            errors={state.errors}
            attempts={state.attempts}
            initialDisciplina={practiceDisc}
            initialTema={practiceTema}
            defaultTab="treino"
            onOpenInfinite={openInfinite}
            onStartSession={(config) => {
              setNotice(null);
              openSession(config);
            }}
          />
        ) : activeTab === 'resumos' ? (
          <ResumosView onTrainTema={handleTrainTema} />
        ) : activeTab === 'simulado' ? (
          <PracticeSetupView
            questions={allQuestions}
            errors={state.errors}
            attempts={state.attempts}
            defaultTab="simulado"
            onStartSession={(config) => {
              setNotice(null);
              openSession(config);
            }}
          />
        ) : activeTab === 'erros' ? (
          <ErrorNotebookView
            errors={state.errors}
            questions={allQuestions}
            onToggleMastered={toggleErrorMastered}
            onRemoveError={removeError}
            onTrainWeakPoints={handleTrainWeakPoints}
            onOpenInfiniteErrors={() => openInfinite('Misto', 'Aleatório', true)}
          />
        ) : (
          <StatsView
            profileName={state.profileName}
            onChangeProfileName={setProfileName}
            topicStats={topicStats}
            disciplineStats={disciplineStats}
            simulados={state.simulados}
            overallStats={overallStats}
            onExportBackup={exportBackup}
            onImportBackup={importBackup}
            onResetProgress={resetProgress}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-[#E2E6EC] dark:border-[#222E3F] py-6">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span>Possiano Estuda · Matemática II e Português II · Exames UEM, ISPQ e UniZambeze</span>
          <span>Offline-first · Progresso guardado neste dispositivo</span>
        </div>
      </footer>

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0C1118]/95 backdrop-blur-md border-t border-[#E2E6EC] dark:border-[#222E3F] pb-safe"
        aria-label="Navegação inferior"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = !session && !infiniteConfig && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0D7A5F] dark:text-[#34D399]'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="mt-1 text-[10px] font-medium tracking-tight truncate max-w-[68px]">
                  {item.id === 'estatisticas' ? 'Stats' : item.label}
                </span>
                {item.id === 'erros' && overallStats.pendingErrorsCount > 0 && (
                  <span className="absolute top-1.5 right-[22%] min-w-[16px] h-4 px-1 rounded-full bg-[#C83232] text-white font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {overallStats.pendingErrorsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineBanner />
    </div>
  );
}
