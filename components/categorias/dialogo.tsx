"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
}

export function Dialogo({ aberto, titulo, onFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (aberto && !el.open) el.showModal();
    if (!aberto && el.open) el.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => {
        // Clique fora do conteúdo (no fundo escurecido) fecha o diálogo
        if (e.target === e.currentTarget) onFechar();
      }}
      aria-labelledby="titulo-dialogo"
      className="m-auto max-h-[90dvh] w-[min(92vw,30rem)] overflow-y-auto rounded-2xl border border-linha bg-papel p-6 text-tinta backdrop:bg-tinta/25"
    >
      <h2 id="titulo-dialogo" className="mb-5 font-serif text-2xl">
        {titulo}
      </h2>
      {children}
    </dialog>
  );
}
