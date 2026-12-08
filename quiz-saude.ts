import { gravarTexto } from "./armazenamento";
import { gerarId } from "./categorias";

/**
 * Questionário de hábitos financeiros.
 * É autoavaliação educativa: as respostas são escolhidas pela própria pessoa.
 * Não pede senhas, números de cartão nem dados de acesso a bancos.
 */

export interface Opcao {
  texto: string;
  /** 0 a 3. Cada pergunta vale até 3 pontos. */
  pontos: number;
}

export interface Pergunta {
  id: string;
  tema: string;
  enunciado: string;
  opcoes: Opcao[];
  /** Sugestão mostrada quando a resposta fica em 1 ponto ou menos. */
  sugestao: string;
}

export const PERGUNTAS: Pergunta[] = [
  {
    id: "organizacao",
    tema: "Organização de receitas e despesas",
    enunciado: "Como você organiza suas receitas e despesas?",
    opcoes: [
      { texto: "Não organizo", pontos: 0 },
      { texto: "Anoto de vez em quando", pontos: 1 },
      { texto: "Tenho um registro, mas nem sempre atualizado", pontos: 2 },
      { texto: "Registro tudo e reviso com frequência", pontos: 3 },
    ],
    sugestao: "Escolha um único lugar para registrar tudo, como o próprio aplicativo, e reserve um momento fixo da semana para conferir.",
  },
  {
    id: "frequencia",
    tema: "Frequência de registro",
    enunciado: "Com que frequência você registra seus gastos?",
    opcoes: [
      { texto: "Raramente", pontos: 0 },
      { texto: "Algumas vezes por mês", pontos: 1 },
      { texto: "Uma vez por semana", pontos: 2 },
      { texto: "Logo após cada gasto ou todos os dias", pontos: 3 },
    ],
    sugestao: "Registrar logo depois do gasto evita esquecimentos. Experimente anotar tudo no dia em que acontecer.",
  },
  {
    id: "poupanca",
    tema: "Hábito de guardar dinheiro",
    enunciado: "Você costuma guardar dinheiro todo mês?",
    opcoes: [
      { texto: "Nunca", pontos: 0 },
      { texto: "Às vezes", pontos: 1 },
      { texto: "Na maioria dos meses", pontos: 2 },
      { texto: "Todo mês, com um valor definido", pontos: 3 },
    ],
    sugestao: "Defina um valor pequeno e fixo para guardar logo que receber. Mesmo valores pequenos, feitos com regularidade, ajudam a criar o hábito.",
  },
  {
    id: "planejamento",
    tema: "Planejamento financeiro mensal",
    enunciado: "Você planeja o orçamento do mês antes de começar?",
    opcoes: [
      { texto: "Não planejo", pontos: 0 },
      { texto: "Penso em algumas coisas", pontos: 1 },
      { texto: "Tenho um plano simples", pontos: 2 },
      { texto: "Tenho um plano e acompanho ao longo do mês", pontos: 3 },
    ],
    sugestao: "Crie um orçamento para as categorias que mais pesam no seu mês. Assim você sabe quanto pode gastar antes de gastar.",
  },
  {
    id: "reserva",
    tema: "Reserva para imprevistos",
    enunciado: "Você tem uma reserva para imprevistos?",
    opcoes: [
      { texto: "Não tenho", pontos: 0 },
      { texto: "Tenho uma quantia muito pequena", pontos: 1 },
      { texto: "Cobre alguns dias ou semanas de despesas", pontos: 2 },
      { texto: "Cobre alguns meses de despesas", pontos: 3 },
    ],
    sugestao: "Uma reserva de emergência ajuda a atravessar imprevistos sem recorrer a dívidas. Crie uma meta com a finalidade Reserva de emergência e acompanhe o progresso.",
  },
  {
    id: "compromissos",
    tema: "Dívidas e compromissos",
    enunciado: "Como estão suas dívidas e compromissos financeiros?",
    opcoes: [
      { texto: "Não sei dizer o total", pontos: 0 },
      { texto: "Sei o total, mas são difíceis de pagar", pontos: 1 },
      { texto: "Pago em dia, mas com algum aperto", pontos: 2 },
      { texto: "Estão sob controle e cabem no orçamento", pontos: 3 },
    ],
    sugestao: "Liste todos os compromissos, com valor, vencimento e juros. Procure um profissional de confiança se precisar negociar. Este aplicativo não substitui essa orientação.",
  },
  {
    id: "metas",
    tema: "Planejamento de metas",
    enunciado: "Você tem metas financeiras definidas?",
    opcoes: [
      { texto: "Não tenho", pontos: 0 },
      { texto: "Tenho ideias, mas sem prazo", pontos: 1 },
      { texto: "Tenho metas com prazo, sem acompanhar", pontos: 2 },
      { texto: "Tenho metas com prazo e acompanho o progresso", pontos: 3 },
    ],
    sugestao: "Escolha uma meta concreta, com valor e prazo. Metas com data ficam mais fáceis de acompanhar na página de Metas.",
  },
  {
    id: "conhecimento",
    tema: "Conhecimento sobre os próprios gastos",
    enunciado: "Você sabe para onde vai o seu dinheiro?",
    opcoes: [
      { texto: "Não sei", pontos: 0 },
      { texto: "Tenho uma ideia geral", pontos: 1 },
      { texto: "Sei as principais categorias", pontos: 2 },
      { texto: "Sei com detalhes, por categoria", pontos: 3 },
    ],
    sugestao: "Veja a divisão por categoria no painel de Saúde Financeira. Identificar as maiores despesas é o primeiro passo para ajustá-las.",
  },
];

