"use client";

import { formatarReais } from "@/lib/formatar";
import type { TotaisMes } from "@/lib/saude";
import { chaveMes } from "@/lib/saude";

/** Barras de receita e despesa por mês. Clique ou toque seleciona o mês. */
export function BarrasMensais({
  dados,
  selecionado,
  onSelecionar,
}: {
  dados: TotaisMes[];
  selecionado: string;
  onSelecionar: (chave: string) => void;
}) {
  const maximo = Math.max(1, ...dados.flatMap((d) => [d.receitas, d.despesas]));
  return (
    <div className="flex items-end gap-2 sm:gap-4" role="group" aria-label="Receitas e despesas por mês">
      {dados.map((d) => {
        const chave = chaveMes(d.mes);
        const ativo = chave === selecionado;
        const rotulo = `${chave}: receitas ${formatarReais(d.receitas)}, despesas ${formatarReais(d.despesas)}`;
        return (
          <button
            key={chave}
            type="button"
            onClick={() => onSelecionar(chave)}
            aria-pressed={ativo}
            aria-label={rotulo}
            title={rotulo}
            className={`flex flex-1 flex-col items-center gap-2 rounded-lg p-2 transition-colors ${ativo ? "bg-suave" : "hover:bg-suave/60"}`}
          >
            <div className="flex h-40 w-full items-end justify-center gap-1">
              <span
                className="w-1/2 max-w-6 rounded-t-md transition-[height] duration-500"
                style={{ height: `${(d.receitas / maximo) * 100}%`, backgroundColor: "rgb(var(--musgo))", minHeight: d.receitas > 0 ? 3 : 0 }}
              />
              <span
                className="w-1/2 max-w-6 rounded-t-md transition-[height] duration-500"
                style={{ height: `${(d.despesas / maximo) * 100}%`, backgroundColor: "rgb(var(--alerta))", minHeight: d.despesas > 0 ? 3 : 0 }}
              />
            </div>
            <span className={`text-xs ${ativo ? "font-medium text-tinta" : "text-tinta/60"}`}>
              {chave.slice(5)}/{chave.slice(2, 4)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Linha simples. Valores nulos (sem dados) deixam um intervalo, sem inventar pontos. */
export function LinhaMensal({
  pontos,
  sufixo = "",
  minimo,
  maximo,
  formato,
}: {
  pontos: { rotulo: string; valor: number | null }[];
  sufixo?: string;
  minimo?: number;
  maximo?: number;
  formato?: (n: number) => string;
}) {
  const validos = pontos.filter((p): p is { rotulo: string; valor: number } => p.valor !== null);
  if (validos.length === 0) {
    return <p className="text-sm text-tinta/65">Ainda não há dados suficientes para este gráfico.</p>;
  }
  const valores = validos.map((p) => p.valor);
  const lo = minimo ?? Math.min(0, ...valores);
  const hi = maximo ?? Math.max(...valores, lo + 1);
  const W = 600;
  const H = 180;
  const passoX = pontos.length > 1 ? W / (pontos.length - 1) : W / 2;
  const y = (v: number) => H - ((v - lo) / (hi - lo || 1)) * (H - 20) - 10;
  const coords = pontos.map((p, i) => (p.valor === null ? null : { x: i * passoX, y: y(p.valor), p }));
  const trechos: string[] = [];
  let atual: string[] = [];
  coords.forEach((c) => {
    if (c === null) {
      if (atual.length) trechos.push(atual.join(" "));
      atual = [];
    } else atual.push(`${c.x},${c.y}`);
  });
  if (atual.length) trechos.push(atual.join(" "));

  return (
    <div className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full overflow-visible" role="img" aria-label="Gráfico de linha">
        {trechos.map((t, i) => (
          <polyline key={i} points={t} fill="none" stroke="rgb(var(--musgo))" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {coords.map((c, i) =>
          c === null ? null : (
            <circle key={i} cx={c.x} cy={c.y} r={4} fill="rgb(var(--musgo))">
              <title>{`${c.p.rotulo}: ${formato ? formato(c.p.valor as number) : (c.p.valor as number).toFixed(0)}${sufixo}`}</title>
            </circle>
          )
        )}
      </svg>
      <div className="flex justify-between gap-1 text-xs text-tinta/60">
        {pontos.map((p) => (
          <span key={p.rotulo} className="truncate">
            {p.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Anel com a pontuação de 0 a 100. Sem valor, mostra um traço. */
export function AnelPontuacao({ valor, tamanho = 136 }: { valor: number | null; tamanho?: number }) {
  const raio = 52;
  const comprimento = 2 * Math.PI * raio;
  const v = valor ?? 0;
  const cor = valor === null ? "rgb(var(--linha))" : v >= 80 ? "rgb(var(--musgo))" : v >= 60 ? "#4F7A3A" : v >= 40 ? "#C08A2B" : "#C2410C";
  return (
    <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }} role="img" aria-label={valor === null ? "Pontuação sem dados" : `Pontuação ${valor} de 100`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={raio} fill="none" stroke="rgb(var(--suave))" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={raio}
          fill="none"
          stroke={cor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={comprimento}
          strokeDashoffset={comprimento * (1 - v / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="numero font-serif text-4xl">{valor === null ? "—" : valor}</span>
        <span className="text-xs text-tinta/60">de 100</span>
      </div>
    </div>
  );
}
