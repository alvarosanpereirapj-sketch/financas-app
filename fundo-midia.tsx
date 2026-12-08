"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { usarQuadroEstatico } from "@/lib/use-personalizacao";
import type { Ajuste, PosicaoX, PosicaoY, TipoFundo } from "@/lib/personalizacao";

const POS_X: Record<PosicaoX, number> = { esquerda: 0, centro: 50, direita: 100 };
const POS_Y: Record<PosicaoY, number> = { topo: 0, centro: 50, base: 100 };
const TAMANHO_IMAGEM: Record<Ajuste, string> = { preencher: "cover", ajustar: "contain", repetir: "auto", original: "auto" };
const AJUSTE_VIDEO: Record<Ajuste, "cover" | "contain" | "none"> = {
  preencher: "cover",
  ajustar: "contain",
  repetir: "cover",
  original: "none",
};

interface Props {
  url: string | null;
  tipo: TipoFundo;
  ajuste: Ajuste;
  posicaoX: PosicaoX;
  posicaoY: PosicaoY;
  escala: number;
  camada: number;
  reduzirMovimento: boolean;
  /** true: cobre a janela inteira, atrás do app. false: cobre só o contêiner pai (usado na prévia). */
  fixo?: boolean;
  onErro?: () => void;
}

export function FundoMidia({
  url,
  tipo,
  ajuste,
  posicaoX,
  posicaoY,
  escala,
  camada,
  reduzirMovimento,
  fixo = false,
  onErro,
}: Props) {
  // Guarda o callback mais recente sem refazer o carregamento a cada render
  const erroRef = useRef(onErro);
  erroRef.current = onErro;

  const quadro = usarQuadroEstatico(url && tipo === "gif" && reduzirMovimento ? url : null);

  useEffect(() => {
    if (!url || tipo === "video") return;
    const img = new Image();
    img.onerror = () => erroRef.current?.();
    img.src = url;
  }, [url, tipo]);

  if (!url || tipo === "nenhum") return null;

  const posicao = `${POS_X[posicaoX]}% ${POS_Y[posicaoY]}%`;
  // Repetir em mosaico usa o tamanho do azulejo; os demais ajustes usam escala por transformação.
  const transformar: CSSProperties = {
    transformOrigin: posicao,
    transform: ajuste === "repetir" ? undefined : `scale(${escala / 100})`,
  };

  let conteudo: ReactNode = null;

  if (tipo === "video") {
    conteudo = (
      <video
        src={url}
        muted
        loop
        playsInline
        autoPlay={!reduzirMovimento}
        preload="auto"
        onError={() => erroRef.current?.()}
        className="absolute inset-0 h-full w-full"
        style={{ objectFit: AJUSTE_VIDEO[ajuste], objectPosition: posicao, ...transformar }}
      />
    );
  } else {
    const fonte = tipo === "gif" && reduzirMovimento ? quadro : url;
    if (!fonte) return null;
    conteudo = (
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url("${fonte}")`,
          backgroundPosition: posicao,
          backgroundRepeat: ajuste === "repetir" ? "repeat" : "no-repeat",
          backgroundSize: ajuste === "repetir" ? `${escala}% auto` : TAMANHO_IMAGEM[ajuste],
          ...transformar,
        }}
      />
    );
  }

  return (
    <div aria-hidden="true" className={`${fixo ? "fixed" : "absolute"} inset-0 -z-10 overflow-hidden pointer-events-none`}>
      {conteudo}
      <div className="absolute inset-0" style={{ backgroundColor: `rgb(var(--papel) / ${camada / 100})` }} />
    </div>
  );
}
