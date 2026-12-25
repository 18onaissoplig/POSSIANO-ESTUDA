import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { Disciplina, SimuladoRecord, Tema } from '../types';

interface TopicStat {
  disciplina: Disciplina;
  tema: Tema;
  totalQuestions: number;
  solvedCount: number;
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
  attemptCount: number;
  accuracy: number;
  masteryPct: number;
  pendingErrors: number;
}

interface StatsViewProps {
  profileName: string;
  onChangeProfileName: (name: string) => void;
  topicStats: TopicStat[];
  disciplineStats: DisciplineStat[];
  simulados: SimuladoRecord[];
  overallStats: {
    totalAttempts: number;
    totalCorrect: number;
    accuracy: number;
    estimatedScore20: number;
    avgSec: number;
    last7Days: {
      dateKey: string;
      dayLabel: string;
      answered: number;
      correct: number;
      accuracy: number;
    }[];
  };
  onExportBackup: () => string;
  onImportBackup: (json: string) => boolean;
  onResetProgress: () => void;
}

export function StatsView({
  profileName,
  onChangeProfileName,
  topicStats,
  disciplineStats,
  simulados,
  overallStats,
  onExportBackup,
  onImportBackup,
  onResetProgress,
}: StatsViewProps) {
  const [nameInput, setNameInput] = useState(profileName);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tableDisc, setTableDisc] = useState<Disciplina | 'Todas'>('Todas');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const maxDayAnswered = Math.max(4, ...overallStats.last7Days.map((d) => d.answered));
  const filteredTopicRows =
    tableDisc === 'Todas'
      ? topicStats
      : topicStats.filter((t) => t.disciplina === tableDisc);

  const handleDownloadBackup = () => {
    const data = onExportBackup();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `possiano-estuda-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Cópia de segurança guardada no dispositivo.');
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result || ''));
      setBackupMsg(
        ok ? 'Progresso restaurado com sucesso!' : 'Ficheiro inválido. Escolhe um backup JSON do Possiano Estuda.'
      );
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1729] dark:text-[#F1F5F9]">
          Estatísticas e simulados
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#526071] dark:text-[#94A3B8]">
          Compara Matemática II e Português II, vê a tua evolução semanal e guarda cópias offline.
        </p>
      </div>

      {/* Discipline Comparison Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {disciplineStats.map((d) => (
          <div
            key={d.disciplina}
            className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                {d.disciplina}
              </h2>
              <span className="font-mono text-sm font-bold text-[#0D7A5F] dark:text-[#34D399] tabular-nums">
                {d.attemptCount > 0 ? `${d.accuracy}% acerto` : 'Sem tentativas'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#EDF0F4] dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0D7A5F] dark:bg-[#10B981] transition-all duration-300"
                style={{ width: `${d.masteryPct}%` }}
              />
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
              {d.solvedCount}/{d.totalQuestions} dominadas · {d.attemptCount} tentativas · {d.pendingErrors} erros pendentes
            </p>
          </div>
        ))}
      </section>

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5">
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Nota estimada</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
            {overallStats.totalAttempts > 0 ? overallStats.estimatedScore20.toFixed(1).replace('.', ',') : '—'}
            <span className="text-sm font-normal text-[#64748B]"> / 20</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5">
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Total respostas</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
            {overallStats.totalAttempts}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5">
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Taxa de acerto</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#0D7A5F] dark:text-[#34D399] tabular-nums">
            {overallStats.totalAttempts > 0 ? `${overallStats.accuracy}%` : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5">
          <p className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">Tempo médio</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-[#0F1729] dark:text-[#F1F5F9] tabular-nums">
            {overallStats.avgSec > 0 ? `${overallStats.avgSec}s` : '—'}
          </p>
        </div>
      </section>

      {/* Weekly Chart + Topic Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 flex flex-col">
          <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
            Evolução nos últimos 7 dias
          </h2>
          <p className="text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5">
            Questões respondidas (verde = certas)
          </p>

          <div className="mt-6 flex-1 flex items-end gap-2.5 min-h-[180px]" role="img" aria-label="Gráfico de barras de questões respondidas nos últimos 7 dias">
            {overallStats.last7Days.map((day) => {
              const totalH = Math.round((day.answered / maxDayAnswered) * 140);
              const correctH =
                day.answered > 0 ? Math.round((day.correct / day.answered) * totalH) : 0;
              return (
                <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-2">
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums h-4">
                    {day.answered > 0 ? day.answered : ''}
                  </span>
                  <div className="w-full max-w-[36px] h-[140px] rounded-lg bg-[#F1F5F9] dark:bg-[#0C1118] flex flex-col justify-end overflow-hidden">
                    {totalH > 0 && (
                      <div
                        className="w-full bg-[#C83232]/30 dark:bg-[#F87171]/35 flex flex-col justify-end transition-all duration-300"
                        style={{ height: `${totalH}px` }}
                      >
                        <div
                          className="w-full bg-[#0D7A5F] dark:bg-[#10B981] transition-all duration-300"
                          style={{ height: `${correctH}px` }}
                        />
                      </div>
                    )}
                  </div>
                  <span className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                    {day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
              Desempenho por tema
            </h2>
            <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E]">
              {(['Todas', 'Matemática II', 'Português II'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTableDisc(d)}
                  className={`px-2.5 py-1 min-h-[32px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    tableDisc === d
                      ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-[#526071] dark:text-[#94A3B8]'
                  }`}
                >
                  {d === 'Todas' ? 'Todas' : d === 'Matemática II' ? 'Mat II' : 'Por II'}
                </button>
              ))}
            </div>
          </div>

          <table className="mt-4 w-full text-left border-collapse min-w-[420px]">
            <thead>
              <tr className="border-b border-[#E2E6EC] dark:border-[#222E3F] text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                <th className="py-2.5 pr-4">Tema</th>
                <th className="py-2.5 px-3 text-right">Tentativas</th>
                <th className="py-2.5 px-3 text-right">Acerto</th>
                <th className="py-2.5 pl-3 text-right">Tempo médio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF0F4] dark:divide-[#1E293B] text-sm">
              {filteredTopicRows.map((row) => (
                <tr key={row.tema}>
                  <td className="py-3 pr-4">
                    <span className="font-medium text-[#0F1729] dark:text-[#F1F5F9] block">
                      {row.tema}
                    </span>
                    <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {row.disciplina}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs text-[#526071] dark:text-[#94A3B8] tabular-nums">
                    {row.attemptCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums">
                    {row.attemptCount > 0 ? (
                      <span
                        className={
                          row.accuracy >= 70
                            ? 'text-[#0D7A5F] dark:text-[#34D399]'
                            : row.accuracy >= 45
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#C83232] dark:text-[#F87171]'
                        }
                      >
                        {row.accuracy}%
                      </span>
                    ) : (
                      <span className="text-[#94A3B8]">—</span>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono text-xs text-[#526071] dark:text-[#94A3B8] tabular-nums">
                    {row.avgSec > 0 ? `${row.avgSec}s` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Simulados History */}
      <section className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6">
        <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
          Histórico de simulados
        </h2>
        {simulados.length === 0 ? (
          <p className="mt-3 text-sm text-[#526071] dark:text-[#94A3B8]">
            Ainda não entregaste nenhum simulado. Vai ao separador <strong>Simulado</strong> para fazer Matemática II, Português II (40q) ou o exame misto.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#EDF0F4] dark:divide-[#1E293B]">
            {simulados.map((s) => (
              <div
                key={s.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm text-[#0F1729] dark:text-[#F1F5F9]">
                    {s.disciplina ? `${s.disciplina} · ` : ''}
                    {s.correctCount}/{s.totalQuestions} certas
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {new Date(s.date).toLocaleDateString('pt-PT', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {Math.round(s.durationSec / 60)} min ({s.avgSecPerQuestion}s/q)
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-[#0D7A5F] dark:text-[#34D399] tabular-nums">
                  {s.score20.toFixed(1).replace('.', ',')}/20
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Profile & Offline Backup */}
      <section className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
            Perfil e cópia offline
          </h2>
          <p className="text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5">
            Os teus dados ficam guardados diretamente neste telemóvel/computador.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onChangeProfileName(nameInput);
            setBackupMsg('Nome atualizado.');
          }}
          className="flex flex-col sm:flex-row gap-3 max-w-md"
        >
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Teu nome"
            className="flex-1 min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F7F8FA] dark:bg-[#0C1118] text-sm text-[#0F1729] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0D7A5F]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#0F1729] text-white dark:bg-[#F1F5F9] dark:text-[#0F1729] text-sm font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            Guardar nome
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EDF0F4] dark:border-[#1E293B]">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-xs sm:text-sm font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118] inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-xs sm:text-sm font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F7F8FA] dark:hover:bg-[#0C1118] inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Importar backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => handleImportFile(e.target.files?.[0])}
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium text-[#C83232] dark:text-[#F87171] hover:bg-[#C83232]/10 inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Limpar progresso</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                  setBackupMsg('Progresso reiniciado.');
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#C83232] text-white text-xs font-semibold cursor-pointer"
              >
                Confirmar limpeza
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3 rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {backupMsg && (
          <p className="text-xs font-medium text-[#0D7A5F] dark:text-[#34D399]">{backupMsg}</p>
        )}
      </section>
    </div>
  );
}
