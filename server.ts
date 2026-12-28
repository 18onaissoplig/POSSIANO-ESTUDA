import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const VALID_TEMAS_MATEMATICA = [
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

const VALID_TEMAS_PORTUGUES = [
  'Interpretação',
  'Pontuação',
  'Morfologia e Sintaxe',
  'Literatura',
  'Orações',
  'Tipologia Textual',
];

const VALID_ERROR_CATEGORIES_MAT = [
  'Sinal',
  'Extremos e Intervalos',
  'Racionalização',
  'Simplificação',
  'Fórmula ou Conceito',
  'Percentagem e Gráficos',
  'Leitura',
];

const VALID_ERROR_CATEGORIES_POR = [
  'Interpretação',
  'Orações e Conectivos',
  'Literatura',
  'Morfologia e Sintaxe',
  'Pontuação',
  'Leitura',
];

const VARIATION_ANGLES: Record<string, string[]> = {
  Módulo: [
    'inequação modular simples com regra de sanduíche ($<$) ou ($\\le$) e extremos abertos/fechados',
    'inequação modular com regra de pontas ($>$) ou ($\\ge$)',
    'equação modular $|ax + b| = c$ pedindo soma ou produto das raízes',
    'equação modular com incógnita fora das barras ($|ax + b| = cx + d$) testando condição de existência/raiz estranha',
    'simplificação de expressão com soma ou diferença de módulos num dado intervalo de $x$',
    'inequação ou equação quadrática em $|x|$ usando substituição $t = |x|$',
  ],
  Radicais: [
    'racionalização de denominador simples do tipo $\\frac{a}{\\sqrt{b}}$ com simplificação final',
    'racionalização com conjugado $\\frac{a}{\\sqrt{b} \\pm c}$ ou $\\frac{a}{\\sqrt{b} \\pm \\sqrt{c}}$',
    'soma e subtração de radicais não semelhantes que ficam semelhantes após fatorar',
    'equação irracional simples $\\sqrt{ax + b} = x + c$ testando raízes estranhas',
    'simplificação de produto ou quociente de radicais e potências fracionárias',
  ],
  Funções: [
    'domínio de função com raiz par no numerador e/ou denominador diferente de zero',
    'domínio de função logarítmica $\\log_a(P(x))$ com extremo aberto',
    'função composta $(f \\circ g)(x_0)$ ou $(g \\circ f)(x_0)$',
    'função inversa $f^{-1}(x)$ de função afim ou racional simples',
    'vértice, máximo/mínimo ou contradomínio de função quadrática',
    'estudo de sinal, zeros ou paridade (par/ímpar) de uma função real',
  ],
  Limites: [
    'indeterminação $0/0$ resolvida por fatoração de trinómio ou diferença de quadrados',
    'indeterminação $\\infty/\\infty$ entre funções racionais (graus iguais ou diferentes)',
    'limite trigonométrico notável envolvendo $\\frac{\\sin(ax)}{bx}$ ou $\\frac{\\tan(ax)}{bx}$',
    'indeterminação $0/0$ com radical resolvida multiplicando pelo conjugado',
    'limite exponencial notável com $(1 + \\frac{k}{x})^{mx}$',
  ],
  Derivadas: [
    'derivada de polinómio com termo constante e potências positivas',
    'regra da cadeia aplicada a $(ax + b)^n$, $\\sin(ax+b)$ ou $e^{ax+b}$',
    'regra do produto $(u \\cdot v)\'$ ou quociente $(u/v)\'$',
    'declive ou equação da reta tangente num ponto de abcissa $x_0$',
    'intervalos de monotonia (crescente/decrescente) ou extremos locais usando $f\'(x)$',
  ],
  Combinatória: [
    'combinação $C_n^p$ em problema de escolha de comissões ou grupos (ordem não importa)',
    'arranjo $A_n^p$ ou princípio fundamental da contagem com algarismos distintos/senhas',
    'simplificação de fração com fatoriais $\\frac{n!}{(n-k)!k!}$',
    'anagramas com letras repetidas (permutação com repetição)',
    'probabilidade clássica de Laplace em sorteio de bolas, cartas ou números',
  ],
  Lógica: [
    'negação de quantificadores universais/existenciais ("Todos", "Alguns", "Nenhum")',
    'negação de implicação $p \\Rightarrow q$ (regra MA-NE)',
    'leis de De Morgan aplicadas a conjunção e disjunção',
    'equivalência contrapositiva de uma implicação',
    'valor lógico (V ou F) de proposição composta dadas as valências de $p$ e $q$',
  ],
  'PA/PG': [
    'termo geral $a_n$ de uma progressão aritmética (PA)',
    'soma dos $n$ primeiros termos de uma PA',
    'condição para três termos consecutivos formarem uma PA ou PG',
    'termo geral $a_n$ de uma progressão geométrica (PG)',
    'soma dos infinitos termos de uma PG convergente ($|q| < 1$)',
  ],
  'Percentagem e Gráficos': [
    'desconto ou aumento percentual simples com preços em meticais (MT), distinguindo valor do desconto do preço final',
    'aumentos e descontos sucessivos (ex: +20% e depois -20%) usando fatores multiplicativos',
    'percentagem reversa para descobrir o preço original antes de um aumento ou desconto',
    'variação percentual entre dois valores apresentados numa pequena tabela de barras/anos no enunciado',
    'ângulo central de um setor em gráfico circular ($360^\\circ$) e cálculo de média mensal',
    'juro simples e montante final ($J = Cit$, $M = C + J$) em contexto bancário',
  ],
  Interpretação: [
    'inferência da ideia principal a partir de um microtexto informativo inédito sobre tecnologia/sociedade',
    'identificação do sentido contextual de uma palavra/expressão dentro de um curto trecho inédito',
    'distinção entre facto e opinião num excerto jornalístico/crónica criado agora',
    'identificação da intenção comunicativa do autor num pequeno texto argumentativo inédito',
    'relação de causa e consequência entre ideias de um parágrafo inédito',
  ],
  Pontuação: [
    'função sintática ou estilística da vírgula (isolar aposto, vocativo ou adjunto deslocado)',
    'uso correto ou incorreto de ponto e vírgula ou dois pontos numa frase',
    'uso de aspas (citação, ironia ou estrangeirismo) e travessão',
    'diferença de sentido provocada pela presença ou ausência de vírgula (ex.: oração explicativa vs restritiva)',
  ],
  'Morfologia e Sintaxe': [
    'classificação do sujeito (simples, composto, oculto/subentendido, indeterminado ou inexistente)',
    'função sintática de termos da oração (complemento direto, indireto, circunstancial, nome predicativo do sujeito)',
    'classificação de palavras quanto à acentuação tónica (aguda, grave, esdrúxula) ou formação (derivação/composição)',
    'análise de voz passiva (agente da passiva, sujeito paciente) vs voz ativa',
    'classe gramatical e função de pronomes pessoais ou relativos',
  ],
  Literatura: [
    'poesia moçambicana de resistência colonial e obras de José Craveirinha (ex.: Xigubo, Karingana wa Karingana)',
    'poesia de Noémia de Sousa (ex.: Sangue Negro) e temática identitária',
    'romance moçambicano (ex.: Portagem de Orlando Mendes, Terra Sonâmbula de Mia Couto, Niketche de Paulina Chiziane, Ualalapi)',
    'contos moçambicanos (ex.: Nós Matámos o Cão-Tinhoso de Luís Bernardo Honwana)',
    'figuras de estilo (metáfora, personificação, hipérbole, comparação, antítese, anáfora, ironia) num verso ou frase',
  ],
  Orações: [
    'orações subordinadas substantivas integrantes/completivas (truque do "ISSO") e sua função sintática',
    'orações subordinadas adverbiais (causais, finais, consecutivas, concessivas, condicionais, temporais)',
    'orações coordenadas (copulativas, adversativas, disjuntivas, conclusivas, explicativas)',
    'orações subordinadas adjetivas relativas (restritivas vs explicativas)',
    'valor semântico de conectivos e conjunções ("embora", "contudo", "portanto", "logo", "pois")',
  ],
  'Tipologia Textual': [
    'identificação do género/tipo textual (expositivo-explicativo, argumentativo, narrativo, descritivo, injuntivo) num microtexto inédito',
    'características linguísticas do texto jornalístico vs texto literário',
    'características de textos administrativos ou de opinião (editorial, carta aberta, crónica)',
    'identificação da função da linguagem predominante (referencial, emotiva, apelativa, poética, fática, metalinguística)',
  ],
};

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function getFriendlyGeminiError(err: unknown): { status: number; message: string } {
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status: unknown }).status)
      : 500;
  const rawMessage = err instanceof Error ? err.message : '';

  if (status === 403 || /PERMISSION_DENIED/i.test(rawMessage) || status === 400 && /API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'Não foi possível validar a chave do serviço de geração. Verifica em Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'Limite de gerações temporariamente atingido. Aguarda uns segundos e tenta novamente.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || 'Erro ao gerar novo exercício. Tenta novamente.',
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status: unknown }).status)
          : 500;
      const retryable = status === 429 || status >= 500;
      if (!retryable || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastErr;
}

