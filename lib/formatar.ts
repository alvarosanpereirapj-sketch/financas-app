const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const mes = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

/** 1234.5 -> "R$ 1.234,50" */
export function formatarReais(valor: number): string {
  return moeda.format(valor);
}

/** Data "2026-12-07" -> "dezembro de 2026" */
export function formatarMes(dataIso: string): string {
  const [ano, m] = dataIso.split("-").map(Number);
  return mes.format(new Date(ano, m - 1, 1));
}
