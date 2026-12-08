import { ROTULO_NIVEL, type Nivel } from "@/lib/orcamentos";
import { COR_NIVEL } from "./niveis";

/** Barra de progresso com o nível escrito ao lado, para não depender só da cor. */
export function BarraOrcamento({ percentual, nivel, rotulo }: { percentual: number; nivel: Nivel; rotulo: string }) {
  const largura = Math.min(100, Math.max(0, percentual));
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="progressbar"
        aria-label={`${rotulo}: ${Math.floor(percentual)}% utilizado`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.floor(percentual))}
        className="h-2.5 w-full overflow-hidden rounded-full bg-suave"
      >
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${largura}%`, backgroundColor: COR_NIVEL[nivel] }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium" style={{ color: COR_NIVEL[nivel] }}>
          {ROTULO_NIVEL[nivel]}
        </span>
        <span className="numero text-tinta/65">{Math.floor(percentual)}% utilizado</span>
      </div>
    </div>
  );
}
