"use client";

import { useMemo, useSyncExternalStore } from "react";
import { assinar, lerTexto } from "./armazenamento";
import { CHAVE_METAS, interpretarMetas, type Meta } from "./metas";

const semDadosNoServidor = () => null;

/** Lista de metas atual. Atualiza todas as telas que a usam quando ela muda. */
export function usarMetas(): Meta[] {
  const raw = useSyncExternalStore(assinar, () => lerTexto(CHAVE_METAS), semDadosNoServidor);
  return useMemo(() => interpretarMetas(raw), [raw]);
}
