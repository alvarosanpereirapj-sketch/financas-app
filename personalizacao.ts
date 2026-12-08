import { gravarTexto } from "./armazenamento";

export type Modo = "claro" | "escuro" | "sistema";
export type ModoEfetivo = "claro" | "escuro";
export type PaletaId =
  | "padrao"
  | "roxo"
  | "azul"
  | "vermelho"
  | "verde"
  | "rosa"
  | "laranja"
  | "ciano"
  | "monocromatico"
  | "dark"
  | "light";
export type FonteId = "padrao" | "inter" | "roboto" | "poppins" | "nunito" | "montserrat" | "open-sans" | "lato" | "personalizada";
export type TipoFundo = "nenhum" | "imagem" | "gif" | "video";
export type Ajuste = "preencher" | "ajustar" | "repetir" | "original";
export type PosicaoX = "esquerda" | "centro" | "direita";
export type PosicaoY = "topo" | "centro" | "base";
export type PapelCor = "principal" | "secundaria" | "destaque";
export type Cores3 = Record<PapelCor, string>;

export interface Fundo {
  tipo: TipoFundo;
  arquivoId: string | null;
  nome: string | null;
  ajuste: Ajuste;
  posicaoX: PosicaoX;
  posicaoY: PosicaoY;
  /** Porcentagem: 50 a 200. */
  escala: number;
  /** Porcentagem da camada de leitura sobre o fundo: 0 a 90. */
  camada: number;
}

export interface Preferencias {
  modo: Modo;
  paleta: PaletaId;
  cores: Partial<Cores3>;
  fonte: FonteId;
  /** Cor das letras. null = cor padrão do modo. */
  corTexto: string | null;
  /** Fonte enviada pelo usuário, guardada no IndexedDB. */
  fonteArquivo: { id: string; nome: string } | null;
  fundo: Fundo;
}

export interface Tema {
  modo: ModoEfetivo;
  /** Cores efetivas, já ajustadas para manter a leitura. */
  cores: Cores3;
  base: { papel: string; tinta: string };
  /** Nomes das cores que precisaram de ajuste para manter o contraste. */
  ajustes: string[];
  /** Variáveis CSS prontas para aplicar no documento ou em uma prévia. */
  vars: Record<string, string>;
}

export const CHAVE_PREFERENCIAS = "personalizacao";
export const CONTRASTE_MINIMO = 4.5;
export const ESCALA_MIN = 50;
export const ESCALA_MAX = 200;
export const CAMADA_MAX = 90;
export const FAMILIA_FONTE_USUARIO = "FonteDoUsuario";

export const PREFERENCIAS_PADRAO: Preferencias = {
  modo: "sistema",
  paleta: "padrao",
  cores: {},
  fonte: "padrao",
  corTexto: null,
  fonteArquivo: null,
  fundo: {
    tipo: "nenhum",
    arquivoId: null,
    nome: null,
    ajuste: "preencher",
    posicaoX: "centro",
    posicaoY: "centro",
    escala: 100,
    camada: 55,
  },
};

export const BASES: Record<ModoEfetivo, { papel: string; tinta: string; linha: string }> = {
  claro: { papel: "#F3F2EC", tinta: "#17201C", linha: "#D6D4CA" },
  escuro: { papel: "#141916", tinta: "#E8ECE6", linha: "#343E38" },
};

export interface Paleta {
  id: PaletaId;
  nome: string;
  modoSugerido?: ModoEfetivo;
  cores: Cores3;
  coresEscuro?: Cores3;
}

const PADRAO_CLARO: Cores3 = { principal: "#2F5D4A", secundaria: "#DDE5DC", destaque: "#A64820" };
const PADRAO_ESCURO: Cores3 = { principal: "#7CB298", secundaria: "#26342D", destaque: "#E28C64" };

