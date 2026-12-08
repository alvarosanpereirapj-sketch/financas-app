import type { Nivel } from "@/lib/orcamentos";

/** Cores de cada situação. O texto do nível sempre aparece junto, para não depender só da cor. */
export const COR_NIVEL: Record<Nivel, string> = {
  planejado: "#2F5D4A",
  metade: "#4F7A3A",
  atencao: "#C08A2B",
  limite: "#C2410C",
  ultrapassado: "#B91C1C",
};

export const ORDEM_NIVEIS: Nivel[] = ["planejado", "metade", "atencao", "limite", "ultrapassado"];
