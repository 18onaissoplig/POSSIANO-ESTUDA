import { Disciplina, Tema } from '../types';

export interface FormulaItem {
  label: string;
  formula: string;
  nota?: string;
}

export interface CheatsheetEntry {
  disciplina: Disciplina;
  tema: Tema;
  resumoCurto: string;
  formulas: FormulaItem[];
  macetes: string[];
  iscaClassica: string;
}

export const CHEATSHEETS: CheatsheetEntry[] = [
  // ==================== MATEMÁTICA II ====================
  {
    disciplina: 'Matemática II',
    tema: 'Módulo',
    resumoCurto: 'O módulo mede a distância até ao zero — o resultado nunca é negativo.',
    formulas: [
      { label: 'Definição', formula: '$|a| = a$ se $a \\ge 0$; $|a| = -a$ se $a < 0$' },
      { label: 'Regra do sanduíche', formula: '$|A| < k \\iff -k < A < k$ ($k > 0$)', nota: 'Intervalo aberto em $<$, fechado em $\\le$' },
      { label: 'Regra das pontas', formula: '$|A| \\ge k \\iff A \\le -k \\text{ ou } A \\ge k$' },
      { label: 'Equação com incógnita fora', formula: '$|A| = B \\implies B \\ge 0$ e ($A = B$ ou $A = -B$)' },
    ],
    macetes: [
      'Em $|x - 1| + |x - 3|$ para $x > 3$, testa logo com um número fácil como $x = 5$: vês na hora se os parênteses são positivos ou negativos.',
      'Sinal $\\ge$ ou $\\le$ fecha colchete $[\\;]$; sinal $>$ ou $<$ deixa colchete aberto $]\\;[$.',
    ],
    iscaClassica: 'Aceitar uma raiz falsa em $|x - 2| = 2x - 7$ sem verificar se o lado direito fica $\\ge 0$!',
  },
  {
    disciplina: 'Matemática II',
    tema: 'Radicais',
    resumoCurto: 'Simplifica fatorando em quadrados perfeitos e elimina sempre raízes do denominador.',
    formulas: [
      { label: 'Racionalização simples', formula: '$\\frac{a}{\\sqrt{b}} = \\frac{a\\sqrt{b}}{b}$' },
      { label: 'Conjugado (diferença de quadrados)', formula: '$\\frac{c}{\\sqrt{a} - \\sqrt{b}} = \\frac{c(\\sqrt{a} + \\sqrt{b})}{a - b}$' },
      { label: 'Soma de radicais', formula: '$m\\sqrt{k} + n\\sqrt{k} = (m+n)\\sqrt{k}$', nota: 'Só somas se o radicando for igual!' },
      { label: 'Equação irracional', formula: '$\\sqrt{A} = B \\implies A \\ge 0,\\; B \\ge 0,\\; A = B^2$' },
    ],
    macetes: [
      'Raiz no chão não senhor! Multiplica em cima e em baixo pela raiz ou pelo conjugado.',
      'Jogo dos gémeos: dentro da raiz quadrada, cada par igual sai como um único número cá fora ($\\sqrt{24} = \\sqrt{4 \\cdot 6} = 2\\sqrt{6}$).',
    ],
    iscaClassica: 'Somar o que está dentro de raízes diferentes ($\\sqrt{6} + \\sqrt{24} \\ne \\sqrt{30}$) ou parar antes de cortar a fração final.',
  },
  {
    disciplina: 'Matemática II',
    tema: 'Funções',
    resumoCurto: 'Domínio testa proibições; composta lê-se de dentro para fora; inversa troca $x$ e $y$.',
    formulas: [
      { label: 'Domínio com raiz par', formula: '$\\sqrt{P(x)} \\implies P(x) \\ge 0$' },
      { label: 'Domínio com denominador', formula: '$\\frac{N(x)}{D(x)} \\implies D(x) \\ne 0$' },
      { label: 'Domínio com logaritmo', formula: '$\\log_a(P(x)) \\implies P(x) > 0$', nota: 'Estritamente maior — zero não entra!' },
      { label: 'Vértice da parábola', formula: '$x_v = -\\frac{b}{2a},\\quad y_v = f(x_v)$' },
    ],
    macetes: [
      'Composta $(f \\circ g)(x) = f(g(x))$: calcula sempre primeiro a função mais próxima do número.',
      'Inversa $f^{-1}$: troca $x$ por $y$ e desfaz as operações de trás para a frente.',
      'Contradomínio da quadrática lê-se em $y_v$: se $a < 0$, vai de $]-\\infty; y_v]$; se $a > 0$, vai de $[y_v; +\\infty[$.',
    ],
    iscaClassica: 'Usar $x_v$ no lugar de $y_v$ para o contradomínio ou fechar colchete no domínio do logaritmo.',
  },
  {
    disciplina: 'Matemática II',
    tema: 'Limites',
    resumoCurto: 'Se aparecer $0/0$ ou $\\infty/\\infty$, levanta a indeterminação antes de concluir.',
    formulas: [
      { label: 'Diferença de quadrados', formula: '$a^2 - b^2 = (a - b)(a + b)$' },
      { label: 'Graus no infinito', formula: '$\\lim_{x\\to\\infty} \\frac{ax^n + \\dots}{bx^n + \\dots} = \\frac{a}{b}$' },
      { label: 'Limite trigonométrico', formula: '$\\lim_{x\\to 0} \\frac{\\sin(ax)}{bx} = \\frac{a}{b}$' },
      { label: 'Limite exponencial', formula: '$\\lim_{x\\to\\infty} \\left(1 + \\frac{k}{x}\\right)^{mx} = e^{km}$' },
    ],
    macetes: [
      'No $0/0$ com polinómios: fatora para matar o "culpado" $(x - x_0)$ que zera o denominador.',
      'No $0/0$ com raiz quadrada: multiplica pelo conjugado para eliminar a raiz.',
      'Quando $x \\to +\\infty$, deita fora as "migalhas" (termos de menor grau) e fica só com os termos líderes.',
    ],
    iscaClassica: 'Ver $\\frac{0}{0}$ e responder $0$, ou inverter a fração em $\\lim_{x\\to 0} \\frac{\\sin(5x)}{2x}$.',
  },
  {
    disciplina: 'Matemática II',
    tema: 'Derivadas',
    resumoCurto: 'A derivada dá o declive da reta tangente e indica onde a função sobe ou desce.',
    formulas: [
      { label: 'Potência e constante', formula: '$(ax^n)\' = nax^{n-1},\\quad (c)\' = 0$' },
      { label: 'Produto e quociente', formula: '$(uv)\' = u\'v + uv\',\\quad \\left(\\frac{u}{v}\\right)\' = \\frac{u\'v - uv\'}{v^2}$' },
      { label: 'Regra da cadeia', formula: '$([g(x)]^n)\' = n[g(x)]^{n-1} \\cdot g\'(x)$' },
      { label: 'Exponencial e declive', formula: '$(e^x)\' = e^x,\\quad m_{\\text{tangente}} = f\'(x_0)$' },
    ],
    macetes: [
      'Regra do tombo: o expoente desce a multiplicar quem está à frente e perde $1$.',
      'Regra da cebola (cadeia): deriva a casca de fora e multiplica SEMPRE pela derivada do miolo.',
      'Função crescente: $f\'(x) > 0$. Decrescente: $f\'(x) < 0$.',
    ],
    iscaClassica: 'Esquecer de multiplicar pela derivada de dentro na cadeia ou devolver $f(x_0)$ em vez de $f\'(x_0)$ para o declive.',
  },
  {
    disciplina: 'Matemática II',
    tema: 'Combinatória',
    resumoCurto: 'A primeira pergunta é sempre: a ordem dos elementos muda o resultado?',
    formulas: [
      { label: 'Combinação (ordem NÃO importa)', formula: '$C_n^p = \\frac{n!}{p!(n-p)!}$' },
      { label: 'Arranjo (ordem importa)', formula: '$A_n^p = \\frac{n!}{(n-p)!}$' },
      { label: 'Permutação com repetição', formula: '$P_n^{(a,b)} = \\frac{n!}{a!\\,b!}$' },
      { label: 'Probabilidade de Laplace', formula: '$P = \\frac{\\text{favoráveis}}{\\text{total}}$', nota: 'Sempre entre $0$ e $1$' },
    ],
    macetes: [
      'Comissão/grupo/dupla sem cargos -> Combinação. Senha/pódio/números distintos -> Arranjo ou tracinhos.',
      'Nunca abras o fatorial inteiro! Para no irmão maior do denominador e corta ($\\frac{8!}{6!} = 8 \\cdot 7$).',
    ],
    iscaClassica: 'Esquecer de dividir por $2!$ em anagramas repetidos ("MAPA") ou ignorar a palavra "distintos".',
  },
  {
    disciplina: 'Matemática II',
    tema: 'Lógica',
    resumoCurto: 'Domina as negações clássicas: quantificadores, implicação e leis de De Morgan.',
    formulas: [
      { label: 'Negação de "Todos"', formula: '$\\sim(\\forall x,\\, P(x)) \\equiv \\exists x,\\, \\sim P(x)$' },
      { label: 'Negação da implicação (MA-NE)', formula: '$\\sim(p \\Rightarrow q) \\equiv p \\wedge \\sim q$' },
      { label: 'De Morgan', formula: '$\\sim(p \\vee q) \\equiv \\sim p \\wedge \\sim q$' },
      { label: 'Contrapositiva (equivalência)', formula: '$p \\Rightarrow q \\equiv \\sim q \\Rightarrow \\sim p$' },
    ],
    macetes: [
      'MA-NE para negar "se... então...": MAntém a primeira E NEga a segunda.',
      'Vera Fischer é Falsa: $V \\Rightarrow F$ é o único caso em que a implicação dá Falso.',
      'Volta e nega para a contrapositiva: inverte a seta e nega os dois lados.',
    ],
    iscaClassica: 'Achar que a negação de "Todos" é "Nenhum" (basta "Existe pelo menos um que não...").',
  },
  {
    disciplina: 'Matemática II',
    tema: 'PA/PG',
    resumoCurto: 'PA soma a razão $r$ em cada salto; PG multiplica pela razão $q$ em cada salto.',
    formulas: [
      { label: 'Termo geral PA', formula: '$a_n = a_1 + (n-1)r$' },
      { label: 'Soma PA', formula: '$S_n = \\frac{(a_1 + a_n)\\cdot n}{2}$' },
      { label: 'Termo geral PG', formula: '$a_n = a_1 \\cdot q^{n-1}$' },
      { label: 'Soma PG infinita ($|q|<1$)', formula: '$S_\\infty = \\frac{a_1}{1 - q}$' },
    ],
    macetes: [
      'Do 1º ao $n$-ésimo termo dás sempre $(n - 1)$ saltos, nunca $n$.',
      'Três termos seguidos em PA $(a, b, c)$: o do meio vezes $2$ iguala a soma das pontas ($2b = a + c$).',
      'Soma dos $n$ primeiros ímpares começando em $1$: sempre $n^2$!',
    ],
    iscaClassica: 'Multiplicar por $n$ em vez de $(n-1)$ no termo geral ou esquecer $a_1$ na soma.',
  },
  {
    disciplina: 'Matemática II',
    tema: 'Percentagem e Gráficos',
    resumoCurto: 'Usa fatores multiplicativos em percentagens e lê sempre os eixos, unidades e legendas dos gráficos.',
    formulas: [
      { label: 'Aumento e desconto', formula: '$V_{\\text{final}} = V_0 \\cdot (1 + i) \\quad \\text{ou} \\quad V_0 \\cdot (1 - i)$' },
      { label: 'Variação percentual', formula: '$\\Delta\\% = \\frac{V_{\\text{novo}} - V_{\\text{antigo}}}{V_{\\text{antigo}}} \\times 100\\%$' },
      { label: 'Ângulo no gráfico circular', formula: '$\\theta = \\frac{p\\%}{100} \\times 360^\\circ$' },
      { label: 'Juro simples e montante', formula: '$J = C \\cdot i \\cdot t,\\quad M = C + J$' },
    ],
    macetes: [
      'Aumentou $20\\%$ e baixou $20\\%$ NÃO volta ao início: $1{,}20 \\times 0{,}80 = 0{,}96$ (queda de $4\\%$).',
      'Para achar $10\\%$ de cabeça corta o último zero (ou anda a vírgula uma casa para a esquerda).',
      'Em gráficos de funções: $f(x) \\ge 0$ lê-se acima/no eixo $x$; $f(x) < g(x)$ lê-se onde $f$ fica por baixo de $g$.',
    ],
    iscaClassica: 'Responder só o valor do desconto/juro em vez do valor final, ou dividir a variação pelo valor final em vez do inicial!',
  },

  // ==================== PORTUGUÊS II ====================
  {
    disciplina: 'Português II',
    tema: 'Interpretação',
    resumoCurto: 'A resposta certa está sempre apoiada no texto — nunca respondas pelo "achismo".',
    formulas: [
      { label: 'Ideia principal', formula: 'Título + 1º parágrafo + conclusão final' },
      { label: 'Sinónimo contextual', formula: 'Substitui a palavra na frase e verifica o sentido' },
      { label: 'Facto vs Opinião', formula: 'Facto = dado verificável · Opinião = juízo de valor' },
    ],
    macetes: [
      'Em questões de interpretação, elimina logo opções absolutas ("todos", "nunca", "totalmente") se o texto não for tão radical.',
      'Releitura cirúrgica: quando citarem um parágrafo ou linha, volta exatamente à frase anterior e posterior.',
    ],
    iscaClassica: 'Marcar uma frase verdadeira na vida real, mas que NÃO foi dita pelo autor no texto.',
  },
  {
    disciplina: 'Português II',
    tema: 'Pontuação',
    resumoCurto: 'Semáforo da escrita: ponto final para tudo; vírgula faz pausa curta e separa elementos.',
    formulas: [
      { label: 'Vírgula obrigatória', formula: 'Enumerações, aposto, vocativo e adjunto deslocado' },
      { label: 'Vírgula proibida', formula: 'Nunca separa Sujeito do Verbo nem Verbo do Objeto' },
      { label: 'Travessão / Aspas', formula: 'Fala direta (—) · Citação, ironia ou destaque ("...")' },
    ],
    macetes: [
      'Aposto explicativo vem entre vírgulas ("Mark Zuckerberg, dono do Facebook, falou").',
      'Oração adjetiva COM vírgula = explicativa (fala de todos). SEM vírgula = restritiva (filtra um grupo).',
    ],
    iscaClassica: 'Confundir pausa para respirar com necessidade gramatical de vírgula entre sujeito e verbo.',
  },
  {
    disciplina: 'Português II',
    tema: 'Morfologia e Sintaxe',
    resumoCurto: 'Morfologia analisa a palavra por dentro; sintaxe analisa a função dela na frase.',
    formulas: [
      { label: 'Acentuação (de trás para a frente)', formula: 'Última = Aguda · Penúltima = Grave · Antepenúltima = Esdrúxula' },
      { label: 'Complemento Direto vs Indireto', formula: 'CD = sem preposição (o quê?) · CI = com "a/para" (a quem?)' },
      { label: 'Voz passiva', formula: 'Sujeito paciente + ser + particípio + "por/pelo" (agente da passiva)' },
    ],
    macetes: [
      'Núcleo do grupo nominal é sempre o Nome (Substantivo).',
      'Sujeito oculto/nulo existe na terminação do verbo ("Afirmou" -> ele/ela). Inexistente ocorre em "choveu" ou "haver" no sentido de existir.',
      'Chama a palavra longe ("Ca-FÉÉÉ!") para descobrir a sílaba tónica sem erro.',
    ],
    iscaClassica: 'Confundir sujeito oculto com sujeito inexistente ou confundir sujeito paciente com agente da passiva.',
  },
  {
    disciplina: 'Português II',
    tema: 'Literatura',
    resumoCurto: 'Trio de ouro UEM: José Craveirinha, Noémia de Sousa, Mia Couto, Orlando Mendes e Honwana.',
    formulas: [
      { label: 'José Craveirinha', formula: 'Xigubo · Karingana ua Karingana (Prémio Camões 1991)' },
      { label: 'Orlando Mendes', formula: 'Portagem (1966) — 1º romance moçambicano' },
      { label: 'Luís Bernardo Honwana', formula: 'Nós Matámos o Cão-Tinhoso — livro de CONTOS' },
      { label: 'Mia Couto', formula: 'Terra Sonâmbula — guerra civil em Moçambique' },
    ],
    macetes: [
      'Noémia de Sousa -> "Sangue Negro" e "Let my people go" (resistência colonial e Negritude).',
      'Soneto clássico = 2 quadras + 2 tercetos (4+4+3+3 = 14 versos).',
      'Metáfora compara direto sem "como" ("Quero ser tambor"). Comparação usa "como / tal qual".',
    ],
    iscaClassica: 'Confundir "Nós Matámos o Cão-Tinhoso" (contos) com "Portagem" (primeiro romance moçambicano)!',
  },
  {
    disciplina: 'Português II',
    tema: 'Orações',
    resumoCurto: 'Observa o conectivo (conjunção) e vê se há substantivo ou verbo antes do "que".',
    formulas: [
      { label: 'Integrante (completiva)', formula: 'Verbo + "que" -> troca tudo por "ISSO"' },
      { label: 'Coordenadas principais', formula: 'Copulativa (e) · Adversativa (mas/porém/contudo) · Conclusiva (logo/portanto)' },
      { label: 'Sindética vs Assindética', formula: 'Com conjunção = sindética · Só vírgula = assindética' },
    ],
    macetes: [
      'Truque do "ISSO": se "afirmou que..." vira "afirmou ISSO", é subordinada integrante (completa o verbo).',
      'Adversativa ("mas", "porém", "contudo", "todavia") = briga de ideias. Explicativa ("pois", "porque") = motivo.',
      'Atenção a palavras de negação no enunciado como "EXCEPTO" — elas pedem a frase intrusa!',
    ],
    iscaClassica: 'Confundir oração relativa (retoma substantivo antes do "que") com integrante (completa um verbo).',
  },
  {
    disciplina: 'Português II',
    tema: 'Tipologia Textual',
    resumoCurto: 'Identifica a intenção do autor: explicar, convencer, contar história ou dar instruções.',
    formulas: [
      { label: 'Expositivo-explicativo', formula: 'Apresenta factos e explica um fenómeno (artigo, enciclopédia)' },
      { label: 'Argumentativo / Editorial', formula: 'Defende uma tese/opinião (editorial não leva assinatura)' },
      { label: 'Narrativo vs Injuntivo', formula: 'Narrativo = enredo/tempo · Injuntivo = ordens/passos (receita, bula)' },
    ],
    macetes: [
      'Se o texto tiver verbo no imperativo ("misture", "tome", "faça"), é injuntivo/instrucional.',
      'Editorial = opinião oficial do próprio jornal ou revista (sem assinatura individual).',
    ],
    iscaClassica: 'Chamar um texto explicativo informativo de narrativo só porque cita uma data ou acontecimento passado.',
  },
];
