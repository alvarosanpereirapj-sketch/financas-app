import type { Categoria, Lancamento } from "./categorias";
import { acumulado, percentual as percentualMeta, type Meta } from "./metas";
import { situacaoAtual, type Orcamento } from "./orcamentos";

// ---------- Meses ----------

export interface MesRef {
  ano: number;
  /** 1 a 12 */
  mes: number;
}

const NOMES_MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const arredondar = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n));

export function chaveMes(m: MesRef): string {
  return `${m.ano}-${String(m.mes).padStart(2, "0")}`;
}

export function mesDe(iso: string): MesRef {
  const [ano, mes] = iso.split("-").map(Number);
  return { ano, mes };
}

export function deslocarMes(m: MesRef, n: number): MesRef {
  const t = m.ano * 12 + (m.mes - 1) + n;
  return { ano: Math.floor(t / 12), mes: (t % 12) + 1 };
}

/** Meses terminando no mês de `hoje` (do mais antigo para o mais recente). */
export function ultimosMeses(hoje: string, n: number): MesRef[] {
  const base = mesDe(hoje);
  return Array.from({ length: n }, (_, i) => deslocarMes(base, i - (n - 1)));
}

/** Rótulo curto, como "dez/26". */
export function rotuloMes(m: MesRef): string {
  return `${NOMES_MES[m.mes - 1]}/${String(m.ano).slice(2)}`;
}

function naoAposHoje(m: MesRef, hoje: string): boolean {
  return chaveMes(m) <= chaveMes(mesDe(hoje));
}

// ---------- Totais ----------

export interface TotaisMes {
  mes: MesRef;
  receitas: number;
  despesas: number;
  saldo: number;
  temMovimento: boolean;
  /** Porcentagem da receita que sobrou. null sem receita no mês. */
  taxaEconomia: number | null;
  /** Porcentagem da receita comprometida com despesas. null sem receita no mês. */
  comprometido: number | null;
}

export function totaisDoMes(lancamentos: Lancamento[], m: MesRef): TotaisMes {
  const chave = chaveMes(m);
  let receitas = 0;
  let despesas = 0;
  let temMovimento = false;
  for (const l of lancamentos) {
    if (l.data.slice(0, 7) !== chave) continue;
    temMovimento = true;
    if (l.tipo === "entrada") receitas += l.valor;
    else despesas += l.valor;
  }
  receitas = arredondar(receitas);
  despesas = arredondar(despesas);
  return {
    mes: m,
    receitas,
    despesas,
    saldo: arredondar(receitas - despesas),
    temMovimento,
    taxaEconomia: receitas > 0 ? ((receitas - despesas) / receitas) * 100 : null,
    comprometido: receitas > 0 ? (despesas / receitas) * 100 : null,
  };
}

export function historicoMensal(lancamentos: Lancamento[], meses: MesRef[]): TotaisMes[] {
  return meses.map((m) => totaisDoMes(lancamentos, m));
}

/** Saldo acumulado até o fim do mês (receitas menos despesas desde o primeiro lançamento). */
export function saldoAcumuladoAte(lancamentos: Lancamento[], m: MesRef): number {
  const chave = chaveMes(m);
  let saldo = 0;
  for (const l of lancamentos) {
    if (l.data.slice(0, 7) > chave) continue;
    saldo += l.tipo === "entrada" ? l.valor : -l.valor;
  }
  return arredondar(saldo);
}

export function saldoAtual(lancamentos: Lancamento[]): number {
  let saldo = 0;
  for (const l of lancamentos) saldo += l.tipo === "entrada" ? l.valor : -l.valor;
  return arredondar(saldo);
}

// ---------- Categorias ----------

export interface GastoCategoria {
  categoriaId: string;
  total: number;
  /** Participação no total de despesas do mês, de 0 a 100. */
  participacao: number;
}

