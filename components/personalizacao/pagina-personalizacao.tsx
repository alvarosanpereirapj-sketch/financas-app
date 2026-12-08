"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  BASES,
  CAMADA_MAX,
  ESCALA_MAX,
  ESCALA_MIN,
  FAMILIA_FONTE_USUARIO,
  FONTES,
  PALETAS,
  PREFERENCIAS_PADRAO,
  ROTULO_PAPEL,
  clonarPreferencias,
  coresDaPaleta,
  normalizarHex,
  resolverTema,
  salvarPreferencias,
  type Ajuste,
  type Fundo,
  type Modo,
  type Paleta,
  type PapelCor,
  type Preferencias,
  type PosicaoX,
  type PosicaoY,
  type TipoFundo,
  type Tema,
} from "@/lib/personalizacao";
import {
  ACEITOS,
  ACEITOS_FONTE,
  analisarArquivo,
  analisarFonte,
  excluirMidia,
  salvarMidia,
  type TipoMidia,
} from "@/lib/midia";
import {
  usarEscuroDoSistema,
  usarFonteCarregada,
  usarMidiaFundo,
  usarPreferencias,
  usarReducaoMovimento,
} from "@/lib/use-personalizacao";
import { PreviaPersonalizacao } from "./previa-personalizacao";

interface NovoArquivo {
  file: File;
  tipo: TipoMidia;
  url: string;
}

const FAMILIA_RASCUNHO = "FonteDoUsuarioRascunho";

const PAPEIS: { id: PapelCor; descricao: string }[] = [
  { id: "principal", descricao: "Botões, links e itens selecionados" },
  { id: "secundaria", descricao: "Fundos de caixas e destaques suaves" },
  { id: "destaque", descricao: "Alertas, despesas e ações de exclusão" },
];

const MODOS: { id: Modo; rotulo: string }[] = [
  { id: "claro", rotulo: "Claro" },
  { id: "escuro", rotulo: "Escuro" },
  { id: "sistema", rotulo: "Seguir o sistema" },
];

const AJUSTES: { id: Ajuste; rotulo: string }[] = [
  { id: "preencher", rotulo: "Preencher a tela" },
  { id: "ajustar", rotulo: "Mostrar inteira" },
  { id: "repetir", rotulo: "Repetir em mosaico" },
  { id: "original", rotulo: "Tamanho original" },
];

const POSICOES_X: { id: PosicaoX; rotulo: string }[] = [
  { id: "esquerda", rotulo: "Esquerda" },
  { id: "centro", rotulo: "Centro" },
  { id: "direita", rotulo: "Direita" },
];

const POSICOES_Y: { id: PosicaoY; rotulo: string }[] = [
  { id: "topo", rotulo: "Topo" },
  { id: "centro", rotulo: "Centro" },
  { id: "base", rotulo: "Base" },
];

const campo = "rounded-lg border border-linha bg-papel px-3 py-2 text-sm text-tinta outline-none focus:border-musgo";
const botao =
  "rounded-lg border border-linha px-3.5 py-2 text-sm text-tinta hover:bg-suave disabled:cursor-not-allowed disabled:opacity-40";
const botaoPrincipal = "rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90";

function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5 border-t border-linha pt-8">
      <h2 id={id} className="font-serif text-2xl">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

