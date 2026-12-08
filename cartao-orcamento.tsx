"use client";

import { ICONES } from "@/lib/categorias";
import { formatarReais } from "@/lib/formatar";
import { formatarDataCurta } from "@/lib/lancamentos";
import { ROTULO_PERIODO, type Orcamento, type SituacaoAtual } from "@/lib/orcamentos";
import { BarraOrcamento } from "./barra-orcamento";

interface Props {
  orcamento: Orcamento;
  categoriaNome: string;
  categoriaIcone: string;
  categoriaCor: string;
  situacao: SituacaoAtual;
  onEditar: () => void;
  onHistorico: () => void;
  onAlternarPausa: () => void;
  onExcluir: () => void;
}

export function CartaoOrcamento({ orcamento, categoriaNome, categoriaIcone, categoriaCor, situacao, onEditar, onHistorico, onAlternarPausa, onExcluir }: Props) {
  const Icone = (ICONES[categoriaIcone] ?? ICONES.reticencias).Icone;
  const encerrado = situacao.situacao === "encerrado";
  const agendado = situacao.situacao === "agendado";
  const estouro = Math.abs(situacao.disponivel).toFixed(2);

  return (
    <article className={`flex h-full flex-col gap-4 rounded-xl border border-linha p-5 ${orcamento.pausado ? "opacity-70" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${categoriaCor}22`, color: categoriaCor }}>
          <Icone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium">{orcamento.nome}</h2>
          <p className="text-sm text-tinta/65">
            {categoriaNome} · {ROTULO_PERIODO[orcamento.periodo]}
          </p>
        </div>
        {orcamento.pausado && <span className="shrink-0 rounded-full border border-linha px-2.5 py-0.5 text-xs text-tinta/70">Pausado</span>}
        {encerrado && <span className="shrink-0 rounded-full border border-linha px-2.5 py-0.5 text-xs text-tinta/70">Encerrado</span>}
      </div>

      <p className="text-xs text-tinta/60">
        {agendado ? "Começa em " : "Período atual: "}
        {formatarDataCurta(situacao.janela.inicio)} a {formatarDataCurta(situacao.janela.fim)}
      </p>

      {agendado ? (
        <p className="text-sm text-tinta/75">Este orçamento ainda não começou. Limite: {formatarReais(orcamento.valorMaximo)}.</p>
      ) : (
        <>
          <div className="flex items-baseline justify-between">
            <span className="numero text-lg font-medium">{formatarReais(situacao.gasto)}</span>
            <span className="numero text-sm text-tinta/65">de {formatarReais(orcamento.valorMaximo)}</span>
          </div>
          <BarraOrcamento percentual={situacao.percentual} nivel={situacao.nivel} rotulo={orcamento.nome} />
          <p className={`text-sm ${situacao.disponivel < 0 ? "text-alerta" : "text-tinta/75"}`}>
            {situacao.disponivel < 0 ? `Ultrapassado em R$ ${estouro}` : `Disponível: ${formatarReais(situacao.disponivel)}`}
          </p>
        </>
      )}

      <div className="mt-auto flex flex-wrap gap-1 border-t border-linha pt-4 text-sm">
        <button type="button" onClick={onHistorico} className="rounded-lg px-2.5 py-1.5 text-tinta/80 hover:bg-suave">
          Histórico
        </button>
        <button type="button" onClick={onEditar} className="rounded-lg px-2.5 py-1.5 text-tinta/80 hover:bg-suave">
          Editar
        </button>
        {!encerrado && (
          <button type="button" onClick={onAlternarPausa} className="rounded-lg px-2.5 py-1.5 text-musgo hover:bg-suave">
            {orcamento.pausado ? "Reativar" : "Pausar"}
          </button>
        )}
        <button type="button" onClick={onExcluir} className="rounded-lg px-2.5 py-1.5 text-alerta hover:bg-suave">
          Excluir
        </button>
      </div>
    </article>
  );
}
