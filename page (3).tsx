import type { Metadata } from "next";
import { GerenciadorMetas } from "@/components/metas/gerenciador-metas";

export const metadata: Metadata = {
  title: "Metas | Controle financeiro",
};

export default function PaginaMetas() {
  return <GerenciadorMetas />;
}
