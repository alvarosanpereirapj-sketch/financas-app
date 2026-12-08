"use client";

import { useMemo, useState } from "react";
import { formatarReais } from "@/lib/formatar";
import { formatarDataCurta, hojeIso } from "@/lib/lancamentos";
import { acumulado, percentual as percentualMeta, type Meta } from "@/lib/metas";
import { ICONES, type Categoria } from "@/lib/categorias";
import { situacaoAtual, type Orcamento } from "@/lib/orcamentos";
import {
  EXPLICACAO_PONTUACAO,
  calcularPontuacao,
  chaveMes,
  deslocarMes,
  despesasPorCategoria,
  diagnostico,
  historicoMensal,
  mesDe,
  pontuacaoEmMes,
  recomendacoes,
  rotuloMes,
  rotuloPontuacao,
  saldoAcumuladoAte,
  saldoAtual,
  totaisDoMes,
  ultimosMeses,
  type Gravidade,
  type MesRef,
} from "@/lib/saude";
import { usarCategorias, usarLancamentos } from "@/lib/use-categorias";
import { usarMetas } from "@/lib/use-metas";
import { usarOrcamentos } from "@/lib/use-orcamentos";
import { BarraOrcamento } from "@/components/orcamentos/barra-orcamento";
import { AnelPontuacao, BarrasMensais, LinhaMensal } from "./graficos";
import { QuizSaude } from "./quiz";

type Aba = "painel" | "quiz";

const COR_GRAVIDADE: Record<Gravidade, string> = {
  alerta: "#B91C1C",
  atencao: "#C08A2B",
  positivo: "#2F5D4A",
  info: "rgb(var(--tinta) / 0.6)",
};

const ROTULO_GRAVIDADE: Record<Gravidade, string> = {
  alerta: "Alerta",
  atencao: "Atenção",
  positivo: "Ponto positivo",
  info: "Informação",
};

const reaisOuTraco = (n: number | null) => (n === null ? "—" : formatarReais(n));
const porcentagem = (n: number | null) => (n === null ? "—" : `${n.toFixed(1).replace(".", ",")}%`);

