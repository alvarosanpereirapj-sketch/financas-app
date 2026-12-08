"use client";

import { useState } from "react";
import {
  destinosPossiveis,
  lancamentosDaCategoria,
  plural,
  type Categoria,
  type Lancamento,
} from "@/lib/categorias";

interface Props {
  categoria: Categoria;
  categorias: Categoria[];
  lancamentos: Lancamento[];
  /** Retorna a mensagem de erro, ou null quando excluiu. */
  onConfirmar: (destinoId?: string) => string | null;
  onCancelar: () => void;
}

export function ConfirmarExclusao({ categoria, categorias, lancamentos, onConfirmar, onCancelar }: Props) {
  const usos = lancamentosDaCategoria(categoria.id, lancamentos).length;
  const destinos = destinosPossiveis(categoria.id, categorias, lancamentos).sort((a, b) =>
    a.nome.localeCompare(b.nome, "pt-BR")
  );
  const padrao = destinos.find((c) => c.id === "outros") ?? destinos[0];

  const [destino, setDestino] = useState(padrao?.id ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const bloqueada = usos > 0 && destinos.length === 0;

  function confirmar() {
    setErro(onConfirmar(usos > 0 ? destino : undefined));
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      {usos === 0 ? (
        <p className="text-tinta/80">
          Excluir <strong className="font-medium text-tinta">{categoria.nome}</strong>? Ela não tem
          lançamentos, então nenhum dado será perdido.
        </p>
      ) : (
        <>
          <p className="text-tinta/80">
            <strong className="font-medium text-tinta">{categoria.nome}</strong> tem{" "}
            {plural(usos, "lançamento", "lançamentos")}. Escolha para onde eles vão. Nenhum lançamento será apagado.
          </p>

          {bloqueada ? (
            <p role="alert" className="text-alerta">
              Não há outra categoria compatível com esses lançamentos. Crie uma antes de excluir esta.
            </p>
          ) : (
            <label className="flex flex-col gap-1.5">
              <span>Mover lançamentos para</span>
              <select
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
                className="rounded-lg border border-linha bg-papel px-3 py-2 text-tinta outline-none focus:border-musgo"
              >
                {destinos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}

      {erro && (
        <p role="alert" className="text-alerta">
          {erro}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-linha px-4 py-2 text-tinta hover:bg-suave"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={confirmar}
          disabled={bloqueada}
          className="rounded-lg bg-alerta px-4 py-2 font-medium text-papel hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Excluir categoria
        </button>
      </div>
    </div>
  );
}
