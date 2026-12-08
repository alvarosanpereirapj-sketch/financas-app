"use client";

import { useState } from "react";
import { formatarDataCurta, hojeIso } from "@/lib/lancamentos";
import {
  PERGUNTAS,
  PONTOS_MAXIMOS,
  analisarQuiz,
  novoResultado,
  salvarResultados,
  type ResultadoQuiz,
} from "@/lib/quiz-saude";
import { usarResultadosQuiz } from "@/lib/use-saude";
import { AnelPontuacao, LinhaMensal } from "./graficos";

export function QuizSaude({ onVoltarPainel }: { onVoltarPainel: () => void }) {
  const historico = usarResultadosQuiz();
  const [respostas, setRespostas] = useState<(number | null)[]>(() => PERGUNTAS.map(() => null));
  const [indice, setIndice] = useState(0);
  const [resultado, setResultado] = useState<ResultadoQuiz | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const pergunta = PERGUNTAS[indice];
  const escolha = respostas[indice];
  const respondidas = respostas.filter((r) => r !== null).length;
  const ultima = indice === PERGUNTAS.length - 1;

  function escolher(opcao: number) {
    setRespostas((r) => r.map((v, i) => (i === indice ? opcao : v)));
    setErro(null);
  }

  function finalizar() {
    if (respostas.some((r) => r === null)) {
      const faltam = respostas.filter((r) => r === null).length;
      setErro(`Faltam ${faltam} resposta(s). Volte às perguntas em branco antes de ver o resultado.`);
      return;
    }
    const novo = novoResultado(respostas as number[], hojeIso());
    if (!salvarResultados([novo, ...historico])) {
      setErro("Não foi possível salvar o resultado neste navegador. Suas respostas ainda estão aqui.");
      return;
    }
    setResultado(novo);
  }

  function refazer() {
    setRespostas(PERGUNTAS.map(() => null));
    setIndice(0);
    setResultado(null);
    setErro(null);
  }

  if (resultado) {
    const analise = analisarQuiz(resultado.respostas);
    return (
      <div className="flex flex-col gap-8">
        <section className="flex flex-col items-start gap-6 md:flex-row md:items-center">
          <AnelPontuacao valor={analise.pontuacao} />
          <div className="flex flex-col gap-2">
            <p className="text-sm text-tinta/65">Resultado de hoje</p>
            <h2 className="font-serif text-3xl">{analise.classificacao}</h2>
            <p className="max-w-xl text-tinta/80">{analise.incentivo}</p>
          </div>
        </section>

        <section className="rounded-xl border border-linha p-5 text-sm text-tinta/80">
          <h3 className="mb-2 font-medium text-tinta">Como a pontuação é calculada</h3>
          <p>
            Cada pergunta vale até 3 pontos. Você somou {analise.pontos} de {PONTOS_MAXIMOS} pontos possíveis, o que dá{" "}
            {analise.pontuacao} de 100. A pontuação é apenas uma autoavaliação educativa sobre a organização financeira. Não é um score de crédito
            nem uma avaliação profissional.
          </p>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="flex flex-col gap-3">
            <h3 className="font-medium">Pontos fortes</h3>
            {analise.fortes.length === 0 ? (
              <p className="text-tinta/65">Nenhuma pergunta chegou ao nível máximo ainda. Cada melhoria conta.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {analise.fortes.map((f) => (
                  <li key={f} className="rounded-lg border-l-2 border-musgo bg-suave/50 px-4 py-2 text-sm">
                    {f}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="font-medium">Pontos que podem melhorar</h3>
            {analise.atencao.length === 0 ? (
              <p className="text-tinta/65">Nenhum ponto de atenção nesta rodada.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {analise.atencao.map((a) => (
                  <li key={a.tema} className="rounded-lg border border-linha p-4 text-sm">
                    <p className="font-medium">{a.tema}</p>
                    <p className="mt-1 text-tinta/75">{a.sugestao}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={refazer} className="rounded-lg border border-linha px-4 py-2 text-sm hover:bg-suave">
            Refazer questionário
          </button>
          <button type="button" onClick={onVoltarPainel} className="rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90">
            Voltar ao painel
          </button>
        </div>

        <HistoricoQuiz historico={historico} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-tinta/70">
            Pergunta {indice + 1} de {PERGUNTAS.length}
          </span>
          <span className="numero text-tinta/65">{respondidas} respondidas</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-suave" role="progressbar" aria-label="Progresso do questionário" aria-valuemin={0} aria-valuemax={PERGUNTAS.length} aria-valuenow={respondidas}>
          <div className="h-full rounded-full bg-musgo transition-[width] duration-500" style={{ width: `${(respondidas / PERGUNTAS.length) * 100}%` }} />
        </div>
      </div>

      <section key={pergunta.id} className="flex flex-col gap-5">
        <p className="text-sm text-tinta/60">{pergunta.tema}</p>
        <h2 className="font-serif text-2xl leading-snug">{pergunta.enunciado}</h2>
        <div role="radiogroup" aria-label={pergunta.enunciado} className="flex flex-col gap-2">
          {pergunta.opcoes.map((o, i) => {
            const ativa = escolha === i;
            return (
              <button
                key={o.texto}
                type="button"
                role="radio"
                aria-checked={ativa}
                onClick={() => escolher(i)}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${ativa ? "border-musgo bg-suave" : "border-linha hover:bg-suave/60"}`}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${ativa ? "border-musgo" : "border-linha"}`}>
                  {ativa && <span className="h-2.5 w-2.5 rounded-full bg-musgo" />}
                </span>
                <span>{o.texto}</span>
              </button>
            );
          })}
        </div>
      </section>

      {erro && (
        <p role="alert" className="text-sm text-alerta">
          {erro}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIndice((i) => Math.max(0, i - 1))}
          disabled={indice === 0}
          className="rounded-lg border border-linha px-4 py-2 text-sm hover:bg-suave disabled:opacity-40"
        >
          Voltar
        </button>
        {ultima ? (
          <button type="button" onClick={finalizar} className="rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90">
            Ver meu resultado
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIndice((i) => i + 1)}
            disabled={escolha === null}
            className="rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90 disabled:opacity-40"
          >
            Avançar
          </button>
        )}
      </div>

      <HistoricoQuiz historico={historico} />
    </div>
  );
}

function HistoricoQuiz({ historico }: { historico: ResultadoQuiz[] }) {
  if (historico.length === 0) {
    return <p className="text-sm text-tinta/60">Seus resultados anteriores aparecerão aqui depois que você concluir o questionário.</p>;
  }
  const cronologico = [...historico].reverse();
  return (
    <section className="flex flex-col gap-4 border-t border-linha pt-6">
      <h3 className="font-medium">Seus resultados anteriores</h3>
      {cronologico.length >= 2 && (
        <LinhaMensal
          pontos={cronologico.map((r) => ({ rotulo: formatarDataCurta(r.data), valor: r.pontuacao }))}
          minimo={0}
          maximo={100}
          sufixo=" pontos"
        />
      )}
      <ul className="divide-y divide-linha border-y border-linha text-sm">
        {historico.map((r) => (
          <li key={r.id} className="flex items-center justify-between py-3">
            <span className="text-tinta/70">{formatarDataCurta(r.data)}</span>
            <span className="numero font-medium">{r.pontuacao} de 100</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
