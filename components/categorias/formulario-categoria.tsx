"use client";

import { useState, type FormEvent } from "react";
import {
  CORES,
  DESCRICAO_MAX,
  ICONES,
  NOME_MAX,
  ROTULO_TIPO,
  type Categoria,
  type DadosCategoria,
  type TipoCategoria,
} from "@/lib/categorias";

interface Props {
  inicial?: Categoria;
  /** Retorna a mensagem de erro, ou null quando salvou. */
  onSalvar: (dados: DadosCategoria) => string | null;
  onCancelar: () => void;
}

const TIPOS: TipoCategoria[] = ["despesa", "entrada", "ambos"];

const campo = "rounded-lg border border-linha bg-papel px-3 py-2 text-tinta outline-none focus:border-musgo";

export function FormularioCategoria({ inicial, onSalvar, onCancelar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [icone, setIcone] = useState(inicial?.icone ?? "reticencias");
  const [cor, setCor] = useState(inicial?.cor ?? CORES[0]);
  const [tipo, setTipo] = useState<TipoCategoria>(inicial?.tipo ?? "despesa");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [erro, setErro] = useState<string | null>(null);

  const IconePrevia = ICONES[icone]?.Icone ?? ICONES.reticencias.Icone;

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(onSalvar({ nome, icone, cor, tipo, descricao }));
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-lg border border-linha p-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: `${cor}22`, color: cor }}
        >
          <IconePrevia className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="truncate font-medium">{nome.trim() || "Nova categoria"}</span>
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        <span>Nome</span>
        <input
          className={campo}
          value={nome}
          maxLength={NOME_MAX}
          onChange={(e) => setNome(e.target.value)}
          required
          autoFocus
        />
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
                className={`flex h-10 items-center justify-center rounded-lg border transition-colors ${
                  ativo ? "border-musgo bg-suave text-musgo" : "border-linha text-tinta/70 hover:text-tinta"
                }`}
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
          {CORES.map((c) => {
            const ativa = cor === c;
            return (
              <button
                key={c}
                type="button"
                aria-label={`Cor ${c}`}
                aria-pressed={ativa}
                onClick={() => setCor(c)}
                className={`h-8 w-8 rounded-full transition-transform ${ativa ? "scale-110 ring-2 ring-tinta ring-offset-2 ring-offset-papel" : ""}`}
                style={{ backgroundColor: c }}
              />
            );
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1.5">Usar em</legend>
        <div className="grid grid-cols-3 gap-2">
          {TIPOS.map((t) => (
            <label key={t} className="cursor-pointer">
              <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="peer sr-only" />
              <span className="flex h-10 items-center justify-center rounded-lg border border-linha px-2 text-center text-sm text-tinta/75 peer-checked:border-musgo peer-checked:bg-suave peer-checked:font-medium peer-checked:text-musgo peer-focus-visible:ring-2 peer-focus-visible:ring-musgo">
                {ROTULO_TIPO[t]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5 text-sm">
        <span>
          Descrição <span className="text-tinta/55">(opcional)</span>
        </span>
        <textarea
          className={`${campo} min-h-20 resize-y`}
          value={descricao}
          maxLength={DESCRICAO_MAX}
          onChange={(e) => setDescricao(e.target.value)}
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
          {inicial ? "Salvar alterações" : "Criar categoria"}
        </button>
      </div>
    </form>
  );
}
