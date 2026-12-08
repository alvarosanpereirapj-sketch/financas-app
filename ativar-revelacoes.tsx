"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SELETOR = "main section, main article, main dl, main header, main ul > li";

/**
 * Anima a entrada de elementos quando eles aparecem na tela.
 *
 * Segurança: o conteúdo nunca é escondido por padrão. Se o JavaScript não rodar,
 * se o movimento estiver reduzido, ou se o observador falhar, a página continua
 * exibindo tudo normalmente. Conteúdo dentro de dialogos é ignorado.
 */
export function AtivarRevelacoes() {
  const caminho = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("entrar");
          observador.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );

    const observados = new WeakSet<Element>();
    const preparar = () => {
      document.querySelectorAll<HTMLElement>(SELETOR).forEach((el) => {
        if (observados.has(el) || el.closest("dialog")) return;
        observados.add(el);
        el.dataset.revelar = "";
        observador.observe(el);
      });
    };

    preparar();
    const mutacoes = new MutationObserver(preparar);
    mutacoes.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });

    return () => {
      mutacoes.disconnect();
      observador.disconnect();
    };
  }, [caminho]);

  return null;
}
