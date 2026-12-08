import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Sans, Inter, Roboto, Poppins, Nunito, Montserrat, Open_Sans, Lato } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { ProvedorPersonalizacao } from "@/components/personalizacao/provedor-personalizacao";

// Todas as fontes ficam disponíveis como variáveis CSS. A escolhida no app é aplicada pelo provedor.
// preload: false evita baixar as nove fontes em toda página.
const serif = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", preload: false });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap", preload: false });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap", preload: false });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-roboto", display: "swap", preload: false });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap", preload: false });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-nunito", display: "swap", preload: false });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-montserrat", display: "swap", preload: false });
const openSans = Open_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-open-sans", display: "swap", preload: false });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-lato", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Controle financeiro",
  description: "Acompanhe entradas, despesas e metas com clareza.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Antes da primeira pintura, aplica o modo salvo (evita piscar a tela).
// As cores e a fonte são aplicadas logo depois pelo ProvedorPersonalizacao.
const temaInicial = `
(function () {
  try {
    var p = JSON.parse(localStorage.getItem("financas.personalizacao") || "null");
    var escuro = p && p.modo && p.modo !== "sistema"
      ? p.modo === "escuro"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (escuro) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const variaveis = [serif, plex, inter, roboto, poppins, nunito, montserrat, openSans, lato]
    .map((f) => f.variable)
    .join(" ");

  return (
    <html lang="pt-BR" className={variaveis} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body className="min-h-dvh md:flex">
        <ProvedorPersonalizacao />
        <Sidebar />
        <main className="flex-1 px-5 pb-28 pt-8 md:px-10 md:pb-12 md:pt-12">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>
      </body>
    </html>
  );
}