export function GerenciadorSaude() {
  const lancamentos = usarLancamentos();
  const categorias = usarCategorias();
  const metas = usarMetas();
  const orcamentos = usarOrcamentos();
  const [aba, setAba] = useState<Aba>("painel");
  const [mesEscolhido, setMesEscolhido] = useState<string | null>(null);

  const hoje = hojeIso();
  const meses6 = useMemo<MesRef[]>(() => ultimosMeses(hoje, 6), [hoje]);
  const historico = useMemo(() => historicoMensal(lancamentos, meses6), [lancamentos, meses6]);
  const mesSelecionado: MesRef = useMemo(() => {
    const achado = meses6.find((m) => chaveMes(m) === mesEscolhido);
    return achado ?? meses6[meses6.length - 1];
  }, [meses6, mesEscolhido]);

  const totaisSel = useMemo(() => totaisDoMes(lancamentos, mesSelecionado), [lancamentos, mesSelecionado]);
  const totaisAnt = useMemo(() => totaisDoMes(lancamentos, deslocarMes(mesSelecionado, -1)), [lancamentos, mesSelecionado]);
  const gastosCat = useMemo(() => despesasPorCategoria(lancamentos, mesSelecionado), [lancamentos, mesSelecionado]);

  const pontuacao = useMemo(() => calcularPontuacao(lancamentos, metas, orcamentos, hoje), [lancamentos, metas, orcamentos, hoje]);
  const evolucaoPontuacao = useMemo(
    () => meses6.map((m) => ({ rotulo: rotuloMes(m), valor: pontuacaoEmMes(lancamentos, m) })),
    [lancamentos, meses6]
  );
  const evolucaoSaldo = useMemo(
    () => meses6.map((m) => ({ rotulo: rotuloMes(m), valor: saldoAcumuladoAte(lancamentos, m) })),
    [lancamentos, meses6]
  );

  const receitasTotais = useMemo(() => lancamentos.filter((l) => l.tipo === "entrada").reduce((s, l) => s + l.valor, 0), [lancamentos]);
  const despesasTotais = useMemo(() => lancamentos.filter((l) => l.tipo === "despesa").reduce((s, l) => s + l.valor, 0), [lancamentos]);
  const saldo = useMemo(() => saldoAtual(lancamentos), [lancamentos]);

  // Taxa de economia dos últimos 3 meses (só meses com receita entram no cálculo)
  const economia3 = useMemo(() => {
    const ts = [mesDe(hoje), deslocarMes(mesDe(hoje), -1), deslocarMes(mesDe(hoje), -2)].map((m) => totaisDoMes(lancamentos, m));
    const r = ts.reduce((s, t) => s + t.receitas, 0);
    const d = ts.reduce((s, t) => s + t.despesas, 0);
    return r > 0 ? ((r - d) / r) * 100 : null;
  }, [lancamentos, hoje]);

  const diagnosticos = useMemo(() => diagnostico(lancamentos, orcamentos, metas, categorias, hoje), [lancamentos, orcamentos, metas, categorias, hoje]);
  const recs = useMemo(() => recomendacoes(lancamentos, metas, categorias, hoje), [lancamentos, metas, categorias, hoje]);
  const porId = useMemo(() => new Map<string, Categoria>(categorias.map((c) => [c.id, c])), [categorias]);
  const metasAtivas = useMemo(() => metas.filter((m: Meta) => m.status !== "pausada"), [metas]);
  const orcamentosAtivos = useMemo(
    () => orcamentos.filter((o: Orcamento) => !o.pausado).map((o) => ({ o, s: situacaoAtual(o, lancamentos, hoje) })).filter((x) => x.s.situacao === "em-andamento"),
    [orcamentos, lancamentos, hoje]
  );

  const semDados = lancamentos.length === 0;
  const rotuloSel = rotuloMes(mesSelecionado);
  const anterior = deslocarMes(mesSelecionado, -1);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight">Saúde financeira</h1>
          <p className="mt-2 max-w-2xl text-tinta/70">
            Uma visão do seu momento financeiro, com base nos seus lançamentos, metas e orçamentos. Tudo é educativo e nada é inventado.
          </p>
        </div>
        <div role="tablist" aria-label="Seções" className="flex gap-2">
          {(["painel", "quiz"] as Aba[]).map((a) => (
            <button
              key={a}
              role="tab"
              aria-selected={aba === a}
              type="button"
              onClick={() => setAba(a)}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${aba === a ? "border-musgo bg-suave font-medium text-musgo" : "border-linha text-tinta/75 hover:text-tinta"}`}
            >
              {a === "painel" ? "Painel" : "Questionário"}
            </button>
          ))}
        </div>
      </header>

      {aba === "quiz" ? (
        <QuizSaude onVoltarPainel={() => setAba("painel")} />
      ) : (
        <>
          {semDados && (
            <section className="max-w-xl border-l-2 border-musgo pl-6">
              <h2 className="font-serif text-2xl">Ainda não há dados para analisar</h2>
              <p className="mt-2 text-tinta/75">
                Registre receitas e despesas em Lançamentos. Os indicadores, o diagnóstico e as recomendações aparecem conforme os dados chegam.
                Enquanto isso, você pode responder ao questionário.
              </p>
            </section>
          )}

          {/* Visão geral */}
          <section aria-labelledby="visao" className="flex flex-col gap-5">
            <h2 id="visao" className="font-serif text-2xl">
              Visão geral
            </h2>
            <div className="grid gap-6 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center gap-3">
                <AnelPontuacao valor={pontuacao.valor} />
                <p className="text-center text-sm font-medium">{rotuloPontuacao(pontuacao.valor)}</p>
                <p className="max-w-xs text-center text-xs text-tinta/55">
                  Pontuação automática, calculada com seus dados. Não é score de crédito nem avaliação profissional.
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-6 self-center md:grid-cols-3">
                <div>
                  <dt className="text-sm text-tinta/65">Receitas totais</dt>
                  <dd className="numero mt-1 text-2xl text-musgo">{formatarReais(receitasTotais)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-tinta/65">Despesas totais</dt>
                  <dd className="numero mt-1 text-2xl text-alerta">{formatarReais(despesasTotais)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-tinta/65">Saldo disponível</dt>
                  <dd className={`numero mt-1 text-2xl ${saldo < 0 ? "text-alerta" : ""}`}>{formatarReais(saldo)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-tinta/65">Economia (3 meses)</dt>
                  <dd className="numero mt-1 text-2xl">{porcentagem(economia3)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-tinta/65">Metas ativas</dt>
                  <dd className="numero mt-1 text-2xl">{metasAtivas.length}</dd>
                </div>
                <div>
                  <dt className="text-sm text-tinta/65">Orçamentos no período</dt>
                  <dd className="numero mt-1 text-2xl">{orcamentosAtivos.length}</dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Fatores da pontuação */}
          <section aria-labelledby="fatores" className="flex flex-col gap-4 border-t border-linha pt-8">
            <h2 id="fatores" className="font-serif text-2xl">
              Como a pontuação é formada
            </h2>
            <p className="max-w-3xl text-sm text-tinta/75">{EXPLICACAO_PONTUACAO}</p>
            <ul className="grid gap-4 md:grid-cols-2">
              {pontuacao.fatores.map((f) => (
                <li key={f.id} className="flex flex-col gap-2 rounded-xl border border-linha p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium">{f.nome}</span>
                    <span className="text-xs text-tinta/60">peso {f.peso}</span>
                  </div>
                  {f.score === null ? (
                    <p className="text-sm text-tinta/60">Sem dados suficientes. Este fator não entra no cálculo.</p>
                  ) : (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-suave" role="progressbar" aria-label={f.nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f.score)}>
                      <div className="h-full rounded-full bg-musgo transition-[width] duration-500" style={{ width: `${f.score}%` }} />
                    </div>
                  )}
                  <p className="text-sm text-tinta/75">{f.detalhe}</p>
                  <p className="text-xs text-tinta/55">{f.explicacao}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* Mês selecionado */}
          <section aria-labelledby="meses" className="flex flex-col gap-5 border-t border-linha pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="meses" className="font-serif text-2xl">
                Receitas e despesas, últimos 6 meses
              </h2>
              <p className="text-sm text-tinta/65">Toque em um mês para ver os detalhes</p>
            </div>
            <BarrasMensais dados={historico} selecionado={chaveMes(mesSelecionado)} onSelecionar={setMesEscolhido} />
            <div className="flex gap-4 text-xs text-tinta/65">
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-musgo" />Receitas</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-alerta" />Despesas</span>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="flex flex-col gap-3 rounded-xl border border-linha p-5">
                <h3 className="font-medium">Comparação: {rotuloSel} com {rotuloMes(anterior)}</h3>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-linha">
                    <Comparacao rotulo="Receitas" atual={totaisSel.receitas} antes={totaisAnt.receitas} formato={reaisOuTraco} />
                    <Comparacao rotulo="Despesas" atual={totaisSel.despesas} antes={totaisAnt.despesas} formato={reaisOuTraco} inverter />
                    <Comparacao rotulo="Saldo do mês" atual={totaisSel.saldo} antes={totaisAnt.saldo} formato={reaisOuTraco} />
                    <Comparacao rotulo="Taxa de economia" atual={totaisSel.taxaEconomia} antes={totaisAnt.taxaEconomia} formato={porcentagem} pontos />
                  </tbody>
                </table>
                {!totaisSel.temMovimento && <p className="text-xs text-tinta/60">Sem lançamentos em {rotuloSel}.</p>}
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-linha p-5">
                <h3 className="font-medium">Gastos por categoria em {rotuloSel}</h3>
                {gastosCat.length === 0 ? (
                  <p className="text-sm text-tinta/65">Nenhuma despesa registrada neste mês.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {gastosCat.map((g) => {
                      const cat = porId.get(g.categoriaId);
                      const Icone = (ICONES[cat?.icone ?? "reticencias"] ?? ICONES.reticencias).Icone;
                      return (
                        <li key={g.categoriaId} className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="flex items-center gap-2">
                              <Icone className="h-4 w-4" style={{ color: cat?.cor ?? "#5C6B73" }} aria-hidden="true" />
                              {cat?.nome ?? "Categoria removida"}
                            </span>
                            <span className="numero">
                              {formatarReais(g.total)} · {Math.round(g.participacao)}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-suave">
                            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${g.participacao}%`, backgroundColor: cat?.cor ?? "#5C6B73" }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Evoluções */}
          <section aria-labelledby="evolucao" className="grid gap-6 border-t border-linha pt-8 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <h2 id="evolucao" className="font-medium">Evolução do saldo acumulado</h2>
              <LinhaMensal pontos={evolucaoSaldo} formato={reaisOuTraco} />
            </div>
            <div className="flex flex-col gap-3">
              <h2 className="font-medium">Evolução mensal da pontuação</h2>
              <LinhaMensal pontos={evolucaoPontuacao} minimo={0} maximo={100} sufixo=" pontos" />
              <p className="text-xs text-tinta/55">
                A pontuação mensal usa equilíbrio e economia de cada mês. Metas e orçamentos entram só na pontuação atual.
              </p>
            </div>
          </section>

          {/* Metas e orçamentos */}
          <section aria-labelledby="metas-orc" className="grid gap-6 border-t border-linha pt-8 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h2 id="metas-orc" className="font-medium">Progresso das metas</h2>
              {metasAtivas.length === 0 ? (
                <p className="text-sm text-tinta/65">Nenhuma meta em acompanhamento.</p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {metasAtivas.map((m) => {
                    const p = m.status === "concluida" ? 100 : percentualMeta(m);
                    return (
                      <li key={m.id} className="flex flex-col gap-1.5">
                        <div className="flex justify-between gap-2 text-sm">
                          <span className="truncate">{m.nome}</span>
                          <span className="numero">{p}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-suave" role="progressbar" aria-label={`Meta ${m.nome}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
                          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${p}%`, backgroundColor: m.cor }} />
                        </div>
                        <span className="text-xs text-tinta/60">{formatarReais(acumulado(m))} de {formatarReais(m.valorAlvo)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="flex flex-col gap-4">
              <h2 className="font-medium">Orçamentos no período atual</h2>
              {orcamentosAtivos.length === 0 ? (
                <p className="text-sm text-tinta/65">Nenhum orçamento ativo no período atual.</p>
              ) : (
                <ul className="flex flex-col gap-5">
                  {orcamentosAtivos.map(({ o, s }) => (
                    <li key={o.id} className="flex flex-col gap-1.5">
                      <div className="flex justify-between gap-2 text-sm">
                        <span className="truncate">{o.nome}</span>
                        <span className="numero">{formatarReais(s.gasto)} de {formatarReais(o.valorMaximo)}</span>
                      </div>
                      <BarraOrcamento percentual={s.percentual} nivel={s.nivel} rotulo={o.nome} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Diagnóstico */}
          <section aria-labelledby="diagnostico" className="flex flex-col gap-4 border-t border-linha pt-8">
            <h2 id="diagnostico" className="font-serif text-2xl">Diagnóstico</h2>
            {diagnosticos.length === 0 ? (
              <p className="text-sm text-tinta/65">Nenhum ponto de atenção nos dados atuais.</p>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {diagnosticos.map((d) => (
                  <li key={d.id} className="flex flex-col gap-2 rounded-xl border border-linha p-5">
                    <span className="text-xs font-medium" style={{ color: COR_GRAVIDADE[d.gravidade] }}>
                      {ROTULO_GRAVIDADE[d.gravidade]}
                    </span>
                    <h3 className="font-medium">{d.titulo}</h3>
                    <p className="text-sm text-tinta/75">{d.explicacao}</p>
                    <p className="text-sm text-tinta/85">
                      <span className="font-medium">Sugestão: </span>
                      {d.sugestao}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recomendações */}
          <section aria-labelledby="recomendacoes" className="flex flex-col gap-4 border-t border-linha pt-8">
            <h2 id="recomendacoes" className="font-serif text-2xl">Recomendações</h2>
            <p className="max-w-3xl text-sm text-tinta/65">
              Sugestões educativas com base nos seus dados. Não prometem resultados financeiros.
            </p>
            <ul className="grid gap-4 md:grid-cols-2">
              {recs.map((r) => (
                <li key={r.id} className="rounded-xl border border-linha p-5">
                  <h3 className="font-medium">{r.titulo}</h3>
                  <p className="mt-1.5 text-sm text-tinta/75">{r.texto}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* Histórico mensal */}
          <section aria-labelledby="historico-mensal" className="flex flex-col gap-4 border-t border-linha pt-8">
            <h2 id="historico-mensal" className="font-serif text-2xl">Histórico mensal</h2>
            <div className="overflow-x-auto rounded-xl border border-linha">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="bg-suave/60 text-left">
                  <tr>
                    <th className="px-4 py-2 font-medium">Mês</th>
                    <th className="px-4 py-2 font-medium">Receitas</th>
                    <th className="px-4 py-2 font-medium">Despesas</th>
                    <th className="px-4 py-2 font-medium">Saldo</th>
                    <th className="px-4 py-2 font-medium">Economia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linha">
                  {[...historico].reverse().map((h) => (
                    <tr key={chaveMes(h.mes)}>
                      <td className="px-4 py-2">{rotuloMes(h.mes)}</td>
                      <td className="numero px-4 py-2">{formatarReais(h.receitas)}</td>
                      <td className="numero px-4 py-2">{formatarReais(h.despesas)}</td>
                      <td className={`numero px-4 py-2 ${h.saldo < 0 ? "text-alerta" : ""}`}>{formatarReais(h.saldo)}</td>
                      <td className="numero px-4 py-2">{porcentagem(h.taxaEconomia)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-tinta/55">Mês sem receita não tem taxa de economia (—). Meses sem movimento aparecem zerados, sem valores inventados.</p>
          </section>
        </>
      )}
    </div>
  );
}

function Comparacao({
  rotulo,
  atual,
  antes,
  formato,
  inverter = false,
  pontos = false,
}: {
  rotulo: string;
  atual: number | null;
  antes: number | null;
  formato: (n: number | null) => string;
  /** Em despesas, subir é ruim; por isso a cor se inverte. */
  inverter?: boolean;
  /** Taxas: a diferença é em pontos percentuais. */
  pontos?: boolean;
}) {
  const diferenca = atual !== null && antes !== null ? atual - antes : null;
  const subiu = diferenca !== null && diferenca > 0.001;
  const caiu = diferenca !== null && diferenca < -0.001;
  const boa = inverter ? caiu : subiu;
  const ruim = inverter ? subiu : caiu;
  const texto =
    diferenca === null
      ? "—"
      : pontos
        ? `${diferenca > 0 ? "+" : ""}${diferenca.toFixed(1).replace(".", ",")} pp`
        : `${diferenca > 0 ? "+" : ""}${formatarReais(diferenca)}`;
  return (
    <tr>
      <td className="py-2 text-tinta/75">{rotulo}</td>
      <td className="numero py-2 text-right">{formato(atual)}</td>
      <td className={`numero py-2 text-right text-xs ${boa ? "text-musgo" : ruim ? "text-alerta" : "text-tinta/60"}`}>{texto}</td>
    </tr>
  );
}
