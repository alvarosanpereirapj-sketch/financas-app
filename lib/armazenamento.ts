// Camada única de persistência do app. Hoje usa o localStorage do navegador.
// Na etapa 2 esta mesma interface passa a usar o Supabase, por conta do usuário.

const PREFIXO = "financas.";
const ouvintes = new Set<() => void>();

export function lerTexto(chave: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(PREFIXO + chave);
  } catch {
    return null;
  }
}

/** Grava e avisa as telas assinadas. Retorna false se o navegador bloquear o armazenamento. */
export function gravarTexto(chave: string, valor: string): boolean {
  try {
    window.localStorage.setItem(PREFIXO + chave, valor);
  } catch {
    return false;
  }
  ouvintes.forEach((avisar) => avisar());
  return true;
}

/** Assina mudanças, nesta aba e em outras abas abertas. Retorna a função para cancelar. */
export function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar);
  const aoMudarOutraAba = (e: StorageEvent) => {
    if (e.key?.startsWith(PREFIXO)) avisar();
  };
  window.addEventListener("storage", aoMudarOutraAba);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener("storage", aoMudarOutraAba);
  };
}
