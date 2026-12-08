"use client";

// Os dados vêm dos hooks já existentes (lançamentos, metas, orçamentos, categorias).
// Esta etapa não cria armazenamento próprio.
export { usarLancamentos, usarCategorias } from "./use-categorias";
export { usarMetas } from "./use-metas";
export { usarOrcamentos } from "./use-orcamentos";
