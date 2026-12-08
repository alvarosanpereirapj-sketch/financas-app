"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { ERRO_ARMAZENAMENTO, plural, type Categoria, type Lancamento } from "@/lib/categorias";
import { formatarReais } from "@/lib/formatar";
import { formatarDataCurta, hojeIso } from "@/lib/lancamentos";
import {
  ROTULO_NIVEL,
  atualizarOrcamento,
  nivelDe,
  criarOrcamento,
  historico,
  resumoOrcamentos,
  salvarOrcamentos,
  situacaoAtual,
  validarOrcamento,
  type DadosOrcamento,
  type Orcamento,
} from "@/lib/orcamentos";
import { usarCategorias, usarLancamentos } from "@/lib/use-categorias";
import { usarOrcamentos } from "@/lib/use-orcamentos";
import { Dialogo } from "@/components/categorias/dialogo";
import { BarraOrcamento } from "./barra-orcamento";
import { CartaoOrcamento } from "./cartao-orcamento";
import { FormularioOrcamento } from "./formulario-orcamento";

type Filtro = "ativos" | "pausados" | "encerrados" | "todos";
type Edicao = { modo: "novo" } | { modo: "editar"; orcamento: Orcamento } | null;

const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: "ativos", rotulo: "Ativos" },
  { id: "pausados", rotulo: "Pausados" },
  { id: "encerrados", rotulo: "Encerrados" },
  { id: "todos", rotulo: "Todos" },
];

