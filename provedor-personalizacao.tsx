"use client";

import { useEffect, useMemo, useState } from "react";
import { FAMILIA_FONTE_USUARIO, aplicarTema, resolverTema } from "@/lib/personalizacao";
import {
  usarBlobSalvo,
  usarEscuroDoSistema,
  usarFonteCarregada,
  usarMidiaFundo,
  usarPreferencias,
  usarReducaoMovimento,
} from "@/lib/use-personalizacao";
import { FundoMidia } from "./fundo-midia";

/** Fica montado no layout raiz: aplica tema, fonte e fundo em todas as páginas. */
export function ProvedorPersonalizacao() {
  const prefs = usarPreferencias();
  const escuroSistema = usarEscuroDoSistema();
  const reduzirMovimento = usarReducaoMovimento();
  const tema = useMemo(() => resolverTema(prefs, escuroSistema), [prefs, escuroSistema]);

  const url = usarMidiaFundo(prefs.fundo.tipo !== "nenhum" ? prefs.fundo.arquivoId : null);
  // Se o arquivo salvo não puder ser exibido, o app volta ao fundo padrão sem quebrar a navegação
  const [urlComFalha, setUrlComFalha] = useState<string | null>(null);
  const urlAtiva = url && url !== urlComFalha ? url : null;

  // Carrega a fonte do usuário (se houver) antes de o tema começar a usá-la
  const blobFonte = usarBlobSalvo(prefs.fonte === "personalizada" && prefs.fonteArquivo ? prefs.fonteArquivo.id : null);
  usarFonteCarregada(blobFonte, FAMILIA_FONTE_USUARIO);

  useEffect(() => {
    aplicarTema(tema);
  }, [tema]);

  return (
    <FundoMidia
      fixo
      url={urlAtiva}
      tipo={prefs.fundo.tipo}
      ajuste={prefs.fundo.ajuste}
      posicaoX={prefs.fundo.posicaoX}
      posicaoY={prefs.fundo.posicaoY}
      escala={prefs.fundo.escala}
      camada={prefs.fundo.camada}
      reduzirMovimento={reduzirMovimento}
      onErro={() => setUrlComFalha(url)}
    />
  );
}
