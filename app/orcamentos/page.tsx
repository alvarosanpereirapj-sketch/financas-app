import type { Metadata } from "next";
import { GerenciadorOrcamentos } from "@/components/orcamentos/gerenciador-orcamentos";

export const metadata: Metadata = {
  title: "Orçamentos | Controle financeiro",
};

export default function PaginaOrcamentos() {
  return <GerenciadorOrcamentos />;
}
