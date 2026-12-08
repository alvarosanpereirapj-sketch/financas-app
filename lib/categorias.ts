import {
  Car,
  Dumbbell,
  Ellipsis,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Music,
  Plane,
  PiggyBank,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Tag,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { gravarTexto } from "./armazenamento";

export type TipoCategoria = "entrada" | "despesa" | "ambos";
export type TipoLancamento = "entrada" | "despesa";

export interface Categoria {
  id: string;
  nome: string;
  icone: string;
  cor: string;
  tipo: TipoCategoria;
  descricao: string;
}

export interface Lancamento {
  id: string;
  tipo: TipoLancamento;
  categoriaId: string;
  /** Valor sempre positivo. O tipo define se soma ou subtrai. */
  valor: number;
  /** Data no formato AAAA-MM-DD. */
  data: string;
  descricao: string;
  observacoes?: string;
}

export type DadosCategoria = Omit<Categoria, "id">;

export const CHAVE_CATEGORIAS = "categorias";
export const CHAVE_LANCAMENTOS = "lancamentos";
export const NOME_MAX = 40;
export const DESCRICAO_MAX = 120;
export const ERRO_ARMAZENAMENTO =
  "Não foi possível salvar. Verifique se o navegador permite armazenamento local.";

export const ICONES: Record<string, { nome: string; Icone: LucideIcon }> = {
  utensilios: { nome: "Comida", Icone: UtensilsCrossed },
  carrinho: { nome: "Compras", Icone: ShoppingCart },
  sacola: { nome: "Sacola", Icone: ShoppingBag },
  carro: { nome: "Carro", Icone: Car },
  casa: { nome: "Casa", Icone: House },
  coracao: { nome: "Saúde", Icone: HeartPulse },
  estudo: { nome: "Estudo", Icone: GraduationCap },
  musica: { nome: "Lazer", Icone: Music },
  controle: { nome: "Jogos", Icone: Gamepad2 },
  repeticao: { nome: "Recorrente", Icone: Repeat },
  carteira: { nome: "Carteira", Icone: Wallet },
  grafico: { nome: "Investimento", Icone: TrendingUp },
  cofrinho: { nome: "Poupança", Icone: PiggyBank },
  presente: { nome: "Presente", Icone: Gift },
  viagem: { nome: "Viagem", Icone: Plane },
  halter: { nome: "Exercício", Icone: Dumbbell },
  etiqueta: { nome: "Etiqueta", Icone: Tag },
  reticencias: { nome: "Outros", Icone: Ellipsis },
};

export const CORES = [
  "#2F5D4A",
  "#B4532A",
  "#3B6E8F",
  "#8A6D1F",
  "#6B4E8C",
  "#A34A6B",
  "#4F7A3A",
  "#5C6B73",
  "#C08A2B",
  "#2D6A6A",
];

export const ROTULO_TIPO: Record<TipoCategoria, string> = {
  entrada: "Entrada",
  despesa: "Despesa",
  ambos: "Entrada e despesa",
};

/** Categorias iniciais. IDs fixos, para que a carga inicial seja sempre a mesma. */
export const SEMENTES: Categoria[] = [
  { id: "alimentacao", nome: "Alimentação", icone: "utensilios", cor: "#B4532A", tipo: "despesa", descricao: "Restaurantes, lanches e delivery" },
  { id: "mercado", nome: "Mercado", icone: "carrinho", cor: "#4F7A3A", tipo: "despesa", descricao: "Supermercado, feira e padaria" },
  { id: "transporte", nome: "Transporte", icone: "carro", cor: "#3B6E8F", tipo: "despesa", descricao: "Combustível, ônibus e aplicativos" },
  { id: "moradia", nome: "Moradia", icone: "casa", cor: "#8A6D1F", tipo: "despesa", descricao: "Aluguel, condomínio e contas da casa" },
  { id: "saude", nome: "Saúde", icone: "coracao", cor: "#A34A6B", tipo: "despesa", descricao: "Consultas, exames e remédios" },
  { id: "educacao", nome: "Educação", icone: "estudo", cor: "#6B4E8C", tipo: "despesa", descricao: "Cursos, livros e mensalidades" },
  { id: "lazer", nome: "Lazer", icone: "musica", cor: "#2D6A6A", tipo: "despesa", descricao: "Cinema, shows e passeios" },
  { id: "jogos", nome: "Jogos", icone: "controle", cor: "#5C6B73", tipo: "despesa", descricao: "Jogos e compras dentro de jogos" },
  { id: "assinaturas", nome: "Assinaturas", icone: "repeticao", cor: "#C08A2B", tipo: "despesa", descricao: "Serviços cobrados todo mês" },
  { id: "salario", nome: "Salário", icone: "carteira", cor: "#2F5D4A", tipo: "entrada", descricao: "Pagamentos fixos do trabalho" },
  { id: "investimentos", nome: "Investimentos", icone: "grafico", cor: "#2F5D4A", tipo: "ambos", descricao: "Rendimentos e aplicações" },
  { id: "outros", nome: "Outros", icone: "reticencias", cor: "#5C6B73", tipo: "ambos", descricao: "Gastos e ganhos que não cabem nas outras" },
];

// ---------- Leitura e interpretação do armazenamento ----------

function ehCategoria(x: unknown): x is Categoria {
  const c = x as Categoria;
  return (
    !!c &&
    typeof c.id === "string" &&
    typeof c.nome === "string" &&
    typeof c.icone === "string" &&
    typeof c.cor === "string" &&
    typeof c.descricao === "string" &&
    (c.tipo === "entrada" || c.tipo === "despesa" || c.tipo === "ambos")
  );
}

function ehLancamento(x: unknown): x is Lancamento {
  const l = x as Lancamento;
  return (
    !!l &&
    typeof l.id === "string" &&
    typeof l.categoriaId === "string" &&
    typeof l.valor === "number" &&
    (l.tipo === "entrada" || l.tipo === "despesa")
  );
}

function lerLista<T>(raw: string | null, valido: (x: unknown) => x is T): T[] | null {
  if (raw === null) return null;
  try {
    const dados = JSON.parse(raw);
    return Array.isArray(dados) ? dados.filter(valido) : null;
  } catch {
    return null;
  }
}

/** Sem dados salvos, usa as categorias iniciais. Dados corrompidos também caem nelas. */
export function interpretarCategorias(raw: string | null): Categoria[] {
  return lerLista(raw, ehCategoria) ?? SEMENTES;
}

export function interpretarLancamentos(raw: string | null): Lancamento[] {
  return lerLista(raw, ehLancamento) ?? [];
}

export function salvarCategorias(lista: Categoria[]): boolean {
  return gravarTexto(CHAVE_CATEGORIAS, JSON.stringify(lista));
}

export function salvarLancamentos(lista: Lancamento[]): boolean {
  return gravarTexto(CHAVE_LANCAMENTOS, JSON.stringify(lista));
}

// ---------- Regras ----------

/** Uma categoria "ambos" aceita entrada e despesa. As outras aceitam só o próprio tipo. */
export function aceita(tipoCategoria: TipoCategoria, tipoLancamento: TipoLancamento): boolean {
  return tipoCategoria === "ambos" || tipoCategoria === tipoLancamento;
}

export function normalizarDados(d: DadosCategoria): DadosCategoria {
  return { ...d, nome: d.nome.trim(), descricao: d.descricao.trim() };
}

export function gerarId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function novaCategoria(dados: DadosCategoria): Categoria {
  return { id: gerarId(), ...normalizarDados(dados) };
}

/** Retorna a primeira mensagem de erro, ou null se os dados forem válidos. */
export function validarDados(dados: DadosCategoria, categorias: Categoria[], idAtual?: string): string | null {
  const nome = dados.nome.trim();
  if (!nome) return "Dê um nome para a categoria.";
  if (nome.length > NOME_MAX) return `O nome pode ter até ${NOME_MAX} caracteres.`;
  const repetido = categorias.some(
    (c) => c.id !== idAtual && c.nome.trim().toLowerCase() === nome.toLowerCase()
  );
  if (repetido) return "Já existe uma categoria com esse nome.";
  if (!ICONES[dados.icone]) return "Escolha um ícone.";
  if (!CORES.includes(dados.cor)) return "Escolha uma cor.";
  if (dados.descricao.trim().length > DESCRICAO_MAX) return `A descrição pode ter até ${DESCRICAO_MAX} caracteres.`;
  return null;
}

/** Impede mudar o tipo de uma categoria quando já há lançamentos incompatíveis com ele. */
export function validarMudancaDeTipo(id: string, novoTipo: TipoCategoria, lancamentos: Lancamento[]): string | null {
  const incompativeis = lancamentos.filter((l) => l.categoriaId === id && !aceita(novoTipo, l.tipo));
  if (incompativeis.length === 0) return null;
  const tipoLabel = incompativeis[0].tipo === "entrada" ? "entrada" : "despesa";
  return `Esta categoria tem ${plural(incompativeis.length, "lançamento", "lançamentos")} de ${tipoLabel}. Mantenha o tipo atual ou escolha "Entrada e despesa".`;
}

export function lancamentosDaCategoria(id: string, lancamentos: Lancamento[]): Lancamento[] {
  return lancamentos.filter((l) => l.categoriaId === id);
}

export function contarUsos(lancamentos: Lancamento[]): Record<string, number> {
  const contagem: Record<string, number> = {};
  lancamentos.forEach((l) => {
    contagem[l.categoriaId] = (contagem[l.categoriaId] ?? 0) + 1;
  });
  return contagem;
}

/** Categorias para onde os lançamentos de `id` podem ser movidos sem perder compatibilidade. */
export function destinosPossiveis(id: string, categorias: Categoria[], lancamentos: Lancamento[]): Categoria[] {
  const usados = lancamentosDaCategoria(id, lancamentos);
  return categorias.filter((c) => c.id !== id && usados.every((l) => aceita(c.tipo, l.tipo)));
}

export type ResultadoExclusao =
  | { erro: string }
  | { categorias: Categoria[]; lancamentos: Lancamento[]; movidos: number; destino?: Categoria };

/**
 * Calcula a exclusão sem gravar nada. Se a categoria estiver em uso,
 * os lançamentos são movidos para um destino compatível antes de a categoria sair.
 */
export function planejarExclusao(
  id: string,
  categorias: Categoria[],
  lancamentos: Lancamento[],
  destinoId?: string
): ResultadoExclusao {
  if (categorias.length <= 1) return { erro: "Mantenha pelo menos uma categoria." };

  const usados = lancamentosDaCategoria(id, lancamentos);
  if (usados.length === 0) {
    return { categorias: categorias.filter((c) => c.id !== id), lancamentos, movidos: 0 };
  }

  if (!destinoId) return { erro: "Escolha para qual categoria os lançamentos devem ir." };
  const destino = destinosPossiveis(id, categorias, lancamentos).find((c) => c.id === destinoId);
  if (!destino) return { erro: "Escolha uma categoria compatível com esses lançamentos." };

  return {
    categorias: categorias.filter((c) => c.id !== id),
    lancamentos: lancamentos.map((l) => (l.categoriaId === id ? { ...l, categoriaId: destinoId } : l)),
    movidos: usados.length,
    destino,
  };
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}
