"use client";

import { ICONES, plural } from "@/lib/categorias";
import { formatarReais } from "@/lib/formatar";
import { acumulado, diasRestantes, falta, percentual, type Meta } from "@/lib/metas";
import { formatarDataCurta } from "@/lib/lancamentos";

const ROTULO_STATUS: Record<Meta["status"], string> = {
  andamento: "Em andamento",
  pausada: "Pausada",
  concluida: "Concluída",
};

function textoPrazo(m: Meta): string {
  if (m.status === "concluida") return `Prazo: ${formatarDataCurta(m.prazo)}`;
  const dias = diasRestantes(m);
  if (dias > 0) return `Faltam ${plural(dias, "dia", "dias")}`;
  if (dias === 0) return "O prazo é hoje";
  return `Prazo vencido há ${plural(-dias, "dia", "dias")}`;
}

interface Props {
  meta: Meta;
  onEditar: () => void;
  onHistorico: () => void;
  onAcao: (acao: "pausar" | "reativar" | "concluir" | "reabrir") => void;
  onExcluir: () => void;
}

export function CartaoMeta({ meta, onEditar, onHistorico, onAcao, onExcluir }: Props) {
  const Icone = (ICONES[meta.icone] ?? ICONES.reticencias).Icone;
  const pct = percentual(meta);
  const vencida = meta.status !== "concluida" && diasRestantes(meta) < 0;

  return (
    <article className="flex h-full flex-col gap-4 rounded-xl border border-linha p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${meta.cor}22`, color: meta.cor }}>
          <Icone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium">{meta.nome}</h2>
          <p className="text-sm text-tinta/65">{meta.finalidade}</p>
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs ${meta.status === "concluida" ? "border-musgo text-musgo" : "border-linha text-tinta/70"}`}>
          {ROTULO_STATUS[meta.status]}
        </span>
      </div>

      {meta.descricao && <p className="text-sm text-tinta/75">{meta.descricao}</p>}

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="numero text-lg font-medium">{formatarReais(acumulado(meta))}</span>
          <span className="numero text-sm text-tinta/65">de {formatarReais(meta.valorAlvo)}</span>
        </div>
        <div
          role="progressbar"
          aria-label={`Progresso de ${meta.nome}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-2.5 w-full overflow-hidden rounded-full bg-suave"
        >
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, backgroundColor: meta.cor }} />
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-sm text-tinta/70">
          <span>{pct}% concluído</span>
          <span>{meta.status === "concluida" ? "Meta atingida" : `Faltam ${formatarReais(falta(meta))}`}</span>
        </div>
        <p className={`text-sm ${vencida ? "text-alerta" : "text-tinta/60"}`}>{textoPrazo(meta)}</p>
      </div>

      <div className="mt-auto flex flex-wrap gap-1 border-t border-linha pt-4 text-sm">
        {meta.status === "andamento" && (
          <button type="button" onClick={() => onAcao("pausar")} className="rounded-lg px-2.5 py-1.5 text-tinta/80 hover:bg-suave">
            Pausar
          </button>
        )}
        {meta.status === "pausada" && (
          <button type="button" onClick={() => onAcao("reativar")} className="rounded-lg px-2.5 py-1.5 text-musgo hover:bg-suave">
            Reativar
          </button>
        )}
        {meta.status !== "concluida" && (
          <button type="button" onClick={() => onAcao("concluir")} className="rounded-lg px-2.5 py-1.5 text-musgo hover:bg-suave">
            Marcar como concluída
          </button>
        )}
        {meta.status === "concluida" && pct < 100 && (
          <button type="button" onClick={() => onAcao("reabrir")} className="rounded-lg px-2.5 py-1.5 text-musgo hover:bg-suave">
            Reabrir
          </button>
        )}
        <button type="button" onClick={onHistorico} className="rounded-lg px-2.5 py-1.5 text-tinta/80 hover:bg-suave">
          Contribuições ({meta.contribuicoes.length})
        </button>
        <button type="button" onClick={onEditar} className="rounded-lg px-2.5 py-1.5 text-tinta/80 hover:bg-suave">
          Editar
        </button>
        <button type="button" onClick={onExcluir} className="rounded-lg px-2.5 py-1.5 text-alerta hover:bg-suave">
          Excluir
        </button>
      </div>
    </article>
  );
}
