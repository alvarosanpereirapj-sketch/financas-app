import { notFound } from "next/navigation";

// Seções previstas. Cada uma será implementada em uma etapa.
const secoes: Record<string, { titulo: string; etapa: number; texto: string }> = {
  saude: { titulo: "Saúde financeira", etapa: 7, texto: "Responda algumas perguntas e veja uma pontuação de 0 a 100." },
};

export default function Secao({ params }: { params: { secao: string } }) {
  const secao = secoes[params.secao];
  if (!secao) notFound();

  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-4xl">{secao.titulo}</h1>
      <p className="mt-3 text-tinta/75">{secao.texto}</p>
      <p className="mt-6 text-sm text-tinta/55">Esta seção fica pronta na etapa {secao.etapa}.</p>
    </div>
  );
}
