"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ArrowLeftRight, Tags, PieChart, Target, HeartPulse, SlidersHorizontal, Moon, Sun } from "lucide-react";
import { resolverTema, salvarPreferencias } from "@/lib/personalizacao";
import { usarEscuroDoSistema, usarPreferencias } from "@/lib/use-personalizacao";

const itens = [
  { href: "/", rotulo: "Painel", icone: LayoutDashboard },
  { href: "/lancamentos", rotulo: "Lançamentos", icone: ArrowLeftRight },
  { href: "/categorias", rotulo: "Categorias", icone: Tags },
  { href: "/orcamentos", rotulo: "Orçamentos", icone: PieChart },
  { href: "/metas", rotulo: "Metas", icone: Target },
  { href: "/saude", rotulo: "Saúde financeira", icone: HeartPulse },
  { href: "/personalizacao", rotulo: "Personalização", icone: SlidersHorizontal },
];

export function Sidebar() {
  const caminho = usePathname();
  const prefs = usarPreferencias();
  const escuroSistema = usarEscuroDoSistema();
  const escuro = resolverTema(prefs, escuroSistema).modo === "escuro";

  function alternarTema() {
    // O modo fica nas preferências, então vale em todas as páginas e sobrevive a um recarregamento
    salvarPreferencias({ ...prefs, modo: escuro ? "claro" : "escuro" });
  }

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between border-r border-linha px-5 py-8 md:flex">
        <div>
          <p className="font-serif text-2xl text-tinta">Controle</p>
          <nav className="mt-10 flex flex-col gap-1" aria-label="Principal">
            {itens.map((item) => (
              <EntradaMenu key={item.href} {...item} ativo={caminho === item.href} />
            ))}
          </nav>
        </div>
        <BotaoTema escuro={escuro} onClick={alternarTema} />
      </aside>

      {/* Celular */}
      <nav
        className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-around border-t border-linha bg-papel px-2 pb-[env(safe-area-inset-bottom)] pt-2 md:hidden"
        aria-label="Principal"
      >
        {itens.map((item) => (
          <EntradaMenu key={item.href} {...item} ativo={caminho === item.href} compacto />
        ))}
      </nav>
    </>
  );
}

function EntradaMenu({
  href,
  rotulo,
  icone: Icone,
  ativo,
  compacto = false,
}: {
  href: string;
  rotulo: string;
  icone: typeof LayoutDashboard;
  ativo: boolean;
  compacto?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={[
        "flex items-center gap-3 rounded-lg transition-colors duration-150",
        compacto ? "flex-col gap-1 px-2 py-1 text-[11px]" : "px-3 py-2 text-sm",
        ativo ? "bg-suave text-musgo font-medium" : "text-tinta/70 hover:text-tinta",
      ].join(" ")}
    >
      <Icone className={compacto ? "h-5 w-5" : "h-4 w-4"} aria-hidden="true" />
      <span>{rotulo}</span>
    </Link>
  );
}

function BotaoTema({ escuro, onClick }: { escuro: boolean; onClick: () => void }) {
  const Icone = escuro ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-tinta/70 hover:text-tinta"
    >
      <Icone className="h-4 w-4" aria-hidden="true" />
      {escuro ? "Usar tema claro" : "Usar tema escuro"}
    </button>
  );
}
