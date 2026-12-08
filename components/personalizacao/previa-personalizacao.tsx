"use client";

import type { CSSProperties } from "react";
import type { Ajuste, PosicaoX, PosicaoY, TipoFundo, Tema } from "@/lib/personalizacao";
import { FundoMidia } from "./fundo-midia";

interface Props {
  tema: Tema;
  tipo: TipoFundo;
  url: string | null;
  fundo: { ajuste: Ajuste; posicaoX: PosicaoX; posicaoY: PosicaoY; escala: number; camada: number };
  reduzirMovimento: boolean;
  onErro: () => void;
}

/** Mostra o rascunho em um bloco isolado. O app real só muda quando o usuário salva. */
export function PreviaPersonalizacao({ tema, tipo, url, fundo, reduzirMovimento, onErro }: Props) {
  const estilo = {
    ...tema.vars,
    backgroundColor: "rgb(var(--papel))",
    color: "rgb(var(--tinta))",
  } as CSSProperties;

  return (
    <div
      className="relative isolate min-h-80 overflow-hidden rounded-2xl border border-linha"
      style={estilo}
      aria-label="Pré-visualização"
      role="region"
    >
      <FundoMidia
        url={url}
        tipo={tipo}
        ajuste={fundo.ajuste}
        posicaoX={fundo.posicaoX}
        posicaoY={fundo.posicaoY}
        escala={fundo.escala}
        camada={fundo.camada}
        reduzirMovimento={reduzirMovimento}
        onErro={onErro}
      />

      <div className="relative flex flex-col gap-5 p-6 md:p-8">
        <div>
          <p className="font-serif text-3xl">Seu saldo</p>
          <p className="numero mt-1 text-lg text-tinta/80">R$ 4.449,25</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel">Novo lançamento</span>
          <span className="rounded-lg bg-alerta px-4 py-2 text-sm font-medium text-papel">Excluir</span>
          <span className="px-2 text-sm font-medium text-musgo">Ver categorias</span>
        </div>

        <ul className="divide-y divide-linha border-y border-linha text-sm">
          <li className="flex items-center justify-between py-3">
            <span>Salário</span>
            <span className="numero font-medium text-musgo">+ R$ 5.000,00</span>
          </li>
          <li className="flex items-center justify-between py-3">
            <span>Mercado do mês</span>
            <span className="numero font-medium text-alerta">− R$ 350,50</span>
          </li>
        </ul>

        <p className="rounded-lg bg-suave p-3 text-sm text-tinta">
          Caixa de destaque: o texto e a cor secundária mantêm a leitura.
        </p>
      </div>
    </div>
  );
}
