import { ICONES, ROTULO_TIPO, plural, type Categoria } from "@/lib/categorias";

interface Props {
  categoria: Categoria;
  usos: number;
  onEditar: () => void;
  onExcluir: () => void;
}

export function CartaoCategoria({ categoria, usos, onEditar, onExcluir }: Props) {
  const Icone = (ICONES[categoria.icone] ?? ICONES.reticencias).Icone;

  return (
    <article className="flex h-full flex-col gap-4 rounded-xl border border-linha p-5">
      <div className="flex items-start gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${categoria.cor}22`, color: categoria.cor }}
        >
          <Icone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-medium">{categoria.nome}</h2>
          <p className="text-sm text-tinta/65">{ROTULO_TIPO[categoria.tipo]}</p>
        </div>
      </div>

      <p className="min-h-10 text-sm text-tinta/75">
        {categoria.descricao || "Sem descrição."}
      </p>

      <p className="numero text-xs text-tinta/55">
        {usos === 0 ? "Sem lançamentos" : plural(usos, "lançamento", "lançamentos")}
      </p>

      <div className="mt-auto flex gap-2 border-t border-linha pt-4 text-sm">
        <button
          type="button"
          onClick={onEditar}
          aria-label={`Editar ${categoria.nome}`}
          className="rounded-lg px-3 py-1.5 text-musgo hover:bg-suave"
        >
          Editar
        </button>
        <button
          type="button"
          onClick={onExcluir}
          aria-label={`Excluir ${categoria.nome}`}
          className="rounded-lg px-3 py-1.5 text-alerta hover:bg-suave"
        >
          Excluir
        </button>
      </div>
    </article>
  );
}
