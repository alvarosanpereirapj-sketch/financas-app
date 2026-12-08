"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { ERRO_ARMAZENAMENTO, ICONES, plural, salvarLancamentos, type Categoria, type Lancamento } from "@/lib/categorias";
import { formatarReais } from "@/lib/formatar";
import {
  FILTROS_INICIAIS,
  criarLancamento,
  filtrarLancamentos,
  filtrarPeriodoInvalido,
  filtrosAtivos,
  formatarDataCurta,
  normalizarLancamento,
  resumoDe,
  validarLancamento,
  type DadosLancamento,
  type FiltroPeriodo,
  type FiltroTipo,
  type Filtros,
} from "@/lib/lancamentos";
import { usarCategorias, usarLancamentos } from "@/lib/use-categorias";
import { Dialogo } from "@/components/categorias/dialogo";
import { FormularioLancamento } from "./formulario-lancamento";

type Edicao = { modo: "novo" } | { modo: "editar"; lancamento: Lancamento } | null;

const TIPOS_FILTRO: { valor: FiltroTipo; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "entrada", rotulo: "Receitas" },
  { valor: "despesa", rotulo: "Despesas" },
];

const PERIODOS: { valor: FiltroPeriodo; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todo o período" },
  { valor: "mes-atual", rotulo: "Este mês" },
  { valor: "mes-anterior", rotulo: "Mês passado" },
  { valor: "personalizado", rotulo: "Escolher datas" },
];

const selecao = "rounded-lg border border-linha bg-papel px-3 py-2 text-sm text-tinta outline-none focus:border-musgo";