export function despesasPorCategoria(lancamentos: Lancamento[], m: MesRef): GastoCategoria[] {
  const chave = chaveMes(m);
  const mapa = new Map<string, number>();
  let total = 0;
  for (const l of lancamentos) {
    if (l.tipo !== "despesa" || l.data.slice(0, 7) !== chave) continue;
    mapa.set(l.categoriaId, (mapa.get(l.categoriaId) ?? 0) + l.valor);
    total += l.valor;
  }
  return [...mapa.entries()]
    .map(([categoriaId, t]) => ({ categoriaId, total: arredondar(t), participacao: total > 0 ? (t / total) * 100 : 0 }))
    .sort((a, b) => b.total - a.total);
}

// ---------- Pontuação ----------

export const PESOS = { equilibrio: 30, economia: 25, regularidade: 15, metas: 15, orcamentos: 15 } as const;
export type FatorId = keyof typeof PESOS;

export interface Fator {
  id: FatorId;
  nome: string;
  peso: number;
  /** null quando não há dados suficientes. Esse fator não entra na média. */
  score: number | null;
  detalhe: string;
  explicacao: string;
}

function somaMeses(lancamentos: Lancamento[], meses: MesRef[]) {
  const chaves = new Set(meses.map(chaveMes));
  let receitas = 0;
  let despesas = 0;
  for (const l of lancamentos) {
    if (!chaves.has(l.data.slice(0, 7))) continue;
    if (l.tipo === "entrada") receitas += l.valor;
    else despesas += l.valor;
  }
  return { receitas: arredondar(receitas), despesas: arredondar(despesas) };
}

export function fatorEquilibrio(lancamentos: Lancamento[], meses: MesRef[]): Fator {
  const base = { id: "equilibrio" as const, nome: "Equilíbrio entre receitas e despesas", peso: PESOS.equilibrio };
  const { receitas, despesas } = somaMeses(lancamentos, meses);
  const explicacao =
    "Gastar até metade da renda vale a pontuação máxima. Quanto mais a despesa se aproxima da receita, menor a pontuação; a partir de 150% da receita ela chega a zero.";
  if (receitas === 0 && despesas === 0) return { ...base, score: null, detalhe: "Sem movimentações nos últimos 3 meses.", explicacao };
  if (receitas === 0) return { ...base, score: 0, detalhe: "Há despesas, mas nenhuma receita registrada nos últimos 3 meses.", explicacao };
  const razao = despesas / receitas;
  return {
    ...base,
    score: clamp(100 - (razao - 0.5) * 100),
    detalhe: `Despesas equivalem a ${Math.round(razao * 100)}% das receitas (últimos 3 meses).`,
    explicacao,
  };
}

export function fatorEconomia(lancamentos: Lancamento[], meses: MesRef[]): Fator {
  const base = { id: "economia" as const, nome: "Capacidade de economizar", peso: PESOS.economia };
  const { receitas, despesas } = somaMeses(lancamentos, meses);
  const explicacao = "Guardar 20% da renda vale a pontuação máxima. Quanto menor a sobra, menor a pontuação, e gastar mais do que se recebe zera o fator.";
  if (receitas === 0) return { ...base, score: null, detalhe: "Sem receitas registradas nos últimos 3 meses.", explicacao };
  const taxa = ((receitas - despesas) / receitas) * 100;
  return {
    ...base,
    score: clamp((taxa / 20) * 100),
    detalhe: `Sobrou ${taxa.toFixed(1).replace(".", ",")}% da renda (últimos 3 meses).`,
    explicacao,
  };
}

