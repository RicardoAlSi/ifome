import { CantinaNav } from "@/components/cantina/CantinaNav";

// Painel operacional da cantina: fila de pedidos e estoque, com menu próprio.
export default function CantinaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <CantinaNav />
    </>
  );
}
