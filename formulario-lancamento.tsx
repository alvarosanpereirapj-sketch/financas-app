"use client";

import { useState, type FormEvent } from "react";
import { aceita, type Categoria, type Lancamento, type TipoLancamento } from "@/lib/categorias";
import {
  DESCRICAO_LANCAMENTO_MAX,
  OBSERVACOES_LANCAMENTO_MAX,
  hojeIso,
  interpretarValor,
  type DadosLancamento,
} from "@/lib/lancamentos";
import { SeletorCategoria } from "@/components/categorias/seletor-categoria";

interface Props {
  inicial?: Lancamento;
  categorias: Categoria[];
  /** Retorna a mensagem de erro, ou null quando salvou. */
  onSalvar: (dados: DadosLancamento) => string | null;
  onCancelar: () => void;
}

const TIPOS: { valor: TipoLancamento; rotulo: string }[] = [
  { valor: "entrada", rotulo: "Receita" },
  { valor: "despesa", rotulo: "Despesa" },
];

const campo = "rounded-lg border border-linha bg-papel px-3 py-2 text-tinta outline-none focus:border-musgo";

export function FormularioLancamento({ inicial, categorias, onSalvar, onCancelar }: Props) {
  const [tipo, setTipo] = useState<TipoLancamento>(inicial?.tipo ?? "despesa");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [valorTexto, setValorTexto] = useState(inicial ? inicial.valor.toFixed(2).replace(".", ",") : "");
  const [data, setData] = useState(inicial?.data ?? hojeIso());
  const [categoriaId, setCategoriaId] = useState(inicial?.categoriaId ?? "");
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? "");
  const [erro, setErro] = useState<string | null>(null);

  function trocarTipo(novo: TipoLancamento) {
    setTipo(novo);
    // Se a categoria escolhida não aceita o novo tipo, limpa a escolha
    const atual = categorias.find((c) => c.id === categoriaId);
    if (atual && !aceita(atual.tipo, novo)) setCategoriaId("");
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valor = interpretarValor(valorTexto);
    setErro(
      onSalvar({
        tipo,
        descricao,
        valor: valor ?? 0,
        data,
        categoriaId,
        observacoes,
      })
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1.5">Tipo</legend>
        <div className="grid grid-cols-2 gap-2">
          {TIPOS.map((t) => (
            <label key={t.valor} className="cursor-pointer">
              <input
                type="radio"
                name="tipo-lancamento"
                value={t.valor}
                checked={tipo === t.valor}
                onChange={() => trocarTipo(t.valor)}
                className="peer sr-only"
              />
              <span
                className={`flex h-10 items-center justify-center rounded-lg border border-linha text-tinta/75 peer-focus-visible:ring-2 peer-focus-visible:ring-musgo peer-checked:font-medium ${
                  t.valor === "entrada"
                    ? "peer-checked:border-musgo peer-checked:bg-suave peer-checked:text-musgo"
                    : "peer-checked:border-alerta peer-checked:bg-alerta/10 peer-checked:text-alerta"
                }`}
              >
                {t.rotulo}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5 text-sm">
        <span>Descrição</span>
        <input
          className={campo}
          value={descricao}
          maxLength={DESCRICAO_LANCAMENTO_MAX}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Ex.: Mercado do mês"
          required
          autoFocus
        />
      </label>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Valor</span>
          <span className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-tinta/55">R$</span>
            <input
              className={`${campo} w-full pl-10 numero`}
              value={valorTexto}
              inputMode="decimal"
              placeholder="0,00"
              onChange={(e) => setValorTexto(e.target.value)}
              required
            />
          </span>
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <span>Data</span>
          <input type="date" className={campo} value={data} onChange={(e) => setData(e.target.value)} required />
        </label>
      </div>

      <SeletorCategoria tipo={tipo} valor={categoriaId} onChange={setCategoriaId} id="categoria-lancamento" />

      <label className="flex flex-col gap-1.5 text-sm">
        <span>
          Observações <span className="text-tinta/55">(opcional)</span>
        </span>
        <textarea
          className={`${campo} min-h-20 resize-y`}
          value={observacoes}
          maxLength={OBSERVACOES_LANCAMENTO_MAX}
          onChange={(e) => setObservacoes(e.target.value)}
        />
      </label>

      {erro && (
        <p role="alert" className="text-sm text-alerta">
          {erro}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-linha px-4 py-2 text-sm text-tinta hover:bg-suave"
        >
          Cancelar
        </button>
        <button type="submit" className="rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90">
          {inicial ? "Salvar alterações" : "Salvar lançamento"}
        </button>
      </div>
    </form>
  );
}