export function fatorRegularidade(lancamentos: Lancamento[], hoje: string): Fator {
  const base = { id: "regularidade" as const, nome: "Regularidade dos gastos", peso: PESOS.regularidade };
  const explicacao =
    "Mede em quantos dos últimos meses (até 6) houve despesas e quão parecidos foram os valores mensais. Meses antes do primeiro lançamento não contam.";
  if (lancamentos.length === 0) return { ...base, score: null, detalhe: "Sem lançamentos.", explicacao };

  const primeiro = lancamentos.reduce((min, l) => (l.data.slice(0, 7) < min ? l.data.slice(0, 7) : min), "9999-12");
  const meses = ultimosMeses(hoje, 6).filter((m) => chaveMes(m) >= primeiro);
  const n = meses.length;
  if (n === 0) return { ...base, score: null, detalhe: "Sem meses suficientes para avaliar.", explicacao };

  const gastos = meses.map((m) => totaisDoMes(lancamentos, m).despesas);
  const comDespesa = gastos.filter((g) => g > 0).length;
  const presenca = comDespesa / n;
  const media = gastos.reduce((s, g) => s + g, 0) / n;

  if (n >= 2 && media > 0) {
    const desvio = Math.sqrt(gastos.reduce((s, g) => s + (g - media) ** 2, 0) / n);
    const estabilidade = clamp((1 - desvio / media) * 100);
    return {
      ...base,
      score: 0.5 * presenca * 100 + 0.5 * estabilidade,
      detalhe: `Despesas em ${comDespesa} de ${n} meses, com variação mensal ${Math.round((desvio / media) * 100)}% da média.`,
      explicacao,
    };
  }
  return {
    ...base,
    score: presenca * 100,
    detalhe: `Despesas em ${comDespesa} de ${n} mês(es). Com menos de 2 meses, a variação ainda não é considerada.`,
    explicacao,
  };
}

export function fatorMetas(metas: Meta[]): Fator {
  const base = { id: "metas" as const, nome: "Progresso das metas", peso: PESOS.metas };
  const ativas = metas.filter((m) => m.status !== "pausada");
  const explicacao = "Média do progresso das metas não pausadas. Metas concluídas contam como 100%.";
  if (ativas.length === 0) return { ...base, score: null, detalhe: "Nenhuma meta cadastrada.", explicacao };
  const progresso = ativas.map((m) => (m.status === "concluida" ? 100 : percentualMeta(m)));
  const media = progresso.reduce((s, p) => s + p, 0) / ativas.length;
  return {
    ...base,
    score: clamp(media),
    detalhe: `${ativas.length} meta(s) em acompanhamento, média de ${Math.floor(media)}% atingido.`,
    explicacao,
  };
}

export function fatorOrcamentos(orcamentos: Orcamento[], lancamentos: Lancamento[], hoje: string): Fator {
  const base = { id: "orcamentos" as const, nome: "Controle dos orçamentos", peso: PESOS.orcamentos };
  const explicacao = "Orçamentos ativos no período atual. Usar até 100% do limite vale a pontuação máxima; cada ponto acima de 100% tira um ponto.";
  const ativos = orcamentos
    .filter((o) => !o.pausado)
    .map((o) => situacaoAtual(o, lancamentos, hoje))
    .filter((s) => s.situacao === "em-andamento");
  if (ativos.length === 0) return { ...base, score: null, detalhe: "Nenhum orçamento ativo no período atual.", explicacao };
  const notas = ativos.map((s) => (s.percentual <= 100 ? 100 : Math.max(0, 100 - (s.percentual - 100))));
  const ultrapassados = ativos.filter((s) => s.percentual >= 100).length;
  return {
    ...base,
    score: notas.reduce((s, n) => s + n, 0) / notas.length,
    detalhe: `${ativos.length} orçamento(s) no período, ${ultrapassados} ultrapassado(s).`,
    explicacao,
  };
}

export interface Pontuacao {
  /** 0 a 100, ou null sem dados. */
  valor: number | null;
  fatores: Fator[];
  /** Quantos fatores não tinham dados suficientes. */
  semDados: number;
}

export function calcularPontuacao(lancamentos: Lancamento[], metas: Meta[], orcamentos: Orcamento[], hoje: string): Pontuacao {
  const tres = ultimosMeses(hoje, 3);
  const fatores = [
    fatorEquilibrio(lancamentos, tres),
    fatorEconomia(lancamentos, tres),
    fatorRegularidade(lancamentos, hoje),
    fatorMetas(metas),
    fatorOrcamentos(orcamentos, lancamentos, hoje),
  ];
  const disponiveis = fatores.filter((f) => f.score !== null);
  if (disponiveis.length === 0) return { valor: null, fatores, semDados: fatores.length };
  const pesoTotal = disponiveis.reduce((s, f) => s + f.peso, 0);
  const soma = disponiveis.reduce((s, f) => s + (f.score as number) * f.peso, 0);
  return { valor: Math.round(soma / pesoTotal), fatores, semDados: fatores.length - disponiveis.length };
}

