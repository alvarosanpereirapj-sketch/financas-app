"use client";

// Os dados vêm dos hooks já existentes (lançamentos, metas, orçamentos, categorias).
// Esta etapa não cria armazenamento próprio.
export { usarLancamentos, usarCategorias } from "./use-categorias";
export { usarMetas } from "./use-metas";
export { usarOrcamentos } from "./use-orcamentos";

import { useMemo, useSyncExternalStore } from "react";
import { assinar, lerTexto } from "./armazenamento";
import { CHAVE_QUIZ, interpretarResultados, type ResultadoQuiz } from "./quiz-saude";

const semDadosNoServidor = () => null;

/** Resultados já feitos no questionário, do mais recente para o mais antigo. */
export function usarResultadosQuiz(): ResultadoQuiz[] {
  const raw = useSyncExternalStore(assinar, () => lerTexto(CHAVE_QUIZ), semDadosNoServidor);
  return useMemo(() => interpretarResultados(raw), [raw]);
}
