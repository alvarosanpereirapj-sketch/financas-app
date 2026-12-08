"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SELETOR = "main section, main article, main dl, main header, main ul > li";

/**
 * Marca elementos da página para aparecerem ao entrar na área visível.
 * Ignora conteúdo dentro de dialogos (não visíveis até abrirem).
 * Sem JavaScript, ou com movimento reduzido, o conteúdo fica sempre visível.
 */
export function AtivarRevelacoes() {
  const caminho = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("anim-pronta");

    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visivel");
            observador.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );

    const preparar = () => {
      document.querySelectorAll<HTMLElement>(SELETOR).forEach((el) => {
        if (el.dataset.revelar !== undefined || el.closest("dialog")) return;
        el.dataset.revelar = "";
        observador.observe(el);
      });
    };

    preparar();
    // Conteúdo que chega depois (listas, cartões após salvar) também entra com animação
    const mutacoes = new MutationObserver(preparar);
    mutacoes.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });

    return () => {
      mutacoes.disconnect();
      observador.disconnect();
    };
  }, [caminho]);

  return null;
}
