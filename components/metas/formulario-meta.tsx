"use client";

import { useState, type FormEvent } from "react";
import { CORES, ICONES } from "@/lib/categorias";
import { interpretarValor } from "@/lib/lancamentos";
import {
  DESCRICAO_META_MAX,
  FINALIDADES,
  NOME_META_MAX,
  type DadosMeta,
  type Meta,
} from "@/lib/metas";

interface Props {
  inicial?: Meta;
  /** Retorna a mensagem de erro, ou null quando salvou. */
  onSalvar: (dados: DadosMeta) => string | null;
  onCancelar: () => void;
}

const campo = "rounded-lg border border-linha bg-papel px-3 py-2 text-tinta outline-none focus:border-musgo";

function umAnoDepois(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function hoje(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Valor já economizado pode ser zero. "0" e "0,00" são aceitos; vazio conta como zero. */
function valorOpcional(texto: string): number | null {
  if (texto.trim() === "") return 0;
  if (/^0([.,]0+)?$/.test(texto.trim())) return 0;
  return interpretarValor(texto);
}

export function FormularioMeta({ inicial, onSalvar, onCancelar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [alvoTexto, setAlvoTexto] = useState(inicial ? inicial.valorAlvo.toFixed(2).replace(".", ",") : "");
  const [inicialTexto, setInicialTexto] = useState(inicial ? inicial.valorInicial.toFixed(2).replace(".", ",") : "");
  const [dataInicio, setDataInicio] = useState(inicial?.dataInicio ?? hoje());
  const [prazo, setPrazo] = useState(inicial?.prazo ?? umAnoDepois());
  const [finalidade, setFinalidade] = useState(inicial?.finalidade ?? FINALIDADES[0]);
  const [icone, setIcone] = useState(inicial?.icone ?? "cofrinho");
  const [cor, setCor] = useState(inicial?.cor ?? CORES[0]);
  const [erro, setErro] = useState<string | null>(null);

  const IconePrevia = (ICONES[icone] ?? ICONES.cofrinho).Icone;

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const alvo = interpretarValor(alvoTexto);
    const ini = valorOpcional(inicialTexto);
    if (alvo === null) {
      setErro("Informe o valor desejado, por exemplo 5.000,00.");
      return;
    }
    if (ini === null) {
      setErro("Informe o valor já economizado. Use zero se ainda não tiver nada guardado.");
      return;
    }
    setErro(
      onSalvar({
        nome,
        descricao,
        valorAlvo: alvo,
        valorInicial: ini,
        dataInicio,
        prazo,
        finalidade,
        icone,
        cor,
      })
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-lg border border-linha p-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: `${cor}22`, color: cor }}>
          <IconePrevia className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="truncate font-medium">{nome.trim() || "Nova meta"}</span>
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        <span>Nome da meta</span>
        <input className={campo} value={nome} maxLength={NOME_META_MAX} onChange={(e) => setNome(e.target.value)} required autoFocus placeholder="Ex.: Viagem para Lisboa" />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span>
          Descrição <span className="text-tinta/55">(opcional)</span>
        </span>
        <textarea className={`${campo} min-h-16 resize-y`} value={descricao} maxLength={DESCRICAO_META_MAX} onChange={(e) => setDescricao(e.target.value)} />
      </label>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Valor desejado</span>
          <span className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-tinta/55">R$</span>
            <input className={`${campo} numero w-full pl-10`} value={alvoTexto} inputMode="decimal" placeholder="0,00" onChange={(e) => setAlvoTexto(e.target.value)} required />
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Já economizado</span>
          <span className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-tinta/55">R$</span>
            <input className={`${campo} numero w-full pl-10`} value={inicialTexto} inputMode="decimal" placeholder="0,00" onChange={(e) => setInicialTexto(e.target.value)} />
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Data de início</span>
          <input type="date" className={campo} value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Prazo para atingir</span>
          <input type="date" className={campo} value={prazo} onChange={(e) => setPrazo(e.target.value)} required />
        </label>
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        <span>Finalidade</span>
        <select className={campo} value={finalidade} onChange={(e) => setFinalidade(e.target.value)}>
          {FINALIDADES.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1.5">Ícone</legend>
        <div className="grid grid-cols-6 gap-2">
          {Object.entries(ICONES).map(([chave, { nome: rotulo, Icone }]) => {
            const ativo = icone === chave;
            return (
              <button
                key={chave}
                type="button"
                aria-label={rotulo}
                aria-pressed={ativo}
                title={rotulo}
                onClick={() => setIcone(chave)}
                className={`flex h-10 items-center justify-center rounded-lg border transition-colors ${ativo ? "border-musgo bg-suave text-musgo" : "border-linha text-tinta/70 hover:text-tinta"}`}
              >
                <Icone className="h-4 w-4" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1.5">Cor</legend>
        <div className="flex flex-wrap gap-2.5">
          {CORES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Cor ${c}`}
              aria-pressed={cor === c}
              onClick={() => setCor(c)}
              className={`h-8 w-8 rounded-full transition-transform ${cor === c ? "scale-110 ring-2 ring-tinta ring-offset-2 ring-offset-papel" : ""}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </fieldset>

      {erro && (
        <p role="alert" className="text-sm text-alerta">
          {erro}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancelar} className="rounded-lg border border-linha px-4 py-2 text-sm text-tinta hover:bg-suave">
          Cancelar
        </button>
        <button type="submit" className="rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90">
          {inicial ? "Salvar alterações" : "Criar meta"}
        </button>
      </div>
    </form>
  );
}