export function GerenciadorOrcamentos() {
  const orcamentos = usarOrcamentos();
  const lancamentos = usarLancamentos();
  const categorias = usarCategorias();
  const [filtro, setFiltro] = useState<Filtro>("ativos");
  const [edicao, setEdicao] = useState<Edicao>(null);
  const [historicoDe, setHistoricoDe] = useState<string | null>(null);
  const [aExcluir, setAExcluir] = useState<Orcamento | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const hoje = hojeIso();
  const porCategoria = useMemo(() => new Map<string, Categoria>(categorias.map((c) => [c.id, c])), [categorias]);
  const resumo = useMemo(() => resumoOrcamentos(orcamentos, lancamentos, hoje), [orcamentos, lancamentos, hoje]);

  const situacoes = useMemo(
    () => new Map(orcamentos.map((o) => [o.id, situacaoAtual(o, lancamentos, hoje)])),
    [orcamentos, lancamentos, hoje]
  );

  const visiveis = useMemo(() => {
    const lista = orcamentos.filter((o) => {
      const s = situacoes.get(o.id)!;
      if (filtro === "ativos") return !o.pausado && s.situacao !== "encerrado";
      if (filtro === "pausados") return o.pausado;
      if (filtro === "encerrados") return s.situacao === "encerrado";
      return true;
    });
    return lista.sort((a, b) => (situacoes.get(b.id)!.percentual - situacoes.get(a.id)!.percentual) || a.nome.localeCompare(b.nome, "pt-BR"));
  }, [orcamentos, situacoes, filtro]);

  const usoGeral = resumo.planejado > 0 ? (resumo.gasto / resumo.planejado) * 100 : 0;
  const orcamentoDoHistorico = historicoDe ? orcamentos.find((o) => o.id === historicoDe) ?? null : null;

  function gravar(lista: Orcamento[]): boolean {
    return salvarOrcamentos(lista);
  }

  function salvarFormulario(dados: DadosOrcamento): string | null {
    if (edicao?.modo === "editar") {
      const erro = validarOrcamento(dados, categorias);
      if (erro) return erro;
      const alvo = edicao.orcamento;
      if (!gravar(orcamentos.map((o) => (o.id === alvo.id ? atualizarOrcamento(o, dados) : o)))) return ERRO_ARMAZENAMENTO;
      setAviso(`Orçamento "${dados.nome.trim()}" atualizado.`);
    } else {
      const erro = validarOrcamento(dados, categorias);
      if (erro) return erro;
      const novo = criarOrcamento(dados);
      if (!gravar([...orcamentos, novo])) return ERRO_ARMAZENAMENTO;
      setAviso(`Orçamento "${novo.nome}" criado.`);
    }
    setEdicao(null);
    return null;
  }

  function alternarPausa(o: Orcamento) {
    if (!gravar(orcamentos.map((x) => (x.id === o.id ? { ...x, pausado: !x.pausado } : x)))) {
      setAviso(ERRO_ARMAZENAMENTO);
      return;
    }
    setAviso(o.pausado ? `"${o.nome}" reativado.` : `"${o.nome}" pausado. Ele sai dos totais até ser reativado.`);
  }

  function confirmarExclusao() {
    if (!aExcluir) return;
    if (!gravar(orcamentos.filter((o) => o.id !== aExcluir.id))) {
      setAviso(ERRO_ARMAZENAMENTO);
      return;
    }
    setAviso(`Orçamento "${aExcluir.nome}" excluído. Os lançamentos não foram alterados.`);
    setAExcluir(null);
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight">Orçamentos</h1>
          <p className="mt-2 max-w-md text-tinta/70">Defina quanto pode gastar em cada categoria e acompanhe o uso no período.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAviso(null);
            setEdicao({ modo: "novo" });
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo orçamento
        </button>
      </header>

      <p role="status" className="min-h-5 text-sm text-musgo">
        {aviso}
      </p>

      {/* Painel */}
      <section aria-labelledby="painel-orc" className="flex flex-col gap-4">
        <h2 id="painel-orc" className="font-serif text-2xl">
          Painel do período
        </h2>
        <dl className="grid grid-cols-2 gap-6 border-t border-linha pt-5 md:grid-cols-4">
          <div>
            <dt className="text-sm text-tinta/65">Ativos</dt>
            <dd className="numero mt-1 text-2xl">{resumo.ativos}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Planejado</dt>
            <dd className="numero mt-1 text-2xl">{formatarReais(resumo.planejado)}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Já gasto</dt>
            <dd className="numero mt-1 text-2xl">{formatarReais(resumo.gasto)}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Restante</dt>
            <dd className={`numero mt-1 text-2xl ${resumo.restante < 0 ? "text-alerta" : ""}`}>{formatarReais(resumo.restante)}</dd>
          </div>
        </dl>
        {resumo.ultrapassados > 0 && (
          <p className="text-sm text-alerta">
            {plural(resumo.ultrapassados, "orçamento ultrapassado", "orçamentos ultrapassados")} neste período.
          </p>
        )}
        {resumo.ativos > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-sm text-tinta/70">Uso geral do planejado</span>
            <BarraOrcamento percentual={usoGeral} nivel={nivelDe(usoGeral)} rotulo="Uso geral" />
          </div>
        )}
      </section>

      {/* Legenda dos alertas */}
      <p className="text-xs text-tinta/60">
        Alertas: até 50% dentro do planejado · a partir de 75% atenção · a partir de 90% próximo do limite · 100% ou mais ultrapassado.
      </p>

      {/* Filtros */}
      <div role="group" aria-label="Filtrar orçamentos" className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filtro === f.id}
            onClick={() => setFiltro(f.id)}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${filtro === f.id ? "border-musgo bg-suave font-medium text-musgo" : "border-linha text-tinta/75 hover:text-tinta"}`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      {/* Lista */}
      {orcamentos.length === 0 ? (
        <section className="max-w-xl border-l-2 border-musgo pl-6">
          <h2 className="font-serif text-2xl">Nenhum orçamento ainda</h2>
          <p className="mt-2 text-tinta/75">Crie um orçamento para uma categoria de despesa, como Mercado ou Lazer, e acompanhe os gastos automaticamente.</p>
        </section>
      ) : visiveis.length === 0 ? (
        <p className="text-tinta/70">Nenhum orçamento nesta lista.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visiveis.map((o) => {
            const cat = porCategoria.get(o.categoriaId);
            return (
              <li key={o.id}>
                <CartaoOrcamento
                  orcamento={o}
                  categoriaNome={cat?.nome ?? "Categoria removida"}
                  categoriaIcone={cat?.icone ?? "reticencias"}
                  categoriaCor={cat?.cor ?? "#5C6B73"}
                  situacao={situacoes.get(o.id)!}
                  onEditar={() => {
                    setAviso(null);
                    setEdicao({ modo: "editar", orcamento: o });
                  }}
                  onHistorico={() => setHistoricoDe(o.id)}
                  onAlternarPausa={() => alternarPausa(o)}
                  onExcluir={() => setAExcluir(o)}
                />
              </li>
            );
          })}
        </ul>
      )}

      <Dialogo aberto={edicao !== null} titulo={edicao?.modo === "editar" ? "Editar orçamento" : "Novo orçamento"} onFechar={() => setEdicao(null)}>
        {edicao && (
          <FormularioOrcamento
            inicial={edicao.modo === "editar" ? edicao.orcamento : undefined}
            categorias={categorias}
            onSalvar={salvarFormulario}
            onCancelar={() => setEdicao(null)}
          />
        )}
      </Dialogo>

      <Dialogo aberto={orcamentoDoHistorico !== null} titulo="Histórico de períodos" onFechar={() => setHistoricoDe(null)}>
        {orcamentoDoHistorico && (
          <HistoricoOrcamento orcamento={orcamentoDoHistorico} lancamentos={lancamentos} hoje={hoje} />
        )}
      </Dialogo>

      <Dialogo aberto={aExcluir !== null} titulo="Excluir orçamento" onFechar={() => setAExcluir(null)}>
        {aExcluir && (
          <div className="flex flex-col gap-5 text-sm">
            <p className="text-tinta/80">
              Excluir o orçamento <strong className="font-medium text-tinta">{aExcluir.nome}</strong>? Os lançamentos da categoria continuam salvos.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAExcluir(null)} className="rounded-lg border border-linha px-4 py-2 text-tinta hover:bg-suave">
                Cancelar
              </button>
              <button type="button" onClick={confirmarExclusao} className="rounded-lg bg-alerta px-4 py-2 font-medium text-papel hover:opacity-90">
                Excluir orçamento
              </button>
            </div>
          </div>
        )}
      </Dialogo>
    </div>
  );
}

function HistoricoOrcamento({ orcamento, lancamentos, hoje }: { orcamento: Orcamento; lancamentos: Lancamento[]; hoje: string }) {
  const linhas = useMemo(() => historico(orcamento, lancamentos, hoje), [orcamento, lancamentos, hoje]);
  const concluidos = linhas.filter((l) => !l.atual);
  const media = concluidos.length > 0 ? concluidos.reduce((s, l) => s + l.percentual, 0) / concluidos.length : null;
  const estouros = concluidos.filter((l) => l.percentual >= 100).length;

  return (
    <div className="flex flex-col gap-5 text-sm">
      <p className="text-tinta/70">
        Limite de {formatarReais(orcamento.valorMaximo)} por período. Cada linha compara o gasto real com o limite.
      </p>

      {linhas.length === 0 ? (
        <p className="text-tinta/65">Este orçamento ainda não começou. O histórico aparece quando o primeiro período iniciar.</p>
      ) : (
        <>
          {concluidos.length > 0 && (
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-linha p-4">
              <div>
                <p className="text-tinta/65">Média de uso (períodos anteriores)</p>
                <p className="numero text-lg">{media !== null ? `${Math.floor(media)}%` : "—"}</p>
              </div>
              <div>
                <p className="text-tinta/65">Períodos ultrapassados</p>
                <p className="numero text-lg">{estouros} de {concluidos.length}</p>
              </div>
            </div>
          )}

          <ul className="flex flex-col divide-y divide-linha border-y border-linha">
            {linhas.map((l) => (
              <li key={l.janela.inicio} className="flex flex-col gap-2 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium">
                    {formatarDataCurta(l.janela.inicio)} a {formatarDataCurta(l.janela.fim)}
                    {l.atual && <span className="ml-2 rounded-full border border-musgo px-2 py-0.5 text-xs text-musgo">Atual</span>}
                  </span>
                  <span className="numero">
                    {formatarReais(l.gasto)} de {formatarReais(l.limite)}
                  </span>
                </div>
                <BarraOrcamento percentual={l.percentual} nivel={l.nivel} rotulo={`Período de ${formatarDataCurta(l.janela.inicio)}`} />
                <span className="sr-only">{ROTULO_NIVEL[l.nivel]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
