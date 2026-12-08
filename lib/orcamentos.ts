import { aceita, gerarId, type Categoria, type Lancamento } from "./categorias";
import { gravarTexto } from "./armazenamento";
import { hojeIso, paraIso } from "./lancamentos";

export type Periodo = "semanal" | "mensal" | "anual";
export type Nivel = "planejado" | "metade" | "atencao" | "limite" | "ultrapassado";

export interface Orcamento {
  id: string;
  nome: string;
  categoriaId: string;
  valorMaximo: number;
  periodo: Periodo;
  /** AAAA-MM-DD. Os períodos começam sempre neste dia. */
  dataInicio: string;
  /** AAAA-MM-DD ou null (sem término). */
  dataTermino: string | null;
  pausado: boolean;
}

export type DadosOrcamento = Omit<Orcamento, "id" | "pausado">;

export interface Janela {
  inicio: string;
  fim: string;
}

export const CHAVE_ORCAMENTOS = "orcamentos";
export const NOME_ORCAMENTO_MAX = 60;
export const VALOR_MAX = 999_999_999.99;
export const ROTULO_PERIODO: Record<Periodo, string> = { semanal: "Semanal", mensal: "Mensal", anual: "Anual" };
export const ROTULO_NIVEL: Record<Nivel, string> = {
  planejado: "Dentro do planejado",
  metade: "Mais da metade usada",
  atencao: "Atenção",
  limite: "Próximo do limite",
  ultrapassado: "Orçamento ultrapassado",
};

const PERIODOS: Periodo[] = ["semanal", "mensal", "anual"];
const DIA_MS = 24 * 60 * 60 * 1000;
const arredondar = (n: number) => Math.round(n * 100) / 100;

// ---------- Datas (sempre em UTC, para não haver deslocamento de fuso) ----------

function dataValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00`);
  return !Number.isNaN(d.getTime()) && paraIso(d) === iso;
}

function partes(iso: string): [number, number, number] {
  const [a, m, d] = iso.split("-").map(Number);
  return [a, m, d];
}

function paraIsoUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function somarDias(iso: string, n: number): string {
  const [a, m, d] = partes(iso);
  return paraIsoUtc(Date.UTC(a, m - 1, d) + n * DIA_MS);
}

/** Soma meses mantendo o dia de início; se o mês não tiver esse dia, usa o último dia do mês. */
export function somarMeses(iso: string, n: number): string {
  const [a, m, d] = partes(iso);
  const alvo = new Date(Date.UTC(a, m - 1 + n, 1));
  const ano = alvo.getUTCFullYear();
  const mes = alvo.getUTCMonth();
  const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  return paraIsoUtc(Date.UTC(ano, mes, Math.min(d, ultimoDia)));
}

/** Início do período de número k (0 = primeiro). */
export function inicioDoPeriodo(orc: Pick<Orcamento, "dataInicio" | "periodo">, k: number): string {
  if (orc.periodo === "semanal") return somarDias(orc.dataInicio, 7 * k);
  if (orc.periodo === "mensal") return somarMeses(orc.dataInicio, k);
  return somarMeses(orc.dataInicio, 12 * k);
}

/** Janela (início e fim, inclusivos) do período k, respeitando a data de término. */
export function janelaDo(orc: Orcamento, k: number): Janela {
  const inicio = inicioDoPeriodo(orc, k);
  let fim = somarDias(inicioDoPeriodo(orc, k + 1), -1);
  if (orc.dataTermino && fim > orc.dataTermino) fim = orc.dataTermino;
  return { inicio, fim };
}

/** Todas as janelas que começam até `ate` (e até o término, se houver). */
export function janelasAte(orc: Orcamento, ate: string): Janela[] {
  const limite = orc.dataTermino && orc.dataTermino < ate ? orc.dataTermino : ate;
  const lista: Janela[] = [];
  for (let k = 0; k < 2000; k++) {
    if (inicioDoPeriodo(orc, k) > limite) break;
    lista.push(janelaDo(orc, k));
  }
  return lista;
}

export type SituacaoOrcamento = "agendado" | "em-andamento" | "encerrado";

export function periodoAtual(orc: Orcamento, hoje: string = hojeIso()): { janela: Janela; situacao: SituacaoOrcamento } {
  const lista = janelasAte(orc, hoje);
  if (lista.length === 0) return { janela: janelaDo(orc, 0), situacao: "agendado" };
  const ultima = lista[lista.length - 1];
  if (orc.dataTermino && hoje > orc.dataTermino) return { janela: ultima, situacao: "encerrado" };
  return { janela: ultima, situacao: "em-andamento" };
}

// ---------- Gastos e níveis ----------

/**
 * Soma as despesas da categoria dentro da janela.
 * Cada lançamento entra uma única vez (por id), e receitas nunca entram.
 */
export function gastoNaJanela(orc: Orcamento, janela: Janela, lancamentos: Lancamento[]): number {
  const vistos = new Set<string>();
  let total = 0;
  for (const l of lancamentos) {
    if (l.tipo !== "despesa") continue;
    if (l.categoriaId !== orc.categoriaId) continue;
    if (l.data < janela.inicio || l.data > janela.fim) continue;
    if (vistos.has(l.id)) continue;
    vistos.add(l.id);
    total += l.valor;
  }
  return arredondar(total);
}

export function percentualUsado(gasto: number, limite: number): number {
  return limite > 0 ? (gasto / limite) * 100 : 0;
}

export function nivelDe(percentual: number): Nivel {
  if (percentual >= 100) return "ultrapassado";
  if (percentual >= 90) return "limite";
  if (percentual >= 75) return "atencao";
  if (percentual > 50) return "metade";
  return "planejado";
}

export interface SituacaoAtual {
  janela: Janela;
  situacao: SituacaoOrcamento;
  gasto: number;
  disponivel: number;
  percentual: number;
  nivel: Nivel;
}

export function situacaoAtual(orc: Orcamento, lancamentos: Lancamento[], hoje: string = hojeIso()): SituacaoAtual {
  const { janela, situacao } = periodoAtual(orc, hoje);
  const gasto = situacao === "agendado" ? 0 : gastoNaJanela(orc, janela, lancamentos);
  const percentual = percentualUsado(gasto, orc.valorMaximo);
  return {
    janela,
    situacao,
    gasto,
    disponivel: arredondar(orc.valorMaximo - gasto),
    percentual,
    nivel: nivelDe(percentual),
  };
}

export interface LinhaHistorico {
  janela: Janela;
  gasto: number;
  limite: number;
  percentual: number;
  nivel: Nivel;
  atual: boolean;
}

/** Resultado de cada período, do mais recente para o mais antigo. */
export function historico(orc: Orcamento, lancamentos: Lancamento[], hoje: string = hojeIso()): LinhaHistorico[] {
  const atualInicio = periodoAtual(orc, hoje).janela.inicio;
  return janelasAte(orc, hoje)
    .map((janela) => {
      const gasto = gastoNaJanela(orc, janela, lancamentos);
      const percentual = percentualUsado(gasto, orc.valorMaximo);
      return { janela, gasto, limite: orc.valorMaximo, percentual, nivel: nivelDe(percentual), atual: janela.inicio === atualInicio };
    })
    .reverse();
}

export interface ResumoOrcamentos {
  ativos: number;
  planejado: number;
  gasto: number;
  restante: number;
  ultrapassados: number;
}

/** Considera só orçamentos ativos (não pausados e não encerrados), no período atual de cada um. */
export function resumoOrcamentos(orcs: Orcamento[], lancamentos: Lancamento[], hoje: string = hojeIso()): ResumoOrcamentos {
  const r: ResumoOrcamentos = { ativos: 0, planejado: 0, gasto: 0, restante: 0, ultrapassados: 0 };
  for (const o of orcs) {
    if (o.pausado) continue;
    const s = situacaoAtual(o, lancamentos, hoje);
    if (s.situacao === "encerrado") continue;
    r.ativos++;
    r.planejado = arredondar(r.planejado + o.valorMaximo);
    r.gasto = arredondar(r.gasto + s.gasto);
    if (s.nivel === "ultrapassado") r.ultrapassados++;
  }
  r.restante = arredondar(r.planejado - r.gasto);
  return r;
}

// ---------- Validação ----------

export function validarOrcamento(d: DadosOrcamento, categorias: Categoria[]): string | null {
  const nome = d.nome.trim();
  if (!nome) return "Dê um nome para o orçamento.";
  if (nome.length > NOME_ORCAMENTO_MAX) return `O nome pode ter até ${NOME_ORCAMENTO_MAX} caracteres.`;
  const categoria = categorias.find((c) => c.id === d.categoriaId);
  if (!categoria) return "Escolha uma categoria.";
  if (!aceita(categoria.tipo, "despesa")) return `A categoria "${categoria.nome}" não aceita despesas.`;
  if (!(d.valorMaximo > 0) || d.valorMaximo > VALOR_MAX) return "Informe um valor máximo maior que zero.";
  if (!PERIODOS.includes(d.periodo)) return "Escolha o período.";
  if (!dataValida(d.dataInicio)) return "Informe uma data de início válida.";
  if (d.dataTermino !== null) {
    if (!dataValida(d.dataTermino)) return "Informe uma data de término válida.";
    if (d.dataTermino < d.dataInicio) return "A data de término precisa ser depois da data de início.";
  }
  return null;
}

export function normalizarOrcamento(d: DadosOrcamento): DadosOrcamento {
  return {
    nome: d.nome.trim(),
    categoriaId: d.categoriaId,
    valorMaximo: arredondar(d.valorMaximo),
    periodo: d.periodo,
    dataInicio: d.dataInicio,
    dataTermino: d.dataTermino || null,
  };
}

export function criarOrcamento(d: DadosOrcamento): Orcamento {
  return { id: gerarId(), ...normalizarOrcamento(d), pausado: false };
}

export function atualizarOrcamento(o: Orcamento, d: DadosOrcamento): Orcamento {
  return { ...o, ...normalizarOrcamento(d) };
}

// ---------- Armazenamento ----------

function ehOrcamento(x: unknown): x is Orcamento {
  const o = x as Orcamento;
  return (
    !!o &&
    typeof o.id === "string" &&
    typeof o.nome === "string" &&
    typeof o.categoriaId === "string" &&
    typeof o.valorMaximo === "number" &&
    o.valorMaximo > 0 &&
    PERIODOS.includes(o.periodo) &&
    typeof o.dataInicio === "string" &&
    dataValida(o.dataInicio) &&
    (o.dataTermino === null || (typeof o.dataTermino === "string" && dataValida(o.dataTermino)))
  );
}

export function interpretarOrcamentos(raw: string | null): Orcamento[] {
  if (!raw) return [];
  try {
    const dados = JSON.parse(raw);
    if (!Array.isArray(dados)) return [];
    return dados.filter(ehOrcamento).map((o) => ({ ...o, dataTermino: o.dataTermino ?? null, pausado: o.pausado === true }));
  } catch {
    return [];
  }
}

export function salvarOrcamentos(lista: Orcamento[]): boolean {
  return gravarTexto(CHAVE_ORCAMENTOS, JSON.stringify(lista));
}