/** Pontuação de um mês passado, com equilíbrio e economia (os únicos fatores que dependem só de lançamentos). */
export function pontuacaoEmMes(lancamentos: Lancamento[], m: MesRef): number | null {
  const janela = [deslocarMes(m, -2), deslocarMes(m, -1), m];
  const eq = fatorEquilibrio(lancamentos, janela).score;
  const ec = fatorEconomia(lancamentos, janela).score;
  const itens: [number, number][] = [];
  if (eq !== null) itens.push([eq, PESOS.equilibrio]);
  if (ec !== null) itens.push([ec, PESOS.economia]);
  if (itens.length === 0) return null;
  const peso = itens.reduce((s, [, p]) => s + p, 0);
  return Math.round(itens.reduce((s, [v, p]) => s + v * p, 0) / peso);
}

export const EXPLICACAO_PONTUACAO =
  "A pontuação vai de 0 a 100 e é a média ponderada de cinco fatores: equilíbrio entre receitas e despesas (30), capacidade de economizar (25), regularidade dos gastos (15), progresso das metas (15) e controle dos orçamentos (15). Quando um fator não tem dados, ele sai do cálculo e os pesos dos demais são reajustados. Esta pontuação é apenas uma referência educativa sobre a organização dos seus registros. Ela não é uma avaliação de crédito, não é um diagnóstico profissional e não garante estabilidade financeira.";

export function rotuloPontuacao(valor: number | null): string {
  if (valor === null) return "Sem dados suficientes";
  if (valor >= 80) return "Situação equilibrada";
  if (valor >= 60) return "Bom caminho, com pontos a ajustar";
  if (valor >= 40) return "Atenção a alguns pontos";
  return "Pontos a melhorar";
}

// ---------- Diagnóstico ----------

export type Gravidade = "alerta" | "atencao" | "positivo" | "info";

export interface Achado {
  id: string;
  gravidade: Gravidade;
  titulo: string;
  explicacao: string;
  sugestao: string;
}

const reais = (n: number) => `R$ ${n.toFixed(2).replace(".", ",")}`;

