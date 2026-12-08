"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { ERRO_ARMAZENAMENTO, plural } from "@/lib/categorias";
import { formatarReais } from "@/lib/formatar";
import {
  adicionarContribuicao,
  atualizarMeta,
  criarMeta,
  editarContribuicao,
  excluirContribuicao,
  mudarStatus,
  resumoMetas,
  salvarMetas,
  validarContribuicao,
  validarDadosMeta,
  type AcaoStatus,
  type DadosContribuicao,
  type DadosMeta,
  type Meta,
} from "@/lib/metas";
import { usarMetas } from "@/lib/use-metas";
import { Dialogo } from "@/components/categorias/dialogo";
import { CartaoMeta } from "./cartao-meta";
import { ContribuicoesMeta } from "./contribuicoes-meta";
import { FormularioMeta } from "./formulario-meta";

type Filtro = "andamento" | "pausadas" | "concluidas" | "todas";

const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: "andamento", rotulo: "Em andamento" },
  { id: "pausadas", rotulo: "Pausadas" },
  { id: "concluidas", rotulo: "Concluídas" },
  { id: "todas", rotulo: "Todas" },
];

const STATUS_DO_FILTRO: Record<Exclude<Filtro, "todas">, Meta["status"]> = {
  andamento: "andamento",
  pausadas: "pausada",
  concluidas: "concluida",
};

type Edicao = { modo: "nova" } | { modo: "editar"; meta: Meta } | null;

