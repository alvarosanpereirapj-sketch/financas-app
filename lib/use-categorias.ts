"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { assinar, gravarTexto, lerTexto } from "./armazenamento";
import {
  CHAVE_CATEGORIAS,
  CHAVE_LANCAMENTOS,
  SEMENTES,
  interpretarCategorias,
  interpretarLancamentos,
  type Categoria,
  type Lancamento,
} from "./categorias";

const semDadosNoServidor = () => null;

/**
 * Categorias atuais. Ao primeiro acesso, grava as iniciais.
 * Qualquer tela que use este hook é atualizada quando a lista muda.
 */
export function usarCategorias(): Categoria[] {
  const raw = useSyncExternalStore(
    assinar,
    () => lerTexto(CHAVE_CATEGORIAS),
    semDadosNoServidor
  );

  useEffect(() => {
    if (raw === null) gravarTexto(CHAVE_CATEGORIAS, JSON.stringify(SEMENTES));
  }, [raw]);

  return useMemo(() => interpretarCategorias(raw), [raw]);
}

export function usarLancamentos(): Lancamento[] {
  const raw = useSyncExternalStore(
    assinar,
    () => lerTexto(CHAVE_LANCAMENTOS),
    semDadosNoServidor
  );
  return useMemo(() => interpretarLancamentos(raw), [raw]);
}
