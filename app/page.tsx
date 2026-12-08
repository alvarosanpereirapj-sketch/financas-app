import Link from "next/link";
import { formatarReais } from "@/lib/formatar";

// Valores de exemplo até a etapa 4, quando os lançamentos vierem do Supabase.
const resumo = { saldo: 0, entradas: 0, despesas: 0, economizado: 0 };

export default function Painel() {
  const vazio = resumo.entradas === 0 && resumo.despesas === 0;

  return (
    <div className="flex flex-col gap-12">
      <header>
        <h1 className="font-serif text-4xl leading-tight md:text-5xl">Seu saldo</h1>
        <p className="numero mt-3 font-serif text-6xl text-tinta md:text-7xl">
          {formatarReais(resumo.saldo)}
        </p>
      </header>

      <dl className="grid grid-cols-1 gap-8 border-t border-linha pt-8 sm:grid-cols-3">
        <Indicador rotulo="Entradas" valor={resumo.entradas} />
        <Indicador rotulo="Despesas" valor={resumo.despesas} />
        <Indicador rotulo="Economizado" valor={resumo.economizado} />
      </dl>

      {vazio && (
        <section className="max-w-xl border-l-2 border-musgo pl-6">
          <h2 className="font-serif text-2xl">Comece pelo primeiro lançamento</h2>
          <p className="mt-2 text-tinta/75">
            Registre uma entrada ou uma despesa. O saldo e os gráficos se atualizam sozinhos.
          </p>
          <Link
            href="/lancamentos"
            className="mt-5 inline-flex rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel transition-opacity hover:opacity-90"
          >
            Adicionar lançamento
          </Link>
        </section>
      )}
    </div>
  );
}

function Indicador({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div>
      <dt className="text-sm text-tinta/65">{rotulo}</dt>
      <dd className="numero mt-1 text-2xl text-tinta">{formatarReais(valor)}</dd>
    </div>
  );
}