app.post('/api/generate-question', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Chave Gemini não configurada neste servidor. Verifica Settings > Secrets.',
      });
      return;
    }

    const { tema, baseEnunciado, disciplina, dificuldade, avoidPrompts, focusErrorCategory, focusIsca } = req.body ?? {};

    let isPortugues: boolean;
    if (disciplina === 'Português II') {
      isPortugues = true;
    } else if (disciplina === 'Matemática II') {
      isPortugues = false;
    } else if (disciplina === 'Misto') {
      isPortugues = Math.random() < 0.5;
    } else {
      isPortugues =
        typeof tema === 'string' && VALID_TEMAS_PORTUGUES.includes(tema);
    }

    const safeDisciplina = isPortugues ? 'Português II' : 'Matemática II';
    const validTemas = isPortugues ? VALID_TEMAS_PORTUGUES : VALID_TEMAS_MATEMATICA;
    const validCategories = isPortugues ? VALID_ERROR_CATEGORIES_POR : VALID_ERROR_CATEGORIES_MAT;
    const safeTema =
      typeof tema === 'string' && validTemas.includes(tema)
        ? tema
        : pickRandom(validTemas);

    const validDiffs = ['Fácil', 'Média', 'Difícil'] as const;
    const safeDificuldade =
      typeof dificuldade === 'string' && (validDiffs as readonly string[]).includes(dificuldade)
        ? dificuldade
        : pickRandom([...validDiffs]);

    const angles = VARIATION_ANGLES[safeTema] || [];
    const chosenAngle = angles.length > 0 ? pickRandom(angles) : '';

    const cleanAvoid = Array.isArray(avoidPrompts)
      ? avoidPrompts
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(-10)
          .map((x) => `- ${x.trim().slice(0, 140)}`)
      : [];

    const avoidBlock =
      cleanAvoid.length > 0
        ? `\nPROIBIDO repetir ou parafrasear qualquer um destes enunciados recentes (usa números, frases, contextos e estrutura diferentes):\n${cleanAvoid.join('\n')}`
        : '';

    const readingRequirement =
      isPortugues && (safeTema === 'Interpretação' || safeTema === 'Tipologia Textual')
        ? '\nComo este tema depende de leitura, INCLUI no início do campo "enunciado" um pequeno texto inédito de 2 a 4 frases entre aspas ou parágrafo curto (seguido de quebra de linha \\n\\n e da pergunta objetiva).'
        : '';

    const reference =
      typeof baseEnunciado === 'string' && baseEnunciado.trim().length > 0
        ? `Questão de referência para inspirar dificuldade e estrutura (cria frase/valores COMPLETAMENTE diferentes): ${baseEnunciado.slice(0, 400)}`
        : `Cria um exercício totalmente novo e original de exame de admissão da UEM (12ª classe em Moçambique), disciplina ${safeDisciplina}, tema ${safeTema}, dificuldade ${safeDificuldade}.${
            chosenAngle ? `\nEnfoque específico desta geração: ${chosenAngle}.` : ''
          }`;

    const randomNonce = Math.floor(Math.random() * 999999);

    const systemInstruction = isPortugues
      ? [
          'És um professor moçambicano experiente na preparação para os exames de admissão de Português II da UEM, ISPQ e UniZambeze.',
          'Escreve sempre em Português claro (norma moçambicana/portuguesa, tom motivador e direto).',
          'Não uses LaTeX em Português; escreve frases naturais e gramaticalmente impecáveis.',
          'Garante rigor absoluto: verifica que EXATAMENTE UMA alternativa (A, B, C, D ou E) está correta e que todas as 5 opções são distintas.',
          'Cada distrator (opção errada) deve ter uma "isca" realista explicando o erro típico do candidato.',
          'O campo "modo_bebe" deve explicar com uma analogia simples (comboios lado a lado, semáforo da vírgula, truque de trocar por "ISSO").',
          'Gera sempre um exercício original, variando exemplos, autores, contextos e posição da alternativa correta (alterna entre A, B, C, D e E).',
        ].join('\n')
      : [
          'És um professor moçambicano experiente na preparação para os exames de admissão de Matemática da UEM, ISPQ e UniZambeze.',
          'Escreve sempre em Português (variante de Moçambique/Portugal, informal e motivadora onde couber).',
          'Toda expressão matemática deve estar entre cifrões simples `$...$` usando LaTeX válido compatível com KaTeX (ex: `$|x - 2| \\ge 5$`, `$\\sqrt{12}$`, `$\\frac{3}{2}$`). Escapa corretamente barras invertidas em JSON.',
          'Garante rigor matemático ABSOLUTO: resolve a questão passo a passo mentalmente antes de preencher as opções, confirma que EXATAMENTE UMA alternativa (A, B, C, D ou E) corresponde ao resultado correto e que todas as 5 opções são distintas.',
          'Distribui aleatoriamente a alternativa correta entre A, B, C, D e E.',
          'Cada distrator (opção errada) deve ter uma "isca" realista que explique o erro comum de cálculo ou leitura.',
          'O campo "modo_bebe" deve explicar o raciocínio com uma analogia simples do dia-a-dia (distância à casa, máquina de sumo, jogo dos gémeos, pontas vs sanduíche).',
        ].join('\n');

    const focusBlock =
      typeof focusErrorCategory === 'string' && focusErrorCategory.trim().length > 0
        ? `\nOBJETIVO DE REFORÇO: o aluno errou anteriormente na categoria "${focusErrorCategory.trim()}"${
            typeof focusIsca === 'string' && focusIsca.trim()
              ? ` (armadilha: "${focusIsca.trim().slice(0, 220)}")`
              : ''
          }. Cria um exercício totalmente inédito que teste exatamente esse ponto fraco para que ele supere o erro (nunca copies o enunciado antigo).`
        : '';

    const promptText = `${reference}${readingRequirement}${focusBlock}${avoidBlock}\nDisciplina: ${safeDisciplina}\nTema obrigatório: ${safeTema}\nDificuldade alvo: ${safeDificuldade}\nIdentificador de variação: #${randomNonce}\nDevolve apenas JSON válido conforme o esquema.`;

    const parsed = await generateWithRetry(async () => {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: promptText,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              enunciado: { type: 'string', description: 'Enunciado claro da questão' },
              opcoes: {
                type: 'object',
                properties: {
                  A: { type: 'string' },
                  B: { type: 'string' },
                  C: { type: 'string' },
                  D: { type: 'string' },
                  E: { type: 'string' },
                },
                required: ['A', 'B', 'C', 'D', 'E'],
              },
              correta: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] },
              iscas: {
                type: 'object',
                properties: {
                  A: { type: 'string' },
                  B: { type: 'string' },
                  C: { type: 'string' },
                  D: { type: 'string' },
                  E: { type: 'string' },
                },
                description: 'Explicação curta da armadilha para cada opção errada',
              },
              categoria_erro: {
                type: 'string',
                enum: validCategories,
              },
              dificuldade: {
                type: 'string',
                enum: ['Fácil', 'Média', 'Difícil'],
              },
              passos: {
                type: 'array',
                items: { type: 'string' },
                description: '2 a 4 passos curtos e claros de resolução',
              },
              modo_bebe: {
                type: 'string',
                description: 'Analogia simples e amigável em modo bebé',
              },
              dica1: { type: 'string', description: 'Pista estratégica sem revelar o resultado' },
              dica2: { type: 'string', description: 'Primeiro passo concreto da resolução' },
            },
            required: [
              'enunciado',
              'opcoes',
              'correta',
              'iscas',
              'categoria_erro',
              'dificuldade',
              'passos',
              'modo_bebe',
              'dica1',
              'dica2',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        const emptyErr = new Error('Resposta vazia do serviço de geração.') as Error & { status?: number };
        emptyErr.status = 502;
        throw emptyErr;
      }

      const data = JSON.parse(raw);
      const optionValues = ['A', 'B', 'C', 'D', 'E'].map((k) =>
        String(data?.opcoes?.[k] ?? '').trim()
      );
      if (
        !data?.enunciado ||
        !['A', 'B', 'C', 'D', 'E'].includes(data.correta) ||
        optionValues.some((v) => !v) ||
        new Set(optionValues).size < 5
      ) {
        const badErr = new Error('Formato inválido devolvido pelo modelo.') as Error & { status?: number };
        badErr.status = 502;
        throw badErr;
      }
      return data;
    }, 1);

    const cleanIscas: Record<string, string> = {};
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      if (
        letter !== parsed.correta &&
        typeof parsed.iscas?.[letter] === 'string' &&
        parsed.iscas[letter].trim()
      ) {
        cleanIscas[letter] = parsed.iscas[letter].trim();
      }
    }

    const question = {
      id: `ai_${isPortugues ? 'por' : 'mat'}_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      disciplina: safeDisciplina,
      ano: 2027,
      prova: 'Gerado Agora',
      tema: safeTema,
      dificuldade: (validDiffs as readonly string[]).includes(parsed.dificuldade)
        ? parsed.dificuldade
        : safeDificuldade,
      categoriaErro: validCategories.includes(parsed.categoria_erro)
        ? parsed.categoria_erro
        : validCategories[0],
      enunciado: String(parsed.enunciado).trim(),
      opcoes: {
        A: String(parsed.opcoes.A).trim(),
        B: String(parsed.opcoes.B).trim(),
        C: String(parsed.opcoes.C).trim(),
        D: String(parsed.opcoes.D).trim(),
        E: String(parsed.opcoes.E).trim(),
      },
      correta: parsed.correta as 'A' | 'B' | 'C' | 'D' | 'E',
      iscas: cleanIscas,
      passos: Array.isArray(parsed.passos) ? parsed.passos.map(String).slice(0, 6) : [],
      modo_bebe: String(parsed.modo_bebe || '').trim(),
      dica1: String(parsed.dica1 || '').trim(),
      dica2: String(parsed.dica2 || '').trim(),
      geradaPorIA: true,
    };

    res.json({ question });
  } catch (err: unknown) {
    const friendly = getFriendlyGeminiError(err);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Possiano Estuda server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
