import { AtivarRevelacoes } from "@/components/animacoes/ativar-revelacoes";

// O template remonta a cada navegação, então a transição de página acontece sempre.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="animar-pagina">
      <AtivarRevelacoes />
      {children}
    </div>
  );
}