export const PONTOS_MAXIMOS = PERGUNTAS.length * 3;
export const CHAVE_QUIZ = "quiz-saude";

export interface ResultadoQuiz {
  id: string;
  /** AAAA-MM-DD da realização. */
  data: string;
  /** 0 a 100. */
  pontuacao: number;
  /** Índice da opção escolhida em cada pergunta. */
  respostas: number[];
}

export interface AnaliseQuiz {
  pontuacao: number;
  pontos: number;
  classificacao: string;
  incentivo: string;
  fortes: string[];
  atencao: { tema: string; sugestao: string }[];
}

export function classificarQuiz(pontuacao: number): { classificacao: string; incentivo: string } {
  if (pontuacao >= 80) {
    return {
      classificacao: "Hábitos bem estruturados",
      incentivo: "Você já tem uma base sólida. Continue revisando o planejamento e cuidando dos detalhes.",
    };
  }
  if (pontuacao >= 60) {
    return {
      classificacao: "Bons hábitos, com pontos a ajustar",
      incentivo: "Você está no caminho certo. Escolher um ou dois pontos para melhorar já faz diferença.",
    };
  }
  if (pontuacao >= 40) {
    return {
      classificacao: "Hábitos em formação",
      incentivo: "Organizar a rotina é um processo. Comece pelas sugestões mais simples e avance aos poucos.",
    };
  }
  return {
    classificacao: "Espaço grande para melhorar",
    incentivo: "Todo começo conta. Registrar o que acontece já é o primeiro passo, e ele pode ser dado hoje.",
  };
}

/** Respostas incompletas ou inválidas geram erro. Nada é inventado. */
export function analisarQuiz(respostas: number[]): AnaliseQuiz {
  if (respostas.length !== PERGUNTAS.length) throw new Error("Respostas incompletas.");
  let pontos = 0;
  const fortes: string[] = [];
  const atencao: { tema: string; sugestao: string }[] = [];

  PERGUNTAS.forEach((p, i) => {
    const opcao = p.opcoes[respostas[i]];
    if (!opcao) throw new Error("Resposta inválida.");
    pontos += opcao.pontos;
    if (opcao.pontos === 3) fortes.push(p.tema);
    if (opcao.pontos <= 1) atencao.push({ tema: p.tema, sugestao: p.sugestao });
  });

  const pontuacao = Math.round((pontos / PONTOS_MAXIMOS) * 100);
  return { pontuacao, pontos, ...classificarQuiz(pontuacao), fortes, atencao };
}

// ---------- Armazenamento dos resultados ----------

function ehResultado(x: unknown): x is ResultadoQuiz {
  const r = x as ResultadoQuiz;
  return (
    !!r &&
    typeof r.id === "string" &&
    typeof r.data === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.data) &&
    typeof r.pontuacao === "number" &&
    r.pontuacao >= 0 &&
    r.pontuacao <= 100 &&
    Array.isArray(r.respostas) &&
    r.respostas.length === PERGUNTAS.length &&
    r.respostas.every((v, i) => Number.isInteger(v) && v >= 0 && v < PERGUNTAS[i].opcoes.length)
  );
}

/** Lê os resultados guardados. Itens inválidos são descartados. Ordenados do mais recente. */
export function interpretarResultados(raw: string | null): ResultadoQuiz[] {
  if (!raw) return [];
  try {
    const dados = JSON.parse(raw);
    if (!Array.isArray(dados)) return [];
    return dados.filter(ehResultado).sort((a, b) => b.data.localeCompare(a.data));
  } catch {
    return [];
  }
}

export function novoResultado(respostas: number[], data: string): ResultadoQuiz {
  const { pontuacao } = analisarQuiz(respostas);
  return { id: gerarId(), data, pontuacao, respostas };
}

export function salvarResultados(lista: ResultadoQuiz[]): boolean {
  return gravarTexto(CHAVE_QUIZ, JSON.stringify(lista));
}
