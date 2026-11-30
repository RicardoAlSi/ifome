import { cn } from "@/lib/cn";

type StickyActionProps = {
  children: React.ReactNode;
  /** true quando há o menu inferior (ex.: barra "Ver carrinho" no cardápio). */
  aboveNav?: boolean;
};

// Botão principal fixo no rodapé da tela (Adicionar, Escolher horário, Confirmar pedido…).
export function StickyAction({ children, aboveNav = false }: StickyActionProps) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 z-10 mx-auto max-w-md px-4 pb-4",
        aboveNav ? "bottom-16" : "bottom-0",
      )}
    >
      {children}
    </div>
  );
}
