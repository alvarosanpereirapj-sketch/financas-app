"use client";

import { useMemo, useSyncExternalStore } from "react";
import { assinar, lerTexto } from "./armazenamento";
import { CHAVE_ORCAMENTOS, interpretarOrcamentos, type Orcamento } from "./orcamentos";

const semDadosNoServidor = () => null;

export function usarOrcamentos(): Orcamento[] {
  const raw = useSyncExternalStore(assinar, () => lerTexto(CHAVE_ORCAMENTOS), semDadosNoServidor);
  return useMemo(() => interpretarOrcamentos(raw), [raw]);
}
