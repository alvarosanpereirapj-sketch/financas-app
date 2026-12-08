"use client";

import { useState, type FormEvent } from "react";
import { formatarReais } from "@/lib/formatar";
import { formatarDataCurta, hojeIso, interpretarValor } from "@/lib/lancamentos";
import { OBSERVACAO_MAX, type DadosContribuicao, type Meta } from "@/lib/metas";

interface Props {
  meta: Meta;
  /** Retorna a mensagem de erro, ou null quando salvou. */
  onSalvar: (dados: DadosContribuicao, idEdicao?: string) => string | null;
  onExcluir: (idContribuicao: string) => void;
}

const campo = "rounded-lg border border-linha bg-papel px-3 py-2 text-sm text-tinta outline-none focus:border-musgo";

export function ContribuicoesMeta({ meta, onSalvar, onExcluir }: Props) {
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [valorTexto, setValorTexto] = useState("");
  const [data, setData] = useState(hojeIso());
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);

  const historico = [...meta.contribuicoes].sort((a, b) => b.data.localeCompare(a.data));
  const bloqueadaParaNova = meta.status === "pausada" || meta.status === "concluida";

  function comecarEdicao(id: string) {
    const c = meta.contribuicoes.find((x) => x.id === id);
    if (!c) return;
    setEditandoId(id);
    setValorTexto(c.valor.toFixed(2).replace(".", ","));
    setData(c.data);
    setObservacao(c.observacao ?? "");
    setErro(null);
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setValorTexto("");
    setData(hojeIso());
    setObservacao("");
    setErro(null);
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valor = interpretarValor(valorTexto);
    if (valor === null) {
      setErro("Informe um valor maior que zero, por exemplo 150,00.");
      return;
    }
    const resultado = onSalvar({ valor, data, observacao }, editandoId ?? undefined);
    if (resultado) {
      setErro(resultado);
      return;
    }
    cancelarEdicao();
  }

  return (
    <div className="flex flex-col gap-6 text-sm">
      {meta.status === "pausada" && (
        <p className="rounded-lg border border-linha p-3 text-tinta/80">Esta meta está pausada. Reative-a para registrar novas contribuições.</p>
      )}

      {bloqueadaParaNova && !editandoId ? null : (
        <form onSubmit={enviar} className="flex flex-col gap-4 rounded-xl border border-linha p-4">
          <h3 className="font-medium">{editandoId ? "Corrigir contribuição" : "Adicionar valor à meta"}</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span>Valor</span>
              <span className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-tinta/55">R$</span>
                <input className={`${campo} numero w-full pl-10`} value={valorTexto} inputMode="decimal" placeholder="0,00" onChange={(e) => setValorTexto(e.target.value)} required />
              </span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span>Data</span>
              <input type="date" className={campo} value={data} min={meta.dataInicio} onChange={(e) => setData(e.target.value)} required />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span>
              Observação <span className="text-tinta/55">(opcional)</span>
            </span>
            <input className={campo} value={observacao} maxLength={OBSERVACAO_MAX} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: Sobra do salário" />
          </label>
          {erro && (
            <p role="alert" className="text-alerta">
              {erro}
            </p>
          )}
          <div className="flex justify-end gap-2">
            {editandoId && (
              <button type="button" onClick={cancelarEdicao} className="rounded-lg border border-linha px-4 py-2 text-tinta hover:bg-suave">
                Cancelar
              </button>
            )}
            <button type="submit" className="rounded-lg bg-musgo px-4 py-2 font-medium text-papel hover:opacity-90">
              {editandoId ? "Salvar correção" : "Adicionar"}
            </button>
          </div>
        </form>
      )}

      <section aria-labelledby="historico-titulo" className="flex flex-col gap-2">
        <h3 id="historico-titulo" className="font-medium">
          Histórico
        </h3>
        {historico.length === 0 ? (
          <p className="text-tinta/65">Nenhuma contribuição ainda.</p>
        ) : (
          <ul className="divide-y divide-linha border-y border-linha">
            {historico.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="numero font-medium text-musgo">+ {formatarReais(c.valor)}</p>
                  <p className="text-tinta/65">{formatarDataCurta(c.data)}</p>
                  {c.observacao && <p className="text-tinta/75">{c.observacao}</p>}
                </div>
                {confirmandoId === c.id ? (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => { onExcluir(c.id); setConfirmandoId(null); }} className="rounded-lg bg-alerta px-3 py-1.5 text-papel hover:opacity-90">
                      Confirmar exclusão
                    </button>
                    <button type="button" onClick={() => setConfirmandoId(null)} className="rounded-lg px-3 py-1.5 text-tinta hover:bg-suave">
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => comecarEdicao(c.id)} className="rounded-lg px-3 py-1.5 text-musgo hover:bg-suave">
                      Corrigir
                    </button>
                    <button type="button" onClick={() => setConfirmandoId(c.id)} className="rounded-lg px-3 py-1.5 text-alerta hover:bg-suave">
                      Excluir
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
