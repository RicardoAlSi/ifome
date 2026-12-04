"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { homePathFor, isWrongArea } from "@/lib/perfil";

// Tudo dentro de (app) exige login. Sem sessão, volta para /login.
// Cada perfil de equipe (gestão, cantina, balcão) só acessa a própria área.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const wrongArea = status === "authenticated" && isWrongArea(user, pathname);

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (wrongArea) router.replace(homePathFor(user));
  }, [wrongArea, user, router]);

  // Enquanto a sessão carrega (ou redireciona) não mostra conteúdo protegido.
  if (status !== "authenticated" || wrongArea) return <main className="min-h-dvh" aria-busy="true" />;

  return (
    <CartProvider>
      <div className="mx-auto min-h-dvh max-w-md bg-fundo pb-24 shadow-sm">{children}</div>
    </CartProvider>
  );
}
