export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export type Disciplina = 'Matemática II' | 'Português II';

export type TemaMatematica =
  | 'Módulo'
  | 'Radicais'
  | 'Funções'
  | 'Limites'
  | 'Derivadas'
  | 'Combinatória'
  | 'Lógica'
  | 'PA/PG'
  | 'Percentagem e Gráficos';

export type TemaPortugues =
  | 'Interpretação'
  | 'Pontuação'
  | 'Morfologia e Sintaxe'
  | 'Literatura'
  | 'Orações'
  | 'Tipologia Textual';

export type Tema = TemaMatematica | TemaPortugues;

export type AnoProva = 2020 | 2021 | 2025 | 2026 | 2027;

export type CategoriaErro =
  | 'Sinal'
  | 'Extremos e Intervalos'
  | 'Racionalização'
  | 'Simplificação'
  | 'Fórmula ou Conceito'
  | 'Percentagem e Gráficos'
  | 'Leitura'
  | 'Interpretação'
  | 'Orações e Conectivos'
  | 'Literatura'
  | 'Morfologia e Sintaxe'
  | 'Pontuação';

export type Dificuldade = 'Fácil' | 'Média' | 'Difícil';

export interface TextoBase {
  id: string;
  titulo: string;
  fonte: string;
  paragrafos: string[];
}

export interface BarChartData {
  type: 'bar';
  title: string;
  subtitle?: string;
  unit?: string;
  yMax?: number;
  yStep?: number;
  items: { label: string; value: number; highlight?: boolean }[];
}

export interface LineChartData {
  type: 'line';
  title: string;
  subtitle?: string;
  xLabel?: string;
  yLabel?: string;
  unit?: string;
  yMin?: number;
  yMax?: number;
  yStep?: number;
  points: { label: string; value: number; highlight?: boolean }[];
}

export interface PieChartData {
  type: 'pie';
  title: string;
  subtitle?: string;
  unit?: string;
  totalLabel?: string;
  slices: { label: string; value: number }[];
}

export interface FunctionPlotData {
  type: 'function';
  title: string;
  subtitle?: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xStep?: number;
  yStep?: number;
  curve: [number, number][];
  secondaryCurve?: [number, number][];
  curveLabel?: string;
  secondaryLabel?: string;
  keyPoints?: { x: number; y: number; label: string; hollow?: boolean }[];
}

export type QuestionChartData =
  | BarChartData
  | LineChartData
  | PieChartData
  | FunctionPlotData;

export interface Question {
  id: string;
  disciplina?: Disciplina;
  ano: AnoProva;
  prova: string;
  numeroOriginal?: number;
  tema: Tema;
  textoBaseId?: string;
  grafico?: QuestionChartData;
  dificuldade: Dificuldade;
  categoriaErro: CategoriaErro;
  enunciado: string;
  opcoes: Record<OptionLetter, string>;
  correta: OptionLetter;
  iscas: Partial<Record<OptionLetter, string>>;
  passos: string[];
  modo_bebe: string;
  dica1: string;
  dica2: string;
  geradaPorIA?: boolean;
}

export interface AttemptRecord {
  questionId: string;
  disciplina?: Disciplina;
  tema: Tema;
  selected: OptionLetter;
  correct: boolean;
  categoriaErro: CategoriaErro;
  iscaTexto?: string;
  timeMs: number;
  timestamp: number;
  usedHint: boolean;
  mode: 'treino' | 'simulado' | 'erros';
}

export interface ErrorEntry {
  questionId: string;
  disciplina?: Disciplina;
  tema: Tema;
  categoriaErro: CategoriaErro;
  wrongLetter: OptionLetter;
  iscaTexto: string;
  count: number;
  lastAt: number;
  mastered: boolean;
  /** Spaced repetition stage: 0 = new/reset, 1 = next in 1d, 2 = next in 3d, 3 = next in 7d */
  reviewStage?: 0 | 1 | 2 | 3;
  /** Epoch ms timestamp when this error is next due for review */
  nextReviewAt?: number;
}

export interface SimuladoRecord {
  id: string;
  disciplina?: Disciplina | 'Misto';
  date: number;
  totalQuestions: number;
  correctCount: number;
  score20: number;
  durationSec: number;
  avgSecPerQuestion: number;
  temaBreakdown: Partial<Record<Tema, { correct: number; total: number }>>;
}

export interface StudyDayLog {
  dateKey: string;
  answered: number;
  correct: number;
}

export interface AppState {
  profileName: string;
  theme: 'light' | 'dark';
  attempts: AttemptRecord[];
  errors: Record<string, ErrorEntry>;
  simulados: SimuladoRecord[];
  dailyLogs: Record<string, StudyDayLog>;
  customQuestions: Question[];
  saveGameChecklist: {
    papelEmBranco: boolean;
    reviseiIscas: boolean;
    foco10Min: boolean;
    lastResetDate: string;
  };
  streakOverride?: number;
  lastActiveSession?: {
    tema: Tema | 'Todos';
    ano: AnoProva | 'Todos';
    index: number;
  };
}

export type AppTab = 'inicio' | 'treinar' | 'simulado' | 'erros' | 'resumos' | 'estatisticas';

export const ALL_DISCIPLINAS: Disciplina[] = ['Matemática II', 'Português II'];

export const TEMAS_MATEMATICA: TemaMatematica[] = [
  'Módulo',
  'Radicais',
  'Funções',
  'Limites',
  'Derivadas',
  'Combinatória',
  'Lógica',
  'PA/PG',
  'Percentagem e Gráficos',
];

export const TEMAS_PORTUGUES: TemaPortugues[] = [
  'Interpretação',
  'Pontuação',
  'Morfologia e Sintaxe',
  'Literatura',
  'Orações',
  'Tipologia Textual',
];

export const ALL_TEMAS: Tema[] = [...TEMAS_MATEMATICA, ...TEMAS_PORTUGUES];

export const ALL_ANOS: AnoProva[] = [2020, 2021, 2025, 2026, 2027];

export const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

export const ERROR_CATEGORIES_MATEMATICA: CategoriaErro[] = [
  'Sinal',
  'Extremos e Intervalos',
  'Racionalização',
  'Simplificação',
  'Fórmula ou Conceito',
  'Percentagem e Gráficos',
  'Leitura',
];

export const ERROR_CATEGORIES_PORTUGUES: CategoriaErro[] = [
  'Interpretação',
  'Orações e Conectivos',
  'Literatura',
  'Morfologia e Sintaxe',
  'Pontuação',
  'Leitura',
];

export const ALL_ERROR_CATEGORIES: CategoriaErro[] = [
  ...ERROR_CATEGORIES_MATEMATICA,
  'Interpretação',
  'Orações e Conectivos',
  'Literatura',
  'Morfologia e Sintaxe',
  'Pontuação',
];

export function getQuestionDisciplina(q: Pick<Question, 'disciplina' | 'tema'>): Disciplina {
  if (q.disciplina) return q.disciplina;
  return (TEMAS_PORTUGUES as string[]).includes(q.tema) ? 'Português II' : 'Matemática II';
}
