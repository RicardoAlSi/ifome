"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { homePathFor } from "@/lib/perfil";

// Raiz do app: decide para onde mandar assim que a sessão é conhecida.
export default function Home() {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace(homePathFor(user));
    if (status === "anonymous") router.replace("/login");
  }, [status, user, router]);

  return <main className="min-h-dvh" aria-busy="true" />;
}