export function PaginaPersonalizacao() {
  const salvo = usarPreferencias();
  const escuroSistema = usarEscuroDoSistema();
  const reduzirMovimento = usarReducaoMovimento();
  const urlSalvo = usarMidiaFundo(salvo.fundo.tipo !== "nenhum" ? salvo.fundo.arquivoId : null);

  const [rascunho, setRascunho] = useState<Preferencias>(() => clonarPreferencias(salvo));
  // Após o primeiro toque do usuário, o rascunho deixa de ser sobrescrito pelo valor salvo
  const [editado, setEditado] = useState(false);
  const [novo, setNovo] = useState<NovoArquivo | null>(null);
  const [removerFundo, setRemoverFundo] = useState(false);
  const [novaFonte, setNovaFonte] = useState<File | null>(null);
  const [removerFonte, setRemoverFonte] = useState(false);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const [erroFonte, setErroFonte] = useState<string | null>(null);
  const [erroPrevia, setErroPrevia] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [confirmarRestaurar, setConfirmarRestaurar] = useState(false);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const inputFonteRef = useRef<HTMLInputElement>(null);

  // Acompanha o valor salvo (inclusive o que chega após a hidratação) enquanto o usuário não editou nada
  useEffect(() => {
    if (!editado) setRascunho(clonarPreferencias(salvo));
  }, [salvo, editado]);

  // Libera a URL temporária do arquivo escolhido quando ele muda ou a página fecha
  useEffect(
    () => () => {
      if (novo) URL.revokeObjectURL(novo.url);
    },
    [novo]
  );

  // Carrega a fonte escolhida mas ainda não salva, para a prévia mostrar a fonte real
  const fontePendentePronta = usarFonteCarregada(novaFonte, FAMILIA_RASCUNHO);

  const temaReal = useMemo(() => resolverTema(rascunho, escuroSistema), [rascunho, escuroSistema]);
  const tema: Tema = useMemo(() => {
    if (!novaFonte || !fontePendentePronta) return temaReal;
    const familia = `"${FAMILIA_RASCUNHO}", system-ui, sans-serif`;
    return { ...temaReal, vars: { ...temaReal.vars, "--font-sans": familia, "--font-serif": familia } };
  }, [temaReal, novaFonte, fontePendentePronta]);

  const coresPedidas = coresDaPaleta(rascunho, tema.modo);
  const corTextoPadrao = BASES[tema.modo].tinta;
  const tipoPrevia: TipoFundo = novo ? novo.tipo : removerFundo ? "nenhum" : rascunho.fundo.tipo;
  const urlPrevia = novo ? novo.url : tipoPrevia !== "nenhum" ? urlSalvo : null;

  function alterar(fn: (r: Preferencias) => Preferencias) {
    setEditado(true);
    setRascunho(fn);
  }

  function atualizarFundo<K extends keyof Fundo>(chave: K, valor: Fundo[K]) {
    alterar((r) => ({ ...r, fundo: { ...r.fundo, [chave]: valor } }));
    setMensagem(null);
  }

  async function escolherArquivo(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;

    const resultado = await analisarArquivo(arquivo);
    if ("erro" in resultado) {
      setErroArquivo(resultado.erro);
      return;
    }

    setErroArquivo(null);
    setErroPrevia(null);
    setRemoverFundo(false);
    setMensagem(null);
    setNovo({ file: arquivo, tipo: resultado.tipo, url: URL.createObjectURL(arquivo) });
    alterar((r) => ({
      ...r,
      fundo: {
        ...r.fundo,
        tipo: resultado.tipo,
        // Vídeos não suportam repetição em mosaico
        ajuste: resultado.tipo === "video" && r.fundo.ajuste === "repetir" ? "preencher" : r.fundo.ajuste,
      },
    }));
  }

  function removerFundoEscolhido() {
    setNovo(null);
    setRemoverFundo(true);
    setErroArquivo(null);
    setErroPrevia(null);
    setMensagem(null);
    alterar((r) => ({ ...r, fundo: { ...r.fundo, tipo: "nenhum" } }));
  }

  async function escolherFonte(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;

    const resultado = await analisarFonte(arquivo);
    if ("erro" in resultado) {
      setErroFonte(resultado.erro);
      return;
    }

    setErroFonte(null);
    setRemoverFonte(false);
    setMensagem(null);
    setNovaFonte(arquivo);
    alterar((r) => ({ ...r, fonte: "personalizada", fonteArquivo: { id: "rascunho", nome: arquivo.name } }));
  }

  function removerFonteEscolhida() {
    setNovaFonte(null);
    setRemoverFonte(true);
    setErroFonte(null);
    setMensagem(null);
    alterar((r) => ({ ...r, fonte: r.fonte === "personalizada" ? "padrao" : r.fonte, fonteArquivo: null }));
  }

  async function salvar() {
    if (novo && erroPrevia) {
      setMensagem("O arquivo escolhido não pode ser exibido. Escolha outro.");
      return;
    }

    let fundo = rascunho.fundo;
    let fonte = rascunho.fonte;
    let fonteArquivo = rascunho.fonteArquivo;
    const anteriorFundo = salvo.fundo.arquivoId;
    const anteriorFonte = salvo.fonteArquivo?.id ?? null;

    if (novo) {
      const id = `fundo-${Date.now()}`;
      if (!(await salvarMidia(id, novo.file))) {
        setErroArquivo("Não foi possível guardar o arquivo neste navegador.");
        return;
      }
      fundo = { ...fundo, tipo: novo.tipo, arquivoId: id, nome: novo.file.name };
      if (anteriorFundo) await excluirMidia(anteriorFundo);
    } else if (removerFundo) {
      if (anteriorFundo) await excluirMidia(anteriorFundo);
      fundo = { ...fundo, tipo: "nenhum", arquivoId: null, nome: null };
    }

    if (novaFonte) {
      const id = `fonte-${Date.now()}`;
      if (!(await salvarMidia(id, novaFonte))) {
        setErroFonte("Não foi possível guardar a fonte neste navegador.");
        return;
      }
      fonteArquivo = { id, nome: novaFonte.name };
      if (anteriorFonte) await excluirMidia(anteriorFonte);
    } else if (removerFonte) {
      if (anteriorFonte) await excluirMidia(anteriorFonte);
      fonteArquivo = null;
      if (fonte === "personalizada") fonte = "padrao";
    }

    const prefs: Preferencias = { ...rascunho, fundo, fonte, fonteArquivo };
    if (!salvarPreferencias(prefs)) {
      setMensagem("Não foi possível salvar neste navegador.");
      return;
    }

    setNovo(null);
    setNovaFonte(null);
    setRemoverFundo(false);
    setRemoverFonte(false);
    setErroArquivo(null);
    setErroFonte(null);
    setErroPrevia(null);
    setTextos({});
    setEditado(false);
    setRascunho(clonarPreferencias(prefs));
    setMensagem("Personalização salva.");
  }

  function descartar() {
    setNovo(null);
    setNovaFonte(null);
    setRemoverFundo(false);
    setRemoverFonte(false);
    setErroArquivo(null);
    setErroFonte(null);
    setErroPrevia(null);
    setTextos({});
    setEditado(false);
    setRascunho(clonarPreferencias(salvo));
    setMensagem("Alterações descartadas.");
  }

  async function restaurar() {
    if (salvo.fundo.arquivoId) await excluirMidia(salvo.fundo.arquivoId);
    if (salvo.fonteArquivo) await excluirMidia(salvo.fonteArquivo.id);
    const padrao = clonarPreferencias(PREFERENCIAS_PADRAO);
    salvarPreferencias(padrao);
    setNovo(null);
    setNovaFonte(null);
    setRemoverFundo(false);
    setRemoverFonte(false);
    setErroArquivo(null);
    setErroFonte(null);
    setErroPrevia(null);
    setTextos({});
    setEditado(false);
    setRascunho(padrao);
    setConfirmarRestaurar(false);
    setMensagem("Configurações padrão restauradas.");
  }

  function escolherPaleta(paleta: Paleta) {
    alterar((r) => ({ ...r, paleta: paleta.id, modo: paleta.modoSugerido ?? r.modo, cores: {} }));
    setTextos({});
    setMensagem(null);
  }

  function alterarCor(papel: PapelCor, valor: string) {
    setTextos((t) => ({ ...t, [papel]: valor }));
    const hex = normalizarHex(valor);
    if (hex) alterar((r) => ({ ...r, cores: { ...r.cores, [papel]: hex } }));
    setMensagem(null);
  }

  function usarDaPaleta(papel: PapelCor) {
    setTextos((t) => {
      const n = { ...t };
      delete n[papel];
      return n;
    });
    alterar((r) => {
      const cores = { ...r.cores };
      delete cores[papel];
      return { ...r, cores };
    });
  }

  function alterarCorTexto(valor: string) {
    setTextos((t) => ({ ...t, texto: valor }));
    const hex = normalizarHex(valor);
    if (hex) alterar((r) => ({ ...r, corTexto: hex }));
    setMensagem(null);
  }

  function usarCorTextoPadrao() {
    setTextos((t) => {
      const n = { ...t };
      delete n.texto;
      return n;
    });
    alterar((r) => ({ ...r, corTexto: null }));
  }

  const familiaPrevia = novaFonte && fontePendentePronta ? `"${FAMILIA_RASCUNHO}", system-ui, sans-serif` : null;

  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="font-serif text-4xl leading-tight">Personalização</h1>
        <p className="mt-2 max-w-xl text-tinta/70">
          Escolha como o aplicativo se parece. As mudanças só passam a valer no aplicativo depois que você salvar.
        </p>
      </header>

      <p role="status" className="min-h-5 text-sm text-musgo">
        {mensagem}
      </p>

      {/* Plano de fundo */}
      <Secao id="fundo" titulo="Plano de fundo">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={botao} onClick={() => inputRef.current?.click()}>
            Escolher arquivo
          </button>
          <button type="button" className={botao} onClick={removerFundoEscolhido} disabled={tipoPrevia === "nenhum"}>
            Remover fundo
          </button>
          <input ref={inputRef} type="file" accept={ACEITOS} onChange={escolherArquivo} hidden />
        </div>
        <p className="text-sm text-tinta/60">
          Imagens JPG, JPEG, PNG ou WEBP até 10 MB. GIFs até 12 MB. Vídeos MP4 ou WEBM até 30 MB.
        </p>
        {erroArquivo && (
          <p role="alert" className="text-sm text-alerta">
            {erroArquivo}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-tinta/70">Ajuste</span>
            <select
              className={campo}
              value={rascunho.fundo.ajuste}
              onChange={(e) => atualizarFundo("ajuste", e.target.value as Ajuste)}
            >
              {AJUSTES.map((a) => (
                <option key={a.id} value={a.id} disabled={a.id === "repetir" && tipoPrevia === "video"}>
                  {a.rotulo}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-tinta/70">Posição horizontal</span>
            <select
              className={campo}
              value={rascunho.fundo.posicaoX}
              onChange={(e) => atualizarFundo("posicaoX", e.target.value as PosicaoX)}
            >
              {POSICOES_X.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.rotulo}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-tinta/70">Posição vertical</span>
            <select
              className={campo}
              value={rascunho.fundo.posicaoY}
              onChange={(e) => atualizarFundo("posicaoY", e.target.value as PosicaoY)}
            >
              {POSICOES_Y.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.rotulo}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-tinta/70">Escala: {rascunho.fundo.escala}%</span>
            <input
              type="range"
              min={ESCALA_MIN}
              max={ESCALA_MAX}
              step={5}
              value={rascunho.fundo.escala}
              onChange={(e) => atualizarFundo("escala", Number(e.target.value))}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <span className="text-tinta/70">Camada de leitura: {rascunho.fundo.camada}%</span>
            <span className="text-xs text-tinta/55">
              Um véu com a cor de fundo do app sobre a mídia. Quanto maior, mais fácil ler os textos.
            </span>
            <input
              type="range"
              min={0}
              max={CAMADA_MAX}
              step={5}
              value={rascunho.fundo.camada}
              onChange={(e) => atualizarFundo("camada", Number(e.target.value))}
            />
          </label>
        </div>
      </Secao>

      {/* Paletas */}
      <Secao id="paletas" titulo="Paletas de cores">
        <div role="group" aria-label="Modo" className="flex flex-wrap gap-2">
          {MODOS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={rascunho.modo === m.id}
              onClick={() => alterar((r) => ({ ...r, modo: m.id }))}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                rascunho.modo === m.id ? "border-musgo bg-suave font-medium text-musgo" : "border-linha text-tinta/75 hover:text-tinta"
              }`}
            >
              {m.rotulo}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {PALETAS.map((p) => {
            const ativa = rascunho.paleta === p.id;
            const cores = p.modoSugerido === "escuro" && p.coresEscuro ? p.coresEscuro : p.cores;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={ativa}
                onClick={() => escolherPaleta(p)}
                className={`flex flex-col gap-3 rounded-xl border p-3 text-left transition-colors ${
                  ativa ? "border-musgo bg-suave" : "border-linha hover:bg-suave/60"
                }`}
              >
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-5 w-5 rounded-full" style={{ backgroundColor: cores.principal }} />
                  <span className="h-5 w-5 rounded-full" style={{ backgroundColor: cores.secundaria }} />
                  <span className="h-5 w-5 rounded-full" style={{ backgroundColor: cores.destaque }} />
                </span>
                <span className="text-sm font-medium text-tinta">{p.nome}</span>
              </button>
            );
          })}
        </div>
      </Secao>

      {/* Cores personalizadas */}
      <Secao id="cores" titulo="Cores personalizadas">
        <p className="text-sm text-tinta/65">
          Escolha no seletor ou digite o código HEX. Sem cor personalizada, vale a da paleta escolhida.
        </p>

        <div className="flex flex-col gap-4">
          {PAPEIS.map((papel) => {
            const valorHex = normalizarHex(coresPedidas[papel.id]) ?? "#000000";
            const texto = textos[papel.id] ?? coresPedidas[papel.id];
            const invalido = textos[papel.id] !== undefined && !normalizarHex(textos[papel.id] ?? "");
            return (
              <div key={papel.id} className="flex flex-wrap items-center gap-3">
                <input
                  type="color"
                  value={valorHex}
                  onChange={(e) => alterarCor(papel.id, e.target.value)}
                  aria-label={`Seletor de ${ROTULO_PAPEL[papel.id]}`}
                  className="h-10 w-12 cursor-pointer rounded border border-linha bg-transparent p-0.5"
                />
                <label className="flex min-w-40 flex-col gap-1 text-sm">
                  <span className="capitalize">{ROTULO_PAPEL[papel.id]}</span>
                  <input
                    className={`${campo} numero w-32 uppercase`}
                    value={texto}
                    maxLength={7}
                    onChange={(e) => alterarCor(papel.id, e.target.value)}
                    aria-invalid={invalido}
                    aria-describedby={`ajuda-${papel.id}`}
                  />
                </label>
                <button type="button" className={botao} onClick={() => usarDaPaleta(papel.id)}>
                  Usar da paleta
                </button>
                <p id={`ajuda-${papel.id}`} className={`basis-full text-xs ${invalido ? "text-alerta" : "text-tinta/55"}`}>
                  {invalido ? "Use um código HEX, como #2F5D4A." : papel.descricao}
                </p>
              </div>
            );
          })}

          {/* Cor das letras */}
          <div className="flex flex-wrap items-center gap-3 border-t border-linha pt-4">
            <input
              type="color"
              value={normalizarHex(rascunho.corTexto ?? corTextoPadrao) ?? "#000000"}
              onChange={(e) => alterarCorTexto(e.target.value)}
              aria-label="Seletor da cor do texto"
              className="h-10 w-12 cursor-pointer rounded border border-linha bg-transparent p-0.5"
            />
            <label className="flex min-w-40 flex-col gap-1 text-sm">
              <span>Cor do texto</span>
              <input
                className={`${campo} numero w-32 uppercase`}
                value={textos.texto ?? rascunho.corTexto ?? corTextoPadrao}
                maxLength={7}
                onChange={(e) => alterarCorTexto(e.target.value)}
                aria-invalid={textos.texto !== undefined && !normalizarHex(textos.texto)}
                aria-describedby="ajuda-texto"
              />
            </label>
            <button type="button" className={botao} onClick={usarCorTextoPadrao} disabled={rascunho.corTexto === null}>
              Usar cor padrão
            </button>
            <p id="ajuda-texto" className="basis-full text-xs text-tinta/55">
              Vale para todos os textos do aplicativo. Títulos usam a mesma cor.
            </p>
          </div>
        </div>

        {tema.ajustes.length > 0 && (
          <p className="rounded-lg border border-linha p-3 text-sm text-tinta/80">
            Ajustamos {tema.ajustes.join(", ")} para manter a leitura no modo {tema.modo === "escuro" ? "escuro" : "claro"}.
          </p>
        )}
      </Secao>

      {/* Tipografia */}
      <Secao id="tipografia" titulo="Tipografia">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FONTES.map((f) => {
            const ativa = rascunho.fonte === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={ativa}
                onClick={() => alterar((r) => ({ ...r, fonte: f.id }))}
                className={`flex flex-col gap-1 rounded-xl border p-4 text-left transition-colors ${
                  ativa ? "border-musgo bg-suave" : "border-linha hover:bg-suave/60"
                }`}
              >
                <span className="text-xs text-tinta/60">{f.nome}</span>
                <span className="text-lg text-tinta" style={{ fontFamily: f.sans }}>
                  Saldo, despesas e metas
                </span>
              </button>
            );
          })}

          {rascunho.fonteArquivo && (
            <button
              type="button"
              aria-pressed={rascunho.fonte === "personalizada"}
              onClick={() => alterar((r) => ({ ...r, fonte: "personalizada" }))}
              className={`flex flex-col gap-1 rounded-xl border p-4 text-left transition-colors ${
                rascunho.fonte === "personalizada" ? "border-musgo bg-suave" : "border-linha hover:bg-suave/60"
              }`}
            >
              <span className="text-xs text-tinta/60">Sua fonte: {rascunho.fonteArquivo.nome}</span>
              <span
                className="text-lg text-tinta"
                style={{ fontFamily: familiaPrevia ?? `"${FAMILIA_FONTE_USUARIO}", system-ui, sans-serif` }}
              >
                Saldo, despesas e metas
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={botao} onClick={() => inputFonteRef.current?.click()}>
            Enviar fonte
          </button>
          {rascunho.fonteArquivo && (
            <button type="button" className={botao} onClick={removerFonteEscolhida}>
              Remover minha fonte
            </button>
          )}
          <input ref={inputFonteRef} type="file" accept={ACEITOS_FONTE} onChange={escolherFonte} hidden />
        </div>
        <p className="text-sm text-tinta/60">Fontes TTF, OTF, WOFF ou WOFF2 até 5 MB. Use apenas fontes que você tem direito de usar.</p>
        {erroFonte && (
          <p role="alert" className="text-sm text-alerta">
            {erroFonte}
          </p>
        )}
      </Secao>

      {/* Pré-visualização */}
      <Secao id="previa" titulo="Pré-visualização">
        <PreviaPersonalizacao
          tema={tema}
          tipo={tipoPrevia}
          url={urlPrevia}
          fundo={rascunho.fundo}
          reduzirMovimento={reduzirMovimento}
          onErro={() => setErroPrevia("Não foi possível exibir este arquivo. Tente outro.")}
        />
        {erroPrevia && (
          <p role="alert" className="text-sm text-alerta">
            {erroPrevia}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={botaoPrincipal} onClick={salvar}>
            Salvar alterações
          </button>
          <button type="button" className={botao} onClick={descartar}>
            Descartar
          </button>
        </div>
      </Secao>

      {/* Restaurar padrão */}
      <Secao id="restaurar" titulo="Restaurar padrão">
        <p className="text-sm text-tinta/70">
          Volta o aplicativo ao tema, às cores, à fonte e ao fundo originais. O fundo e a fonte enviados são apagados.
        </p>
        {confirmarRestaurar ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="rounded-lg bg-alerta px-4 py-2 text-sm font-medium text-papel hover:opacity-90"
              onClick={restaurar}
            >
              Confirmar restauração
            </button>
            <button type="button" className={botao} onClick={() => setConfirmarRestaurar(false)}>
              Cancelar
            </button>
          </div>
        ) : (
          <div>
            <button type="button" className={botao} onClick={() => setConfirmarRestaurar(true)}>
              Restaurar padrão
            </button>
          </div>
        )}
      </Secao>
    </div>
  );
}
