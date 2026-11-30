"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";

// Tudo dentro de (app) exige login. Sem sessão, volta para /login.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  // Enquanto a sessão carrega (ou redireciona) não mostra conteúdo protegido.
  if (status !== "authenticated") return <main className="min-h-dvh" aria-busy="true" />;

  return (
    <CartProvider>
      <div className="mx-auto min-h-dvh max-w-md bg-fundo pb-24 shadow-sm">{children}</div>
    </CartProvider>
  );
}