export function diagnostico(lancamentos: Lancamento[], orcamentos: Orcamento[], metas: Meta[], categorias: Categoria[], hoje: string): Achado[] {
  const achados: Achado[] = [];
  const mesAtual = mesDe(hoje);
  const atual = totaisDoMes(lancamentos, mesAtual);
  const anteriores = [deslocarMes(mesAtual, -3), deslocarMes(mesAtual, -2), deslocarMes(mesAtual, -1)].map((m) => totaisDoMes(lancamentos, m));

  if (!atual.temMovimento) {
    achados.push({
      id: "sem-mes",
      gravidade: "info",
      titulo: "Sem lançamentos neste mês",
      explicacao: "Ainda não há receitas nem despesas registradas no mês atual.",
      sugestao: "Registre as movimentações assim que acontecerem para que o diagnóstico reflita sua rotina.",
    });
  }

  if (atual.receitas + atual.despesas > 0 && atual.despesas > atual.receitas) {
    achados.push({
      id: "despesas-maiores",
      gravidade: "alerta",
      titulo: "Despesas maiores que as receitas",
      explicacao: `Neste mês foram registrados ${reais(atual.despesas)} em despesas e ${reais(atual.receitas)} em receitas.`,
      sugestao: "Revise as despesas da categoria que mais pesa no mês e veja o que pode ser adiado ou reduzido.",
    });
  }

  // Aumento por categoria (compara com a média dos meses anteriores em que houve gasto)
  const gastosAtuais = despesasPorCategoria(lancamentos, mesAtual);
  for (const g of gastosAtuais) {
    const historicoCat = [deslocarMes(mesAtual, -3), deslocarMes(mesAtual, -2), deslocarMes(mesAtual, -1)]
      .map((m) => despesasPorCategoria(lancamentos, m).find((x) => x.categoriaId === g.categoriaId)?.total ?? 0)
      .filter((v) => v > 0);
    if (historicoCat.length === 0) continue;
    const media = historicoCat.reduce((s, v) => s + v, 0) / historicoCat.length;
    const aumento = g.total - media;
    if (g.total > media * 1.3 && aumento >= 50) {
      const nome = categorias.find((c) => c.id === g.categoriaId)?.nome ?? "Categoria removida";
      achados.push({
        id: `aumento-${g.categoriaId}`,
        gravidade: "atencao",
        titulo: `Gastos com ${nome} aumentaram`,
        explicacao: `Neste mês foram ${reais(g.total)}, contra uma média de ${reais(media)} nos meses anteriores com gasto (+${Math.round((aumento / media) * 100)}%).`,
        sugestao: "Veja se o aumento foi pontual. Se for recorrente, defina um orçamento para essa categoria.",
      });
    }
  }

  // Capacidade de economizar
  const taxasAnteriores = anteriores.filter((t) => t.taxaEconomia !== null).map((t) => t.taxaEconomia as number);
  if (atual.taxaEconomia !== null && taxasAnteriores.length > 0) {
    const media = taxasAnteriores.reduce((s, v) => s + v, 0) / taxasAnteriores.length;
    if (atual.taxaEconomia < media - 5) {
      achados.push({
        id: "queda-economia",
        gravidade: "atencao",
        titulo: "A capacidade de economizar caiu",
        explicacao: `Neste mês sobrou ${atual.taxaEconomia.toFixed(1).replace(".", ",")}% da renda, contra uma média de ${media.toFixed(1).replace(".", ",")}% nos meses anteriores.`,
        sugestao: "Compare as despesas deste mês com as do mês anterior para identificar o que mudou.",
      });
    }
  }
  if (atual.taxaEconomia !== null && atual.taxaEconomia >= 20) {
    achados.push({
      id: "boa-economia",
      gravidade: "positivo",
      titulo: "Você guardou uma parte boa da renda",
      explicacao: `Neste mês sobrou ${atual.taxaEconomia.toFixed(1).replace(".", ",")}% da renda registrada.`,
      sugestao: "Se quiser, direcione essa sobra para uma meta ou para a reserva financeira.",
    });
  }

  // Metas próximas
  for (const m of metas) {
    if (m.status !== "andamento") continue;
    const p = percentualMeta(m);
    if (p >= 80 && p < 100) {
      achados.push({
        id: `meta-${m.id}`,
        gravidade: "positivo",
        titulo: `Meta "${m.nome}" está perto de ser alcançada`,
        explicacao: `Já são ${p}% do valor desejado, faltando ${reais(Math.max(0, m.valorAlvo - acumulado(m)))}.`,
        sugestao: "Mantenha as contribuições regulares até o fim. Se possível, faça um aporte extra para terminar antes do prazo.",
      });
    }
  }

  // Orçamentos
  for (const o of orcamentos) {
    if (o.pausado) continue;
    const s = situacaoAtual(o, lancamentos, hoje);
    if (s.situacao !== "em-andamento") continue;
    if (s.percentual >= 100) {
      achados.push({
        id: `orc-${o.id}`,
        gravidade: "alerta",
        titulo: `Orçamento "${o.nome}" ultrapassado`,
        explicacao: `Foram ${reais(s.gasto)} de um limite de ${reais(o.valorMaximo)} neste período.`,
        sugestao: "Reveja os lançamentos da categoria e ajuste o limite se ele não condiz mais com a sua rotina.",
      });
    } else if (s.percentual >= 90) {
      achados.push({
        id: `orc-${o.id}`,
        gravidade: "atencao",
        titulo: `Orçamento "${o.nome}" perto do limite`,
        explicacao: `Já foram usados ${Math.floor(s.percentual)}% do limite de ${reais(o.valorMaximo)}.`,
        sugestao: "Antes de novas despesas nessa categoria, confira quanto ainda está disponível.",
      });
    }
  }

  return achados;
}

// ---------- Recomendações ----------

export interface Recomendacao {
  id: string;
  titulo: string;
  texto: string;
}

