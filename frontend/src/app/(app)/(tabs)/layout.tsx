import { BottomNav } from "@/components/BottomNav";

// Telas das três abas (Cardápio, Pedidos, Perfil) têm o menu inferior.
// Detalhe, carrinho, horário e revisão ficam fora deste grupo, sem menu.
export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <BottomNav />
    </>
  );
}
