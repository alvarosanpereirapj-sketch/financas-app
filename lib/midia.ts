// Mídias de fundo ficam no IndexedDB, porque imagens, GIFs e vídeos são grandes
// demais para o localStorage. O localStorage guarda só a referência (arquivoId).

export type TipoMidia = "imagem" | "gif" | "video";
export type FormatoMidia = "jpeg" | "png" | "webp" | "gif" | "mp4" | "webm";

const MB = 1024 * 1024;

export const LIMITE_MB: Record<TipoMidia, number> = { imagem: 10, gif: 12, video: 30 };
const ROTULO_TIPO: Record<TipoMidia, string> = { imagem: "imagens", gif: "GIFs", video: "vídeos" };
const TIPO_DO_FORMATO: Record<FormatoMidia, TipoMidia> = {
  jpeg: "imagem",
  png: "imagem",
  webp: "imagem",
  gif: "gif",
  mp4: "video",
  webm: "video",
};
const EXTENSOES: Record<FormatoMidia, string[]> = {
  jpeg: ["jpg", "jpeg"],
  png: ["png"],
  webp: ["webp"],
  gif: ["gif"],
  mp4: ["mp4"],
  webm: ["webm"],
};

export const ACEITOS = ".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm";

/** Identifica o formato pelos primeiros bytes do arquivo, não pela extensão. */
export function detectarFormato(b: Uint8Array): FormatoMidia | null {
  const texto = (inicio: number, n: number) => String.fromCharCode(...Array.from(b.slice(inicio, inicio + n)));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && texto(1, 3) === "PNG") return "png";
  if (texto(0, 4) === "RIFF" && texto(8, 4) === "WEBP") return "webp";
  if (texto(0, 3) === "GIF") return "gif";
  if (texto(4, 4) === "ftyp") return "mp4";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  return null;
}

export type ResultadoValidacao = { tipo: TipoMidia } | { erro: string };

export function validarArquivo(nome: string, tamanho: number, cabecalho: Uint8Array): ResultadoValidacao {
  if (tamanho <= 0) return { erro: "O arquivo está vazio." };

  const extensao = nome.includes(".") ? (nome.split(".").pop() ?? "").toLowerCase() : "";
  const formato = detectarFormato(cabecalho);
  if (!formato) return { erro: "Formato não aceito. Use JPG, JPEG, PNG, WEBP, GIF, MP4 ou WEBM." };
  if (!EXTENSOES[formato].includes(extensao)) {
    return { erro: "A extensão não corresponde ao conteúdo do arquivo." };
  }

  const tipo = TIPO_DO_FORMATO[formato];
  if (tamanho > LIMITE_MB[tipo] * MB) {
    return { erro: `Arquivo muito grande. O limite para ${ROTULO_TIPO[tipo]} é ${LIMITE_MB[tipo]} MB.` };
  }
  return { tipo };
}

export async function analisarArquivo(arquivo: File): Promise<ResultadoValidacao> {
  const cabecalho = new Uint8Array(await arquivo.slice(0, 32).arrayBuffer());
  return validarArquivo(arquivo.name, arquivo.size, cabecalho);
}

// ---------- IndexedDB ----------

const NOME_BANCO = "financas-midia";
const LOJA = "arquivos";

function abrirBanco(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(NOME_BANCO, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(LOJA)) req.result.createObjectStore(LOJA);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function salvarMidia(id: string, arquivo: Blob): Promise<boolean> {
  const db = await abrirBanco();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(LOJA, "readwrite");
      tx.objectStore(LOJA).put(arquivo, id);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function lerMidia(id: string): Promise<Blob | null> {
  const db = await abrirBanco();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(LOJA, "readonly");
      const req = tx.objectStore(LOJA).get(id);
      req.onsuccess = () => {
        db.close();
        resolve(req.result instanceof Blob ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function excluirMidia(id: string): Promise<void> {
  const db = await abrirBanco();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(LOJA, "readwrite");
      tx.objectStore(LOJA).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

// ---------- Fontes enviadas pelo usuário ----------

export type FormatoFonte = "ttf" | "otf" | "woff" | "woff2";

export const ACEITOS_FONTE = ".ttf,.otf,.woff,.woff2";
export const LIMITE_FONTE_BYTES = 5 * MB;

const EXTENSAO_FONTE: Record<FormatoFonte, string> = { ttf: "ttf", otf: "otf", woff: "woff", woff2: "woff2" };

/** Identifica a fonte pela assinatura do arquivo (cabeçalho), não pela extensão. */
export function detectarFormatoFonte(b: Uint8Array): FormatoFonte | null {
  const texto = (inicio: number, n: number) => String.fromCharCode(...Array.from(b.slice(inicio, inicio + n)));
  if (texto(0, 4) === "wOF2") return "woff2";
  if (texto(0, 4) === "wOFF") return "woff";
  if (texto(0, 4) === "OTTO") return "otf";
  if ((b[0] === 0x00 && b[1] === 0x01 && b[2] === 0x00 && b[3] === 0x00) || texto(0, 4) === "true") return "ttf";
  return null;
}

export function validarFonte(nome: string, tamanho: number, cabecalho: Uint8Array): { formato: FormatoFonte } | { erro: string } {
  if (tamanho <= 0) return { erro: "O arquivo de fonte está vazio." };
  const extensao = nome.includes(".") ? (nome.split(".").pop() ?? "").toLowerCase() : "";
  const formato = detectarFormatoFonte(cabecalho);
  if (!formato) return { erro: "Formato de fonte não aceito. Use TTF, OTF, WOFF ou WOFF2." };
  if (EXTENSAO_FONTE[formato] !== extensao) return { erro: "A extensão não corresponde ao conteúdo da fonte." };
  if (tamanho > LIMITE_FONTE_BYTES) return { erro: "Fonte muito grande. O limite é 5 MB." };
  return { formato };
}

export async function analisarFonte(arquivo: File): Promise<{ formato: FormatoFonte } | { erro: string }> {
  const cabecalho = new Uint8Array(await arquivo.slice(0, 8).arrayBuffer());
  return validarFonte(arquivo.name, arquivo.size, cabecalho);
}
