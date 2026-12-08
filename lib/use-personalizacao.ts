"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { assinar, lerTexto } from "./armazenamento";
import { CHAVE_PREFERENCIAS, interpretarPreferencias, type Preferencias } from "./personalizacao";
import { lerMidia } from "./midia";

const semDadosNoServidor = () => null;

export function usarPreferencias(): Preferencias {
  const raw = useSyncExternalStore(assinar, () => lerTexto(CHAVE_PREFERENCIAS), semDadosNoServidor);
  return useMemo(() => interpretarPreferencias(raw), [raw]);
}

function assinarConsulta(consulta: string) {
  return (avisar: () => void) => {
    const m = window.matchMedia(consulta);
    m.addEventListener("change", avisar);
    return () => m.removeEventListener("change", avisar);
  };
}

const CONSULTA_ESCURO = "(prefers-color-scheme: dark)";
const CONSULTA_REDUZIR = "(prefers-reduced-motion: reduce)";
const assinarEscuro = assinarConsulta(CONSULTA_ESCURO);
const assinarReduzir = assinarConsulta(CONSULTA_REDUZIR);

export function usarEscuroDoSistema(): boolean {
  return useSyncExternalStore(
    assinarEscuro,
    () => window.matchMedia(CONSULTA_ESCURO).matches,
    () => false
  );
}

/** Respeita a opção de movimento reduzido do sistema operacional. */
export function usarReducaoMovimento(): boolean {
  return useSyncExternalStore(
    assinarReduzir,
    () => window.matchMedia(CONSULTA_REDUZIR).matches,
    () => false
  );
}

/** Converte a mídia guardada no IndexedDB em uma URL temporária. Devolve null se não houver mídia. */
export function usarMidiaFundo(id: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setUrl(null);
      return;
    }
    let cancelado = false;
    let objeto: string | null = null;
    lerMidia(id).then((blob) => {
      if (cancelado || !blob) return;
      objeto = URL.createObjectURL(blob);
      setUrl(objeto);
    });
    return () => {
      cancelado = true;
      if (objeto) URL.revokeObjectURL(objeto);
    };
  }, [id]);

  return url;
}

/**
 * Quando o usuário pede movimento reduzido, um GIF vira uma imagem fixa
 * com o primeiro quadro. Retorna a imagem como data URL.
 */
export function usarQuadroEstatico(url: string | null): string | null {
  const [quadro, setQuadro] = useState<string | null>(null);

  useEffect(() => {
    setQuadro(null);
    if (!url) return;
    let cancelado = false;
    const img = new Image();
    img.onload = () => {
      if (cancelado || !img.naturalWidth) return;
      const escala = Math.min(1, 1920 / img.naturalWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * escala);
      canvas.height = Math.round(img.naturalHeight * escala);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setQuadro(canvas.toDataURL("image/png"));
    };
    img.src = url;
    return () => {
      cancelado = true;
    };
  }, [url]);

  return quadro;
}

/** Lê um arquivo guardado no IndexedDB (sem criar URL). */
export function usarBlobSalvo(id: string | null): Blob | null {
  const [blob, setBlob] = useState<Blob | null>(null);
  useEffect(() => {
    let cancelado = false;
    if (!id) {
      setBlob(null);
      return;
    }
    lerMidia(id).then((b) => {
      if (!cancelado) setBlob(b);
    });
    return () => {
      cancelado = true;
    };
  }, [id]);
  return blob;
}

/**
 * Registra a fonte enviada pelo usuário no navegador, sob o nome `familia`.
 * Retorna true quando a fonte está pronta para uso.
 */
export function usarFonteCarregada(blob: Blob | null, familia: string): boolean {
  const [pronta, setPronta] = useState(false);

  useEffect(() => {
    setPronta(false);
    if (!blob || typeof FontFace === "undefined") return;
    let cancelado = false;
    const url = URL.createObjectURL(blob);
    const face = new FontFace(familia, `url("${url}")`);
    face
      .load()
      .then((carregada) => {
        if (cancelado) return;
        document.fonts.add(carregada);
        setPronta(true);
      })
      .catch(() => {
        if (!cancelado) setPronta(false);
      });
    return () => {
      cancelado = true;
      document.fonts.delete(face);
      URL.revokeObjectURL(url);
    };
  }, [blob, familia]);

  return pronta;
}