export function GerenciadorMetas() {
  const metas = usarMetas();
  const [filtro, setFiltro] = useState<Filtro>("andamento");
  const [edicao, setEdicao] = useState<Edicao>(null);
  const [contribuicoesDe, setContribuicoesDe] = useState<string | null>(null);
  const [aExcluir, setAExcluir] = useState<Meta | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const resumo = useMemo(() => resumoMetas(metas), [metas]);
  const visiveis = useMemo(() => {
    const lista = filtro === "todas" ? metas : metas.filter((m) => m.status === STATUS_DO_FILTRO[filtro]);
    return [...lista].sort((a, b) => a.prazo.localeCompare(b.prazo) || a.nome.localeCompare(b.nome, "pt-BR"));
  }, [metas, filtro]);

  const metaDasContribuicoes = contribuicoesDe ? metas.find((m) => m.id === contribuicoesDe) ?? null : null;

  function gravar(lista: Meta[]): boolean {
    return salvarMetas(lista);
  }

  function salvarFormulario(dados: DadosMeta): string | null {
    if (edicao?.modo === "editar") {
      const alvo = edicao.meta;
      const erro = validarDadosMeta(dados, alvo.contribuicoes);
      if (erro) return erro;
      if (!gravar(metas.map((m) => (m.id === alvo.id ? atualizarMeta(m, dados) : m)))) return ERRO_ARMAZENAMENTO;
      setAviso(`Meta "${dados.nome.trim()}" atualizada.`);
    } else {
      const erro = validarDadosMeta(dados);
      if (erro) return erro;
      const nova = criarMeta(dados);
      if (!gravar([...metas, nova])) return ERRO_ARMAZENAMENTO;
      setAviso(nova.status === "concluida" ? `Meta "${nova.nome}" criada e já atingida.` : `Meta "${nova.nome}" criada.`);
    }
    setEdicao(null);
    return null;
  }

  function salvarContribuicao(dados: DadosContribuicao, idEdicao?: string): string | null {
    if (!metaDasContribuicoes) return null;
    const erro = validarContribuicao(dados, metaDasContribuicoes, idEdicao);
    if (erro) return erro;
    const atualizada = idEdicao
      ? editarContribuicao(metaDasContribuicoes, idEdicao, dados)
      : adicionarContribuicao(metaDasContribuicoes, dados);
    if (!gravar(metas.map((m) => (m.id === atualizada.id ? atualizada : m)))) return ERRO_ARMAZENAMENTO;
    setAviso(
      atualizada.status === "concluida" && metaDasContribuicoes.status !== "concluida"
        ? `Parabéns! "${atualizada.nome}" foi concluída.`
        : idEdicao
          ? "Contribuição corrigida."
          : "Contribuição registrada."
    );
    return null;
  }

  function removerContribuicao(id: string) {
    if (!metaDasContribuicoes) return;
    const atualizada = excluirContribuicao(metaDasContribuicoes, id);
    if (gravar(metas.map((m) => (m.id === atualizada.id ? atualizada : m)))) setAviso("Contribuição excluída.");
    else setAviso(ERRO_ARMAZENAMENTO);
  }

  function aplicarAcao(meta: Meta, acao: AcaoStatus) {
    const r = mudarStatus(meta, acao);
    if ("erro" in r) {
      setAviso(r.erro);
      return;
    }
    if (!gravar(metas.map((m) => (m.id === meta.id ? r.meta : m)))) {
      setAviso(ERRO_ARMAZENAMENTO);
      return;
    }
    const mensagens: Record<AcaoStatus, string> = {
      pausar: `"${meta.nome}" pausada.`,
      reativar: `"${meta.nome}" reativada.`,
      concluir: `"${meta.nome}" marcada como concluída.`,
      reabrir: `"${meta.nome}" reaberta.`,
    };
    setAviso(mensagens[acao]);
  }

  function confirmarExclusao() {
    if (!aExcluir) return;
    const id = aExcluir.id;
    if (!gravar(metas.filter((m) => m.id !== id))) {
      setAviso(ERRO_ARMAZENAMENTO);
      return;
    }
    setAviso(`Meta "${aExcluir.nome}" excluída.`);
    setAExcluir(null);
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight">Metas</h1>
          <p className="mt-2 max-w-md text-tinta/70">Defina o que quer alcançar e acompanhe cada passo até lá.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAviso(null);
            setEdicao({ modo: "nova" });
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova meta
        </button>
      </header>

      <p role="status" className="min-h-5 text-sm text-musgo">
        {aviso}
      </p>

      {/* Painel */}
      <section aria-labelledby="painel-titulo" className="flex flex-col gap-4">
        <h2 id="painel-titulo" className="font-serif text-2xl">
          Painel
        </h2>
        <dl className="grid grid-cols-2 gap-6 border-t border-linha pt-5 md:grid-cols-4">
          <div>
            <dt className="text-sm text-tinta/65">Total de metas</dt>
            <dd className="numero mt-1 text-2xl">{resumo.total}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Em andamento</dt>
            <dd className="numero mt-1 text-2xl">{resumo.emAndamento}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Concluídas</dt>
            <dd className="numero mt-1 text-2xl text-musgo">{resumo.concluidas}</dd>
          </div>
          <div>
            <dt className="text-sm text-tinta/65">Valor acumulado</dt>
            <dd className="numero mt-1 text-2xl">{formatarReais(resumo.acumuladoTotal)}</dd>
          </div>
        </dl>
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-tinta/70">Progresso geral</span>
            <span className="numero">
              {resumo.progressoGeral}% de {formatarReais(resumo.alvoTotal)}
            </span>
          </div>
          <div role="progressbar" aria-label="Progresso geral das metas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={resumo.progressoGeral} className="h-3 w-full overflow-hidden rounded-full bg-suave">
            <div className="h-full rounded-full bg-musgo transition-[width] duration-500" style={{ width: `${resumo.progressoGeral}%` }} />
          </div>
        </div>
      </section>

      {/* Filtros */}
      <div role="group" aria-label="Filtrar metas" className="flex flex-wrap gap-2">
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
      {metas.length === 0 ? (
        <section className="max-w-xl border-l-2 border-musgo pl-6">
          <h2 className="font-serif text-2xl">Nenhuma meta ainda</h2>
          <p className="mt-2 text-tinta/75">Crie a primeira meta, como uma reserva ou uma viagem, e acompanhe o progresso aqui.</p>
        </section>
      ) : visiveis.length === 0 ? (
        <p className="text-tinta/70">Nenhuma meta nesta lista. {plural(metas.length, "meta", "metas")} no total.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visiveis.map((m) => (
            <li key={m.id}>
              <CartaoMeta
                meta={m}
                onEditar={() => {
                  setAviso(null);
                  setEdicao({ modo: "editar", meta: m });
                }}
                onHistorico={() => setContribuicoesDe(m.id)}
                onAcao={(acao) => aplicarAcao(m, acao)}
                onExcluir={() => setAExcluir(m)}
              />
            </li>
          ))}
        </ul>
      )}

      <Dialogo aberto={edicao !== null} titulo={edicao?.modo === "editar" ? "Editar meta" : "Nova meta"} onFechar={() => setEdicao(null)}>
        {edicao && (
          <FormularioMeta
            inicial={edicao.modo === "editar" ? edicao.meta : undefined}
            onSalvar={salvarFormulario}
            onCancelar={() => setEdicao(null)}
          />
        )}
      </Dialogo>

      <Dialogo aberto={metaDasContribuicoes !== null} titulo="Contribuições" onFechar={() => setContribuicoesDe(null)}>
        {metaDasContribuicoes && (
          <ContribuicoesMeta meta={metaDasContribuicoes} onSalvar={salvarContribuicao} onExcluir={removerContribuicao} />
        )}
      </Dialogo>

      <Dialogo aberto={aExcluir !== null} titulo="Excluir meta" onFechar={() => setAExcluir(null)}>
        {aExcluir && (
          <div className="flex flex-col gap-5 text-sm">
            <p className="text-tinta/80">
              Excluir <strong className="font-medium text-tinta">{aExcluir.nome}</strong> e as {plural(aExcluir.contribuicoes.length, "contribuição", "contribuições")} dela? Essa ação não pode ser desfeita.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAExcluir(null)} className="rounded-lg border border-linha px-4 py-2 text-tinta hover:bg-suave">
                Cancelar
              </button>
              <button type="button" onClick={confirmarExclusao} className="rounded-lg bg-alerta px-4 py-2 font-medium text-papel hover:opacity-90">
                Excluir meta
              </button>
            </div>
          </div>
        )}
      </Dialogo>
    </div>
  );
}
