"use client";

import { useMemo } from "react";
import { aceita, type TipoLancamento } from "@/lib/categorias";
import { usarCategorias } from "@/lib/use-categorias";

interface Props {
  /** Tipo do lançamento: só aparecem categorias que aceitam esse tipo. */
  tipo: TipoLancamento;
  valor: string;
  onChange: (categoriaId: string) => void;
  id?: string;
}

/** Usado pela seção Lançamentos (etapa 4). Sempre reflete as categorias atuais. */
export function SeletorCategoria({ tipo, valor, onChange, id = "categoria" }: Props) {
  const categorias = usarCategorias();
  const opcoes = useMemo(
    () =>
      categorias
        .filter((c) => aceita(c.tipo, tipo))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [categorias, tipo]
  );

  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span>Categoria</span>
      <select
        id={id}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        required
        className="rounded-lg border border-linha bg-papel px-3 py-2 text-tinta outline-none focus:border-musgo"
      >
        <option value="">Escolha uma categoria</option>
        {opcoes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
