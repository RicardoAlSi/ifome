"use client";

import { ShoppingBag, Utensils } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

// Provisório até a Fase 3 (GET /pedidos/meus ainda responde 501): mostra o estado vazio do protótipo.
export default function PedidosPage() {
  return (
    <>
      <PageHeader title="Meus pedidos" />
      <EmptyState
        icon={<ShoppingBag />}
        title="Você ainda não fez pedidos"
        description="Seus pedidos aparecem aqui depois da primeira compra."
        action={
          <Link
            href="/cardapio"
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-acao px-5 font-semibold text-white"
          >
            <Utensils className="size-5" aria-hidden />
            Ver cardápio
          </Link>
        }
      />
    </>
  );
}
