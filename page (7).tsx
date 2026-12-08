import type { Metadata } from "next";
import { GerenciadorSaude } from "@/components/saude/gerenciador-saude";

export const metadata: Metadata = {
  title: "Saúde financeira | Controle financeiro",
};

export default function PaginaSaude() {
  return <GerenciadorSaude />;
}