export function recomendacoes(lancamentos: Lancamento[], metas: Meta[], categorias: Categoria[], hoje: string): Recomendacao[] {
  const lista: Recomendacao[] = [];
  const tres = [deslocarMes(mesDe(hoje), -2), deslocarMes(mesDe(hoje), -1), mesDe(hoje)];
  const nomeDe = (id: string) => categorias.find((c) => c.id === id)?.nome ?? "Categoria removida";

  // Categorias com mais gastos nos últimos 3 meses
  const totaisCat = new Map<string, number>();
  let totalDespesas = 0;
  for (const m of tres) {
    for (const g of despesasPorCategoria(lancamentos, m)) {
      totaisCat.set(g.categoriaId, (totaisCat.get(g.categoriaId) ?? 0) + g.total);
      totalDespesas += g.total;
    }
  }
  const ranking = [...totaisCat.entries()].sort((a, b) => b[1] - a[1]);
  if (ranking.length > 0 && totalDespesas > 0) {
    const topo = ranking.slice(0, 3).map(([id, t]) => `${nomeDe(id)} (${Math.round((t / totalDespesas) * 100)}%)`);
    lista.push({
      id: "maiores-gastos",
      titulo: "Categorias com maiores gastos",
      texto: `Nos últimos 3 meses, as categorias que mais pesaram foram ${topo.join(", ")}. Elas são um bom ponto de partida para revisar hábitos.`,
    });

    const [idTop, totalTop] = ranking[0];
    const mediaMensal = Math.round(totalTop / 3 / 10) * 10;
    if (mediaMensal > 0) {
      lista.push({
        id: "sugestao-limite",
        titulo: "Sugestão de limite inicial",
        texto: `Um ponto de partida educativo para ${nomeDe(idTop)} seria um limite perto de ${reais(mediaMensal)} por mês, que é a média dos últimos 3 meses arredondada. Você pode criar esse orçamento na página de Orçamentos e ajustá-lo depois.`,
      });
    }
  }

  // Reserva financeira
  const mediaDespesas = tres.reduce((s, m) => s + totaisDoMes(lancamentos, m).despesas, 0) / 3;
  const temReserva = metas.some((m) => m.finalidade === "Reserva de emergência");
  if (!temReserva) {
    lista.push({
      id: "reserva",
      titulo: "Considere uma reserva financeira",
      texto:
        mediaDespesas > 0
          ? `Uma reserva de emergência costuma ser planejada para cobrir alguns meses de despesas. Como referência para planejar, três meses das suas despesas médias seriam ${reais(Math.round(mediaDespesas * 3))}. Esse valor é apenas um ponto de partida: crie uma meta na página de Metas com a finalidade "Reserva de emergência" para acompanhar.`
          : `Uma reserva de emergência ajuda a atravessar imprevistos. Crie uma meta com a finalidade "Reserva de emergência" na página de Metas para acompanhar o progresso.`,
    });
  } else {
    const reserva = metas.find((m) => m.finalidade === "Reserva de emergência");
    if (reserva) {
      lista.push({
        id: "reserva-progresso",
        titulo: "Acompanhe sua reserva",
        texto: `Sua meta de reserva de emergência está em ${reserva.status === "concluida" ? 100 : percentualMeta(reserva)}%. Continuar contribuindo, mesmo com valores pequenos, mantém o hábito.`,
      });
    }
  }

  // Assinaturas
  const assinaturas = totaisCat.get("assinaturas") ?? 0;
  if (assinaturas > 0) {
    lista.push({
      id: "assinaturas",
      titulo: "Revise as assinaturas",
      texto: `Nos últimos 3 meses você registrou ${reais(assinaturas)} em Assinaturas. Vale conferir se todos os serviços ainda são usados.`,
    });
  }

  // Hábito de registro
  const mesesComRegistro = ultimosMeses(hoje, 6).filter((m) => totaisDoMes(lancamentos, m).temMovimento).length;
  lista.push({
    id: "habito",
    titulo: "Acompanhe seus hábitos",
    texto: `Você registrou movimentações em ${mesesComRegistro} de 6 meses. Revisar o painel uma vez por mês ajuda a notar mudanças antes que elas pesem no orçamento.`,
  });

  return lista;
}
