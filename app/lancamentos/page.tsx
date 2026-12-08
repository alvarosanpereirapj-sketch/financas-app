import type { Metadata } from "next";
import { GerenciadorLancamentos } from "@/components/lancamentos/gerenciador-lancamentos";

export const metadata: Metadata = {
  title: "Lançamentos | Controle financeiro",
};

export default function PaginaLancamentos() {
  return <GerenciadorLancamentos />;
}
