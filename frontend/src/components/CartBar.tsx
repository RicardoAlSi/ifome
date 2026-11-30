"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { StickyAction } from "./StickyAction";

// Barra "Ver carrinho · 3 itens · R$ 11,00" que aparece no cardápio quando há itens.
export function CartBar() {
  const { count, total } = useCart();
  if (count === 0) return null;
  return (
    <StickyAction aboveNav>
      <Link
        href="/carrinho"
        className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-acao px-5 text-base font-semibold text-white shadow-lg hover:brightness-90"
      >
        <ShoppingBag className="size-5" aria-hidden />
        Ver carrinho · {count} {count === 1 ? "item" : "itens"} · {formatMoney(total)}
      </Link>
    </StickyAction>
  );
}