export function GerenciadorLancamentos() {
  const categorias = usarCategorias();
  const lancamentos = usarLancamentos();

  const [edicao, setEdicao] = useState<Edicao>(null);
  const [aExcluir, setAExcluir] = useState<Lancamento | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_INICIAIS);

  const porId = useMemo(() => new Map<string, Categoria>(categorias.map((c) => [c.id, c])), [categorias]);
  const filtrados = useMemo(() => filtrarLancamentos(lancamentos, filtros), [lancamentos, filtros]);
  const resumo = useMemo(() => resumoDe(filtrados), [filtrados]);
  const periodoInvalido = filtrarPeriodoInvalido(filtros);
  const categoriasOrdenadas = useMemo(
    () => [...categorias].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [categorias]
  );

  function atualizarFiltro(parcial: Partial<Filtros>) {
    setFiltros((f) => ({ ...f, ...parcial }));
  }

  function salvarFormulario(dados: DadosLancamento): string | null {
    const erro = validarLancamento(dados, categorias);
    if (erro) return erro;

    if (edicao?.modo === "editar") {
      const id = edicao.lancamento.id;
      const lista = lancamentos.map((l) => (l.id === id ? { id, ...normalizarLancamento(dados) } : l));
      if (!salvarLancamentos(lista)) return ERRO_ARMAZENAMENTO;
      setAviso("Lançamento atualizado.");
    } else {
      if (!salvarLancamentos([...lancamentos, criarLancamento(dados)])) return ERRO_ARMAZENAMENTO;
      setAviso("Lançamento salvo.");
    }

    setEdicao(null);
    return null;
  }

  function confirmarExclusao() {
    if (!aExcluir) return;
    const id = aExcluir.id;
    if (!salvarLancamentos(lancamentos.filter((l) => l.id !== id))) {
      setAviso(ERRO_ARMAZENAMENTO);
      return;
    }
    setAviso("Lançamento excluído.");
    setAExcluir(null);
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight">Lançamentos</h1>
          <p className="mt-2 max-w-md text-tinta/70">Registre receitas e despesas e acompanhe seu saldo.</p>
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
          Novo lançamento
        </button>
      </header>

      <p role="status" className="min-h-5 text-sm text-musgo">
        {aviso}
      </p>

      {/* Resumo do conjunto filtrado */}
      <section aria-labelledby="titulo-resumo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="titulo-resumo" className="font-serif text-2xl">
            Resumo
          </h2>
          <p className="text-sm text-tinta/60">
            {plural(filtrados.length, "lançamento", "lançamentos")}
            {filtrosAtivos(filtros) ? " com os filtros atuais" : ""}
          </p>
        </div>
        <dl className="grid grid-cols-1 gap-6 border-t border-linha pt-5 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-tinta/65">Receitas</dt>
            <dd className="numero mt-1 text-2xl text-musgo">{formatarReais(resumo.receitas)}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Despesas</dt>
            <dd className="numero mt-1 text-2xl text-alerta">{formatarReais(resumo.despesas)}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Saldo</dt>
            <dd className={`numero mt-1 text-2xl ${resumo.saldo < 0 ? "text-alerta" : "text-tinta"}`}>
              {formatarReais(resumo.saldo)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Filtros */}
      <section aria-label="Filtros" className="flex flex-col gap-4 rounded-xl border border-linha p-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Tipo">
          {TIPOS_FILTRO.map((t) => {
            const ativo = filtros.tipo === t.valor;
            return (
              <button
                key={t.valor}
                type="button"
                aria-pressed={ativo}
                onClick={() => atualizarFiltro({ tipo: t.valor })}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                  ativo ? "border-musgo bg-suave font-medium text-musgo" : "border-linha text-tinta/75 hover:text-tinta"
                }`}
              >
                {t.rotulo}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-tinta/70">Categoria</span>
            <select className={selecao} value={filtros.categoriaId} onChange={(e) => atualizarFiltro({ categoriaId: e.target.value })}>
              <option value="">Todas as categorias</option>
              {categoriasOrdenadas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-tinta/70">Período</span>
            <select
              className={selecao}
              value={filtros.periodo}
              onChange={(e) => atualizarFiltro({ periodo: e.target.value as FiltroPeriodo })}
            >
              {PERIODOS.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.rotulo}
                </option>
              ))}
            </select>
          </label>

          {filtros.periodo === "personalizado" && (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="text-tinta/70">De</span>
                <input type="date" className={selecao} value={filtros.de} onChange={(e) => atualizarFiltro({ de: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="text-tinta/70">Até</span>
                <input type="date" className={selecao} value={filtros.ate} onChange={(e) => atualizarFiltro({ ate: e.target.value })} />
              </label>
            </>
          )}
        </div>

        {periodoInvalido && (
          <p role="alert" className="text-sm text-alerta">
            A data inicial é depois da final. Ajuste o período.
          </p>
        )}

        {filtrosAtivos(filtros) && (
          <div>
            <button
              type="button"
              onClick={() => setFiltros(FILTROS_INICIAIS)}
              className="rounded-lg px-3 py-1.5 text-sm text-musgo hover:bg-suave"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>

      {/* Lista */}
      {lancamentos.length === 0 ? (
        <section className="max-w-xl border-l-2 border-musgo pl-6">
          <h2 className="font-serif text-2xl">Nenhum lançamento ainda</h2>
          <p className="mt-2 text-tinta/75">Registre sua primeira receita ou despesa. O saldo se atualiza sozinho.</p>
        </section>
      ) : filtrados.length === 0 ? (
        <p className="text-tinta/70">Nenhum lançamento com esses filtros.</p>
      ) : (
        <ul className="divide-y divide-linha border-y border-linha">
          {filtrados.map((l) => {
            const categoria = porId.get(l.categoriaId);
            const Icone = (ICONES[categoria?.icone ?? "reticencias"] ?? ICONES.reticencias).Icone;
            const cor = categoria?.cor ?? "#5C6B73";
            const receita = l.tipo === "entrada";

            return (
              <li key={l.id} className="flex items-start gap-4 py-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${cor}22`, color: cor }}
                >
                  <Icone className="h-4 w-4" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{l.descricao}</p>
                  <p className="text-sm text-tinta/65">
                    {categoria ? categoria.nome : "Categoria removida"}
                  </p>
                  <p className="text-sm text-tinta/55">{formatarDataCurta(l.data)}</p>
                  {l.observacoes && <p className="mt-1.5 text-sm text-tinta/70">{l.observacoes}</p>}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <p className={`numero font-medium ${receita ? "text-musgo" : "text-alerta"}`}>
                    {receita ? "+" : "−"} {formatarReais(l.valor)}
                  </p>
                  <p className={`text-xs ${receita ? "text-musgo" : "text-alerta"}`}>{receita ? "Receita" : "Despesa"}</p>
                  <div className="mt-1 flex gap-1 text-sm">
                    <button
                      type="button"
                      aria-label={`Editar ${l.descricao}`}
                      onClick={() => {
                        setAviso(null);
                        setEdicao({ modo: "editar", lancamento: l });
                      }}
                      className="rounded-lg px-2.5 py-1 text-musgo hover:bg-suave"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      aria-label={`Excluir ${l.descricao}`}
                      onClick={() => {
                        setAviso(null);
                        setAExcluir(l);
                      }}
                      className="rounded-lg px-2.5 py-1 text-alerta hover:bg-suave"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialogo
        aberto={edicao !== null}
        titulo={edicao?.modo === "editar" ? "Editar lançamento" : "Novo lançamento"}
        onFechar={() => setEdicao(null)}
      >
        {edicao && (
          <FormularioLancamento
            inicial={edicao.modo === "editar" ? edicao.lancamento : undefined}
            categorias={categorias}
            onSalvar={salvarFormulario}
            onCancelar={() => setEdicao(null)}
          />
        )}
      </Dialogo>

      <Dialogo aberto={aExcluir !== null} titulo="Excluir lançamento" onFechar={() => setAExcluir(null)}>
        {aExcluir && (
          <div className="flex flex-col gap-5 text-sm">
            <p className="text-tinta/80">
              Excluir <strong className="font-medium text-tinta">{aExcluir.descricao}</strong> de{" "}
              {formatarReais(aExcluir.valor)}? Essa ação não pode ser desfeita.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAExcluir(null)}
                className="rounded-lg border border-linha px-4 py-2 text-tinta hover:bg-suave"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusao}
                className="rounded-lg bg-alerta px-4 py-2 font-medium text-papel hover:opacity-90"
              >
                Excluir lançamento
              </button>
            </div>
          </div>
        )}
      </Dialogo>
    </div>
  );
}
