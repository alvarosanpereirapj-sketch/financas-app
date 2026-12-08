"use client";

import { useState, type FormEvent } from "react";
import { aceita, type Categoria } from "@/lib/categorias";
import { hojeIso, interpretarValor } from "@/lib/lancamentos";
import { NOME_ORCAMENTO_MAX, ROTULO_PERIODO, type DadosOrcamento, type Orcamento, type Periodo } from "@/lib/orcamentos";

interface Props {
  inicial?: Orcamento;
  categorias: Categoria[];
  /** Retorna a mensagem de erro, ou null quando salvou. */
  onSalvar: (dados: DadosOrcamento) => string | null;
  onCancelar: () => void;
}

const campo = "rounded-lg border border-linha bg-papel px-3 py-2 text-tinta outline-none focus:border-musgo";
const PERIODOS: Periodo[] = ["semanal", "mensal", "anual"];

export function FormularioOrcamento({ inicial, categorias, onSalvar, onCancelar }: Props) {
  const despesas = categorias.filter((c) => aceita(c.tipo, "despesa")).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [categoriaId, setCategoriaId] = useState(inicial?.categoriaId ?? despesas[0]?.id ?? "");
  const [valorTexto, setValorTexto] = useState(inicial ? inicial.valorMaximo.toFixed(2).replace(".", ",") : "");
  const [periodo, setPeriodo] = useState<Periodo>(inicial?.periodo ?? "mensal");
  const [dataInicio, setDataInicio] = useState(inicial?.dataInicio ?? hojeIso());
  const [temTermino, setTemTermino] = useState(inicial ? inicial.dataTermino !== null : false);
  const [dataTermino, setDataTermino] = useState(inicial?.dataTermino ?? "");
  const [erro, setErro] = useState<string | null>(null);

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valor = interpretarValor(valorTexto);
    if (valor === null) {
      setErro("Informe o valor máximo, por exemplo 800,00.");
      return;
    }
    setErro(
      onSalvar({
        nome,
        categoriaId,
        valorMaximo: valor,
        periodo,
        dataInicio,
        dataTermino: temTermino ? dataTermino : null,
      })
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5 text-sm">
        <span>Nome</span>
        <input className={campo} value={nome} maxLength={NOME_ORCAMENTO_MAX} onChange={(e) => setNome(e.target.value)} required autoFocus placeholder="Ex.: Mercado do mês" />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span>Categoria</span>
        <select className={campo} value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} required>
          {despesas.length === 0 && <option value="">Nenhuma categoria de despesa</option>}
          {despesas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Valor máximo</span>
          <span className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-tinta/55">R$</span>
            <input className={`${campo} numero w-full pl-10`} value={valorTexto} inputMode="decimal" placeholder="0,00" onChange={(e) => setValorTexto(e.target.value)} required />
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Período</span>
          <select className={campo} value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)}>
            {PERIODOS.map((p) => (
              <option key={p} value={p}>
                {ROTULO_PERIODO[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Data de início</span>
          <input type="date" className={campo} value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} required />
        </label>
        <div className="flex flex-col gap-1.5 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={temTermino} onChange={(e) => setTemTermino(e.target.checked)} />
            <span>Tem data de término</span>
          </label>
          {temTermino && <input type="date" className={campo} value={dataTermino} min={dataInicio} onChange={(e) => setDataTermino(e.target.value)} required />}
        </div>
      </div>

      <p className="text-xs text-tinta/60">
        Os períodos começam no dia de início. Sem data de término, o orçamento continua sendo renovado a cada período.
      </p>

      {erro && (
        <p role="alert" className="text-sm text-alerta">
          {erro}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancelar} className="rounded-lg border border-linha px-4 py-2 text-sm text-tinta hover:bg-suave">
          Cancelar
        </button>
        <button type="submit" disabled={despesas.length === 0} className="rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90 disabled:opacity-40">
          {inicial ? "Salvar alterações" : "Criar orçamento"}
        </button>
      </div>
    </form>
  );
}