export const PALETAS: Paleta[] = [
  { id: "padrao", nome: "Padrão", cores: PADRAO_CLARO, coresEscuro: PADRAO_ESCURO },
  { id: "roxo", nome: "Roxo", cores: { principal: "#6B4E8C", secundaria: "#E9E1F2", destaque: "#9B3D7A" } },
  { id: "azul", nome: "Azul", cores: { principal: "#2F5F8F", secundaria: "#DCE8F4", destaque: "#B4532A" } },
  { id: "vermelho", nome: "Vermelho", cores: { principal: "#A8322D", secundaria: "#F5DCD9", destaque: "#8A6D1F" } },
  { id: "verde", nome: "Verde", cores: { principal: "#2E7D4F", secundaria: "#DCEFE3", destaque: "#B4532A" } },
  { id: "rosa", nome: "Rosa", cores: { principal: "#B83A72", secundaria: "#F8DDE8", destaque: "#6B4E8C" } },
  { id: "laranja", nome: "Laranja", cores: { principal: "#B85C12", secundaria: "#F7E3D0", destaque: "#2F5D4A" } },
  { id: "ciano", nome: "Ciano", cores: { principal: "#0E7490", secundaria: "#D6F1F7", destaque: "#B4532A" } },
  { id: "monocromatico", nome: "Monocromático", cores: { principal: "#3F4448", secundaria: "#E4E6E8", destaque: "#5C6B73" } },
  { id: "dark", nome: "Dark", modoSugerido: "escuro", cores: PADRAO_ESCURO },
  { id: "light", nome: "Light", modoSugerido: "claro", cores: { principal: "#3A4A55", secundaria: "#ECEDEF", destaque: "#B4532A" } },
];

const PLEX = "var(--font-plex), system-ui, sans-serif";
const FRAUNCES = "var(--font-fraunces), Georgia, serif";

export const FONTES: { id: FonteId; nome: string; sans: string; serif: string }[] = [
  { id: "padrao", nome: "IBM Plex Sans (padrão)", sans: PLEX, serif: FRAUNCES },
  { id: "inter", nome: "Inter", sans: "var(--font-inter), system-ui, sans-serif", serif: "var(--font-inter), system-ui, sans-serif" },
  { id: "roboto", nome: "Roboto", sans: "var(--font-roboto), system-ui, sans-serif", serif: "var(--font-roboto), system-ui, sans-serif" },
  { id: "poppins", nome: "Poppins", sans: "var(--font-poppins), system-ui, sans-serif", serif: "var(--font-poppins), system-ui, sans-serif" },
  { id: "nunito", nome: "Nunito", sans: "var(--font-nunito), system-ui, sans-serif", serif: "var(--font-nunito), system-ui, sans-serif" },
  { id: "montserrat", nome: "Montserrat", sans: "var(--font-montserrat), system-ui, sans-serif", serif: "var(--font-montserrat), system-ui, sans-serif" },
  { id: "open-sans", nome: "Open Sans", sans: "var(--font-open-sans), system-ui, sans-serif", serif: "var(--font-open-sans), system-ui, sans-serif" },
  { id: "lato", nome: "Lato", sans: "var(--font-lato), system-ui, sans-serif", serif: "var(--font-lato), system-ui, sans-serif" },
];

export const ROTULO_PAPEL: Record<PapelCor, string> = {
  principal: "cor principal",
  secundaria: "cor secundária",
  destaque: "cor de destaque",
};

// ---------- Cores ----------

/** Aceita "#abc" ou "#aabbcc" (com ou sem #). Retorna "#aabbcc" em minúsculas ou null. */
export function normalizarHex(texto: string): string | null {
  const t = texto.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(t)) {
    return "#" + t.split("").map((c) => c + c).join("").toLowerCase();
  }
  if (/^[0-9a-f]{6}$/i.test(t)) return "#" + t.toLowerCase();
  return null;
}

function hexParaRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbParaHex([r, g, b]: [number, number, number]): string {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

/** "#F3F2EC" -> "243 242 236", o formato que o Tailwind usa com rgb(var(--x) / alpha). */
export function triplo(hex: string): string {
  return hexParaRgb(hex).join(" ");
}

function canal(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function luminancia(hex: string): number {
  const [r, g, b] = hexParaRgb(hex);
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** Razão de contraste WCAG entre duas cores (1 a 21). */
export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  const [claro, escuro] = la > lb ? [la, lb] : [lb, la];
  return (claro + 0.05) / (escuro + 0.05);
}

function hexParaHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexParaRgb(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslParaHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const canalHsl = (n: number) => {
    const k = (n + h * 12) % 12;
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(Math.min(1, Math.max(0, v)) * 255);
  };
  return rgbParaHex([canalHsl(0), canalHsl(8), canalHsl(4)]);
}

/**
 * Clareia (passo +1) ou escurece (passo -1) a cor, em pequenos degraus,
 * até ela ter contraste mínimo com todos os fundos informados.
 * Se a cor já estiver adequada, ela é devolvida sem alteração.
 */
export function ajustarCor(cor: string, fundos: string[], passo: 1 | -1): string {
  const [h, s, lInicial] = hexParaHsl(cor);
  let l = lInicial;
  let atual = cor;
  for (let i = 0; i < 100 && fundos.some((f) => contraste(atual, f) < CONTRASTE_MINIMO); i++) {
    l = Math.min(1, Math.max(0, l + passo * 0.01));
    atual = hslParaHex(h, s, l);
  }
  return atual;
}

// ---------- Resolução do tema ----------

/** Cores pedidas pelo usuário (personalizadas ou da paleta), antes de qualquer ajuste de contraste. */
export function coresDaPaleta(p: Preferencias, modo: ModoEfetivo): Cores3 {
  const paleta = PALETAS.find((x) => x.id === p.paleta) ?? PALETAS[0];
  const origem = modo === "escuro" && paleta.coresEscuro ? paleta.coresEscuro : paleta.cores;
  return {
    principal: p.cores.principal ?? origem.principal,
    secundaria: p.cores.secundaria ?? origem.secundaria,
    destaque: p.cores.destaque ?? origem.destaque,
  };
}

/**
 * Transforma as preferências em variáveis CSS. Garante que texto e botões
 * tenham contraste suficiente em qualquer combinação escolhida.
 */
export function resolverTema(p: Preferencias, escuroSistema: boolean): Tema {
  const modo: ModoEfetivo = p.modo === "sistema" ? (escuroSistema ? "escuro" : "claro") : p.modo;
  const base = BASES[modo];
  const pedidas = coresDaPaleta(p, modo);

  // Ordem: o texto é ajustado contra o papel; depois a cor secundária é ajustada contra o texto já definido.
  const tintaPedida = p.corTexto ?? base.tinta;
  const tinta = ajustarCor(tintaPedida, [base.papel], modo === "claro" ? -1 : 1);
  const secundaria = ajustarCor(pedidas.secundaria, [tinta], modo === "claro" ? 1 : -1);
  const principal = ajustarCor(pedidas.principal, [base.papel, secundaria], modo === "claro" ? -1 : 1);
  const destaque = ajustarCor(pedidas.destaque, [base.papel], modo === "claro" ? -1 : 1);
  const cores: Cores3 = { principal, secundaria, destaque };

  const ajustes = (Object.keys(cores) as PapelCor[])
    .filter((k) => cores[k] !== pedidas[k])
    .map((k) => ROTULO_PAPEL[k]);
  if (tinta !== tintaPedida) ajustes.unshift("cor do texto");

  const personalizada = p.fonte === "personalizada" && p.fonteArquivo !== null;
  const fonte = FONTES.find((f) => f.id === p.fonte) ?? FONTES[0];
  const familiaUsuario = `"${FAMILIA_FONTE_USUARIO}", system-ui, sans-serif`;

  return {
    modo,
    cores,
    base: { papel: base.papel, tinta },
    ajustes,
    vars: {
      "--papel": triplo(base.papel),
      "--tinta": triplo(tinta),
      "--musgo": triplo(principal),
      "--suave": triplo(secundaria),
      "--alerta": triplo(destaque),
      "--linha": triplo(base.linha),
      "--font-sans": personalizada ? familiaUsuario : fonte.sans,
      "--font-serif": personalizada ? familiaUsuario : fonte.serif,
    },
  };
}

/** Aplica as variáveis no documento inteiro e sincroniza a classe "dark" usada pelo restante do app. */
export function aplicarTema(tema: Tema): void {
  if (typeof document === "undefined") return;
  const raiz = document.documentElement;
  Object.entries(tema.vars).forEach(([nome, valor]) => raiz.style.setProperty(nome, valor));
  raiz.classList.toggle("dark", tema.modo === "escuro");
}

// ---------- Armazenamento ----------

const MODOS: Modo[] = ["claro", "escuro", "sistema"];
const TIPOS_FUNDO: TipoFundo[] = ["nenhum", "imagem", "gif", "video"];
const AJUSTES: Ajuste[] = ["preencher", "ajustar", "repetir", "original"];
const POS_X: PosicaoX[] = ["esquerda", "centro", "direita"];
const POS_Y: PosicaoY[] = ["topo", "centro", "base"];
const PAPEIS: PapelCor[] = ["principal", "secundaria", "destaque"];

function numeroNoIntervalo(valor: unknown, min: number, max: number, padrao: number): number {
  const n = Number(valor);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : padrao;
}

export function clonarPreferencias(p: Preferencias): Preferencias {
  return JSON.parse(JSON.stringify(p));
}

/** Lê o armazenamento e devolve preferências válidas. Dados corrompidos ou inválidos viram o padrão de cada campo. */
export function interpretarPreferencias(raw: string | null): Preferencias {
  if (!raw) return clonarPreferencias(PREFERENCIAS_PADRAO);

  let d: any;
  try {
    d = JSON.parse(raw);
  } catch {
    return clonarPreferencias(PREFERENCIAS_PADRAO);
  }
  if (!d || typeof d !== "object") return clonarPreferencias(PREFERENCIAS_PADRAO);

  const f = d.fundo && typeof d.fundo === "object" ? d.fundo : {};
  const arquivoId = typeof f.arquivoId === "string" && f.arquivoId.length > 0 ? f.arquivoId : null;
  const tipo: TipoFundo = arquivoId && TIPOS_FUNDO.includes(f.tipo) && f.tipo !== "nenhum" ? f.tipo : "nenhum";

  const cores: Partial<Cores3> = {};
  PAPEIS.forEach((k) => {
    const hex = normalizarHex(String(d.cores?.[k] ?? ""));
    if (hex) cores[k] = hex;
  });

  const corTextoHex = normalizarHex(String(d.corTexto ?? ""));
  const fonteArquivo =
    d.fonteArquivo && typeof d.fonteArquivo.id === "string" && d.fonteArquivo.id
      ? {
          id: d.fonteArquivo.id as string,
          nome: typeof d.fonteArquivo.nome === "string" ? d.fonteArquivo.nome.slice(0, 120) : "fonte",
        }
      : null;
  const fonteEscolhida: FonteId =
    d.fonte === "personalizada"
      ? fonteArquivo
        ? "personalizada"
        : "padrao"
      : FONTES.some((x) => x.id === d.fonte)
        ? (d.fonte as FonteId)
        : "padrao";

  return {
    modo: MODOS.includes(d.modo) ? d.modo : "sistema",
    paleta: PALETAS.some((p) => p.id === d.paleta) ? d.paleta : "padrao",
    cores,
    fonte: fonteEscolhida,
    corTexto: corTextoHex,
    fonteArquivo,
    fundo: {
      tipo,
      arquivoId: tipo === "nenhum" ? null : arquivoId,
      nome: typeof f.nome === "string" ? f.nome.slice(0, 120) : null,
      ajuste: AJUSTES.includes(f.ajuste) ? f.ajuste : "preencher",
      posicaoX: POS_X.includes(f.posicaoX) ? f.posicaoX : "centro",
      posicaoY: POS_Y.includes(f.posicaoY) ? f.posicaoY : "centro",
      escala: numeroNoIntervalo(f.escala, ESCALA_MIN, ESCALA_MAX, 100),
      camada: numeroNoIntervalo(f.camada, 0, CAMADA_MAX, 55),
    },
  };
}

export function salvarPreferencias(p: Preferencias): boolean {
  return gravarTexto(CHAVE_PREFERENCIAS, JSON.stringify(p));
}
