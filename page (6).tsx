import type { Metadata } from "next";
import { PaginaPersonalizacao } from "@/components/personalizacao/pagina-personalizacao";

export const metadata: Metadata = {
  title: "Personalização | Controle financeiro",
};

export default function RotaPersonalizacao() {
  return <PaginaPersonalizacao />;
}
