import type { Metadata } from "next";
import { GerenciadorCategorias } from "@/components/categorias/gerenciador-categorias";

export const metadata: Metadata = {
  title: "Categorias | Controle financeiro",
};

export default function PaginaCategorias() {
  return <GerenciadorCategorias />;
}
