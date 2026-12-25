import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, BookOpen, Lightbulb, Search } from 'lucide-react';
import { CHEATSHEETS } from '../data/cheatsheets';
import { Disciplina, Tema } from '../types';
import { MathText } from './MathText';

interface ResumosViewProps {
  onTrainTema: (tema: Tema) => void;
}

export function ResumosView({ onTrainTema }: ResumosViewProps) {
  const [selectedDisc, setSelectedDisc] = useState<Disciplina | 'Todas'>('Todas');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEATSHEETS.filter((item) => {
      if (selectedDisc !== 'Todas' && item.disciplina !== selectedDisc) return false;
      if (!q) return true;
      return (
        item.tema.toLowerCase().includes(q) ||
        item.resumoCurto.toLowerCase().includes(q) ||
        item.macetes.some((m) => m.toLowerCase().includes(q)) ||
        item.formulas.some(
          (f) => f.label.toLowerCase().includes(q) || f.formula.toLowerCase().includes(q)
        ) ||
        item.iscaClassica.toLowerCase().includes(q)
      );
    });
  }, [selectedDisc, query]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1729] dark:text-[#F1F5F9]">
          Fórmulas, macetes e resumos
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#526071] dark:text-[#94A3B8] max-w-2xl">
          Folha de consulta rápida para rever antes de entrar no simulado ou quando quiseres refrescar uma regra de Matemática II e Português II.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#E8ECF2] dark:bg-[#16202E] border border-[#DDE3EC] dark:border-[#222E3F] self-start">
          {(['Todas', 'Matemática II', 'Português II'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDisc(d)}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                selectedDisc === d
                  ? 'bg-white dark:bg-[#0C1118] text-[#0F1729] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#0F1729] dark:hover:text-white'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Procurar fórmula, autor ou tema..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131B26] text-sm text-[#0F1729] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0D7A5F]"
          />
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-10 text-center space-y-2">
          <BookOpen className="w-7 h-7 text-[#64748B] mx-auto" />
          <p className="font-display text-base font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
            Nenhum resumo encontrado para “{query}”
          </p>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            Tenta pesquisar por outro tema como Módulo, Limites, Craveirinha ou Orações.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <article
              key={`${item.disciplina}-${item.tema}`}
              className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5 sm:p-6 flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#0D7A5F] dark:text-[#34D399]">
                    {item.disciplina}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#0F1729] dark:text-[#F1F5F9]">
                    {item.tema}
                  </h2>
                  <p className="mt-1 text-sm text-[#526071] dark:text-[#94A3B8] leading-relaxed">
                    <MathText text={item.resumoCurto} />
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTrainTema(item.tema)}
                  className="shrink-0 min-h-[38px] px-3.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F1729] dark:text-[#F1F5F9] hover:border-[#0D7A5F] hover:text-[#0D7A5F] dark:hover:text-[#34D399] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Treinar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Formulas / Key points */}
              <div className="space-y-2">
                {item.formulas.map((f, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#F7F8FA] dark:bg-[#0C1118] border border-[#EDF0F4] dark:border-[#1E293B] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                  >
                    <span className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                      {f.label}
                    </span>
                    <span className="text-sm font-semibold text-[#0F1729] dark:text-[#F1F5F9] overflow-x-auto">
                      <MathText text={f.formula} />
                    </span>
                  </div>
                ))}
              </div>

              {/* Macetes */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Macetes de exame</span>
                </p>
                <ul className="space-y-1.5 text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                  {item.macetes.map((macete, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#0D7A5F] dark:text-[#34D399] font-bold mt-0.5">•</span>
                      <span>
                        <MathText text={macete} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Isca clássica */}
              <div className="mt-auto rounded-xl bg-[#C83232]/[0.06] dark:bg-[#C83232]/15 border border-[#C83232]/20 p-3.5 text-xs sm:text-sm text-[#7F1D1D] dark:text-[#FECACA] leading-relaxed flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#C83232] dark:text-[#F87171] shrink-0 mt-0.5" />
                <span>
                  <strong>Isca clássica:</strong> <MathText text={item.iscaClassica} />
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
