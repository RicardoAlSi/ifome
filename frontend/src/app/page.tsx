"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

// Raiz do app: decide para onde mandar assim que a sessão é conhecida.
export default function Home() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace("/cardapio");
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  return <main className="min-h-dvh" aria-busy="true" />;
}
