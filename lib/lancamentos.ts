import {
  aceita,
  gerarId,
  type Categoria,
  type Lancamento,
  type TipoLancamento,
} from "./categorias";

export const DESCRICAO_LANCAMENTO_MAX = 80;
export const OBSERVACOES_LANCAMENTO_MAX = 300;
export const VALOR_MAX = 999_999_999.99;

export interface DadosLancamento {
  tipo: TipoLancamento;
  descricao: string;
  valor: number;
  data: string;
  categoriaId: string;
  observacoes: string;
}

// ---------- Datas ----------

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Converte uma data local para AAAA-MM-DD, sem o deslocamento de fuso do toISOString. */
export function paraIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function hojeIso(): string {
  return paraIso(new Date());
}

/** "2026-12-07" -> "07/12/2026" */
export function formatarDataCurta(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function dataValida(dataIso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataIso)) return false;
  const d = new Date(`${dataIso}T00:00:00`);
  return !Number.isNaN(d.getTime()) && paraIso(d) === dataIso;
}

// ---------- Valor em reais ----------

/**
 * Aceita "25,90", "1.234,56", "1234,5", "R$ 99" e "1.234" (milhar).
 * Retorna null quando o texto não é um valor positivo válido.
 */
export function interpretarValor(texto: string): number | null {
  let t = texto.trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!t) return null;

  if (t.includes(",")) {
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, "");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const n = Math.round(Number(t) * 100) / 100;
  return n > 0 ? n : null;
}

// ---------- Validação e criação ----------

/** Retorna a primeira mensagem de erro, ou null se o lançamento for válido. */
export function validarLancamento(dados: DadosLancamento, categorias: Categoria[]): string | null {
  if (!dados.descricao.trim()) return "Descreva o lançamento, por exemplo \"Mercado do mês\".";
  if (dados.descricao.trim().length > DESCRICAO_LANCAMENTO_MAX) {
    return `A descrição pode ter até ${DESCRICAO_LANCAMENTO_MAX} caracteres.`;
  }
  if (!(dados.valor > 0) || dados.valor > VALOR_MAX) return "Informe um valor válido, como 25,90.";
  if (!dataValida(dados.data)) return "Informe uma data válida.";
  if (!dados.categoriaId) return "Escolha uma categoria.";

  const categoria = categorias.find((c) => c.id === dados.categoriaId);
  if (!categoria) return "A categoria escolhida não existe mais. Escolha outra.";
  if (!aceita(categoria.tipo, dados.tipo)) {
    const tipoLabel = dados.tipo === "entrada" ? "receita" : "despesa";
    return `A categoria "${categoria.nome}" não aceita ${tipoLabel}. Escolha outra.`;
  }

  if (dados.observacoes.trim().length > OBSERVACOES_LANCAMENTO_MAX) {
    return `As observações podem ter até ${OBSERVACOES_LANCAMENTO_MAX} caracteres.`;
  }
  return null;
}

export function normalizarLancamento(dados: DadosLancamento): Omit<Lancamento, "id"> {
  return {
    tipo: dados.tipo,
    descricao: dados.descricao.trim(),
    valor: Math.round(dados.valor * 100) / 100,
    data: dados.data,
    categoriaId: dados.categoriaId,
    observacoes: dados.observacoes.trim() || undefined,
  };
}

export function criarLancamento(dados: DadosLancamento): Lancamento {
  return { id: gerarId(), ...normalizarLancamento(dados) };
}

// ---------- Filtros ----------

export type FiltroTipo = "todos" | TipoLancamento;
export type FiltroPeriodo = "todos" | "mes-atual" | "mes-anterior" | "personalizado";

export interface Filtros {
  tipo: FiltroTipo;
  categoriaId: string;
  periodo: FiltroPeriodo;
  de: string;
  ate: string;
}

export const FILTROS_INICIAIS: Filtros = {
  tipo: "todos",
  categoriaId: "",
  periodo: "todos",
  de: "",
  ate: "",
};

export function filtrosAtivos(f: Filtros): boolean {
  return f.tipo !== "todos" || f.categoriaId !== "" || f.periodo !== "todos";
}

/** Período personalizado com data inicial depois da final. */
export function filtrarPeriodoInvalido(f: Filtros): boolean {
  return f.periodo === "personalizado" && !!f.de && !!f.ate && f.de > f.ate;
}

/** Intervalo de datas (inclusivo) de um filtro de período. Ausente = sem limite. */
export function intervaloDoPeriodo(f: Filtros, agora: Date = new Date()): { de?: string; ate?: string } {
  const ano = agora.getFullYear();
  const mes = agora.getMonth();
  switch (f.periodo) {
    case "mes-atual":
      return { de: paraIso(new Date(ano, mes, 1)), ate: paraIso(new Date(ano, mes + 1, 0)) };
    case "mes-anterior":
      return { de: paraIso(new Date(ano, mes - 1, 1)), ate: paraIso(new Date(ano, mes, 0)) };
    case "personalizado":
      return { de: f.de || undefined, ate: f.ate || undefined };
    default:
      return {};
  }
}

/** Retorna os lançamentos filtrados, do mais recente para o mais antigo. */
export function filtrarLancamentos(lista: Lancamento[], f: Filtros, agora?: Date): Lancamento[] {
  const { de, ate } = intervaloDoPeriodo(f, agora);
  return lista
    .filter(
      (l) =>
        (f.tipo === "todos" || l.tipo === f.tipo) &&
        (!f.categoriaId || l.categoriaId === f.categoriaId) &&
        (!de || l.data >= de) &&
        (!ate || l.data <= ate)
    )
    .sort((a, b) => b.data.localeCompare(a.data) || a.descricao.localeCompare(b.descricao, "pt-BR"));
}

// ---------- Resumo ----------

export interface Resumo {
  receitas: number;
  despesas: number;
  saldo: number;
}

const centavos = (n: number) => Math.round(n * 100) / 100;

export function resumoDe(lista: Lancamento[]): Resumo {
  let receitas = 0;
  let despesas = 0;
  lista.forEach((l) => {
    if (l.tipo === "entrada") receitas += l.valor;
    else despesas += l.valor;
  });
  return { receitas: centavos(receitas), despesas: centavos(despesas), saldo: centavos(receitas - despesas) };
}
