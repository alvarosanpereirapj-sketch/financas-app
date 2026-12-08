import { CORES, ICONES, gerarId } from "./categorias";
import { gravarTexto } from "./armazenamento";
import { hojeIso, paraIso } from "./lancamentos";
import { formatarReais } from "./formatar";

export type StatusMeta = "andamento" | "pausada" | "concluida";
export type AcaoStatus = "pausar" | "reativar" | "concluir" | "reabrir";

export interface Contribuicao {
  id: string;
  valor: number;
  /** AAAA-MM-DD */
  data: string;
  observacao?: string;
}

export interface Meta {
  id: string;
  nome: string;
  descricao?: string;
  valorAlvo: number;
  /** Valor que a pessoa já tinha economizado ao criar a meta. */
  valorInicial: number;
  dataInicio: string;
  prazo: string;
  finalidade: string;
  icone: string;
  cor: string;
  status: StatusMeta;
  /** true quando o usuário concluiu a meta manualmente, mesmo sem atingir o valor. */
  concluidaManualmente: boolean;
  contribuicoes: Contribuicao[];
}

export interface DadosMeta {
  nome: string;
  descricao: string;
  valorAlvo: number;
  valorInicial: number;
  dataInicio: string;
  prazo: string;
  finalidade: string;
  icone: string;
  cor: string;
}

export interface DadosContribuicao {
  valor: number;
  data: string;
  observacao: string;
}

export const CHAVE_METAS = "metas";
export const NOME_META_MAX = 60;
export const DESCRICAO_META_MAX = 200;
export const OBSERVACAO_MAX = 200;
export const VALOR_MAX = 999_999_999.99;
const DIA_MS = 24 * 60 * 60 * 1000;

export const FINALIDADES = [
  "Reserva de emergência",
  "Viagem",
  "Compra",
  "Educação",
  "Moradia",
  "Veículo",
  "Saúde",
  "Aposentadoria",
  "Outros",
];

const arredondar = (n: number) => Math.round(n * 100) / 100;

function dataValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00`);
  return !Number.isNaN(d.getTime()) && paraIso(d) === iso;
}

function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = de.split("-").map(Number);
  const [a2, m2, d2] = ate.split("-").map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / DIA_MS);
}

// ---------- Cálculos ----------

export function acumulado(m: Meta): number {
  return arredondar(m.valorInicial + m.contribuicoes.reduce((s, c) => s + c.valor, 0));
}

export function falta(m: Meta): number {
  return Math.max(0, arredondar(m.valorAlvo - acumulado(m)));
}

export function percentual(m: Meta): number {
  if (m.valorAlvo <= 0) return 0;
  if (acumulado(m) >= m.valorAlvo) return 100;
  return Math.floor((acumulado(m) / m.valorAlvo) * 100);
}

/** Dias até o prazo. Negativo quando o prazo já passou. */
export function diasRestantes(m: Meta, hoje: string = hojeIso()): number {
  return diasEntre(hoje, m.prazo);
}

// ---------- Validação ----------

/** Retorna a primeira mensagem de erro, ou null quando os dados são válidos. */
export function validarDadosMeta(d: DadosMeta, contribuicoes: Contribuicao[] = []): string | null {
  const nome = d.nome.trim();
  if (!nome) return "Dê um nome para a meta.";
  if (nome.length > NOME_META_MAX) return `O nome pode ter até ${NOME_META_MAX} caracteres.`;
  if (d.descricao.trim().length > DESCRICAO_META_MAX) return `A descrição pode ter até ${DESCRICAO_META_MAX} caracteres.`;
  if (!(d.valorAlvo > 0) || d.valorAlvo > VALOR_MAX) return "Informe o valor desejado, maior que zero.";
  if (!(d.valorInicial >= 0) || d.valorInicial > VALOR_MAX) return "O valor já economizado não pode ser negativo.";
  if (d.valorInicial > d.valorAlvo) return "O valor já economizado não pode ser maior que o valor desejado.";

  const jaAcumulado = arredondar(contribuicoes.reduce((s, c) => s + c.valor, d.valorInicial));
  if (jaAcumulado > d.valorAlvo) {
    return `O valor desejado não pode ser menor que o já acumulado (${formatarReais(jaAcumulado)}).`;
  }

  if (!dataValida(d.dataInicio)) return "Informe uma data de início válida.";
  if (!dataValida(d.prazo)) return "Informe um prazo válido.";
  if (d.prazo < d.dataInicio) return "O prazo precisa ser depois da data de início.";
  if (!FINALIDADES.includes(d.finalidade)) return "Escolha uma finalidade.";
  if (!ICONES[d.icone]) return "Escolha um ícone.";
  if (!CORES.includes(d.cor)) return "Escolha uma cor.";
  return null;
}

/** Valida uma contribuição sem deixar o total passar do valor da meta. */
export function validarContribuicao(
  d: DadosContribuicao,
  m: Meta,
  idEdicao?: string
): string | null {
  if (m.status === "pausada") return "Reative a meta para registrar contribuições.";
  if (m.status === "concluida" && !idEdicao) return "Esta meta já foi concluída. Aumente o valor desejado ou reabra a meta.";
  if (!(d.valor > 0) || d.valor > VALOR_MAX) return "Informe um valor maior que zero.";
  if (!dataValida(d.data)) return "Informe uma data válida.";
  if (d.data < m.dataInicio) return "A data não pode ser anterior ao início da meta.";
  if (d.observacao.trim().length > OBSERVACAO_MAX) return `A observação pode ter até ${OBSERVACAO_MAX} caracteres.`;

  const anterior = idEdicao ? (m.contribuicoes.find((c) => c.id === idEdicao)?.valor ?? 0) : 0;
  const semEsta = arredondar(acumulado(m) - anterior);
  const novoTotal = arredondar(semEsta + d.valor);
  if (novoTotal > m.valorAlvo) {
    const faltaAntes = Math.max(0, arredondar(m.valorAlvo - semEsta));
    return `Esta contribuição ultrapassa a meta. Faltam ${formatarReais(faltaAntes)}.`;
  }
  return null;
}

// ---------- Criação e edição ----------

function normalizarDados(d: DadosMeta): Omit<Meta, "id" | "status" | "concluidaManualmente" | "contribuicoes"> {
  return {
    nome: d.nome.trim(),
    descricao: d.descricao.trim() || undefined,
    valorAlvo: arredondar(d.valorAlvo),
    valorInicial: arredondar(d.valorInicial),
    dataInicio: d.dataInicio,
    prazo: d.prazo,
    finalidade: d.finalidade,
    icone: d.icone,
    cor: d.cor,
  };
}

/** Mantém o status coerente com o acumulado: conclui ao atingir a meta e reabre se ela deixar de estar atingida. */
export function ajustarStatus(m: Meta): Meta {
  if (m.status === "concluida") {
    return !m.concluidaManualmente && acumulado(m) < m.valorAlvo ? { ...m, status: "andamento" } : m;
  }
  if (m.status === "andamento" && acumulado(m) >= m.valorAlvo) {
    return { ...m, status: "concluida", concluidaManualmente: false };
  }
  return m;
}

export function criarMeta(d: DadosMeta): Meta {
  return ajustarStatus({
    id: gerarId(),
    ...normalizarDados(d),
    status: "andamento",
    concluidaManualmente: false,
    contribuicoes: [],
  });
}

export function atualizarMeta(m: Meta, d: DadosMeta): Meta {
  return ajustarStatus({ ...m, ...normalizarDados(d) });
}

// ---------- Status ----------

export function mudarStatus(m: Meta, acao: AcaoStatus): { meta: Meta } | { erro: string } {
  switch (acao) {
    case "pausar":
      if (m.status !== "andamento") return { erro: "Só é possível pausar uma meta em andamento." };
      return { meta: { ...m, status: "pausada" } };
    case "reativar":
      if (m.status !== "pausada") return { erro: "Esta meta não está pausada." };
      return { meta: ajustarStatus({ ...m, status: "andamento" }) };
    case "concluir":
      if (m.status === "concluida") return { erro: "Esta meta já está concluída." };
      return { meta: { ...m, status: "concluida", concluidaManualmente: true } };
    case "reabrir":
      if (m.status !== "concluida") return { erro: "Esta meta não está concluída." };
      if (acumulado(m) >= m.valorAlvo) {
        return { erro: "A meta já atingiu o valor desejado. Aumente o valor para reabri-la." };
      }
      return { meta: { ...m, status: "andamento", concluidaManualmente: false } };
  }
}

// ---------- Contribuições ----------

export function adicionarContribuicao(m: Meta, d: DadosContribuicao): Meta {
  const nova: Contribuicao = {
    id: gerarId(),
    valor: arredondar(d.valor),
    data: d.data,
    observacao: d.observacao.trim() || undefined,
  };
  return ajustarStatus({ ...m, contribuicoes: [...m.contribuicoes, nova] });
}

export function editarContribuicao(m: Meta, id: string, d: DadosContribuicao): Meta {
  return ajustarStatus({
    ...m,
    contribuicoes: m.contribuicoes.map((c) =>
      c.id === id ? { ...c, valor: arredondar(d.valor), data: d.data, observacao: d.observacao.trim() || undefined } : c
    ),
  });
}

export function excluirContribuicao(m: Meta, id: string): Meta {
  return ajustarStatus({ ...m, contribuicoes: m.contribuicoes.filter((c) => c.id !== id) });
}

// ---------- Painel ----------

export interface ResumoMetas {
  total: number;
  emAndamento: number;
  pausadas: number;
  concluidas: number;
  acumuladoTotal: number;
  alvoTotal: number;
  progressoGeral: number;
}

export function resumoMetas(lista: Meta[]): ResumoMetas {
  const acumuladoTotal = arredondar(lista.reduce((s, m) => s + acumulado(m), 0));
  const alvoTotal = arredondar(lista.reduce((s, m) => s + m.valorAlvo, 0));
  return {
    total: lista.length,
    emAndamento: lista.filter((m) => m.status === "andamento").length,
    pausadas: lista.filter((m) => m.status === "pausada").length,
    concluidas: lista.filter((m) => m.status === "concluida").length,
    acumuladoTotal,
    alvoTotal,
    progressoGeral: alvoTotal > 0 ? Math.min(100, Math.floor((acumuladoTotal / alvoTotal) * 100)) : 0,
  };
}

// ---------- Armazenamento ----------

const STATUS: StatusMeta[] = ["andamento", "pausada", "concluida"];

function ehContribuicao(x: unknown): x is Contribuicao {
  const c = x as Contribuicao;
  return !!c && typeof c.id === "string" && typeof c.valor === "number" && c.valor > 0 && typeof c.data === "string";
}

function ehMeta(x: unknown): x is Meta {
  const m = x as Meta;
  return (
    !!m &&
    typeof m.id === "string" &&
    typeof m.nome === "string" &&
    typeof m.valorAlvo === "number" &&
    m.valorAlvo > 0 &&
    typeof m.valorInicial === "number" &&
    m.valorInicial >= 0 &&
    typeof m.dataInicio === "string" &&
    typeof m.prazo === "string" &&
    typeof m.finalidade === "string" &&
    typeof m.icone === "string" &&
    typeof m.cor === "string" &&
    STATUS.includes(m.status)
  );
}

/** Lê as metas do armazenamento. Itens inválidos são descartados sem derrubar a lista. */
export function interpretarMetas(raw: string | null): Meta[] {
  if (!raw) return [];
  try {
    const dados = JSON.parse(raw);
    if (!Array.isArray(dados)) return [];
    return dados.filter(ehMeta).map((m) => ({
      ...m,
      descricao: typeof m.descricao === "string" ? m.descricao : undefined,
      concluidaManualmente: m.concluidaManualmente === true,
      contribuicoes: Array.isArray(m.contribuicoes) ? m.contribuicoes.filter(ehContribuicao) : [],
    }));
  } catch {
    return [];
  }
}

export function salvarMetas(lista: Meta[]): boolean {
  return gravarTexto(CHAVE_METAS, JSON.stringify(lista));
}

