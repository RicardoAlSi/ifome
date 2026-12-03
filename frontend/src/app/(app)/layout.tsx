"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { homePathFor, isCantina, isGestao } from "@/lib/perfil";

// Tudo dentro de (app) exige login. Sem sessão, volta para /login.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    const gestaoArea = pathname.startsWith("/gestao");
    const cantinaArea = pathname.startsWith("/cantina");
    if (isGestao(user) && !gestaoArea) router.replace("/gestao");
    if (isCantina(user) && !cantinaArea) router.replace("/cantina");
    if (!isGestao(user) && !isCantina(user) && (gestaoArea || cantinaArea)) router.replace(homePathFor(user));
  }, [status, user, pathname, router]);

  // Enquanto a sessão carrega (ou redireciona) não mostra conteúdo protegido.
  if (status !== "authenticated") return <main className="min-h-dvh" aria-busy="true" />;
  const gestaoArea = pathname.startsWith("/gestao");
  const cantinaArea = pathname.startsWith("/cantina");
  const wrongArea =
    (isGestao(user) && !gestaoArea) ||
    (isCantina(user) && !cantinaArea) ||
    (!isGestao(user) && !isCantina(user) && (gestaoArea || cantinaArea));
  if (wrongArea) {
    return <main className="min-h-dvh" aria-busy="true" />;
  }

  return (
    <CartProvider>
      <div className="mx-auto min-h-dvh max-w-md bg-fundo pb-24 shadow-sm">{children}</div>
    </CartProvider>
  );
}
