"use client";

import { ShoppingBag, User, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const items = [
  { href: "/cardapio", label: "Cardápio", Icon: Utensils },
  { href: "/pedidos", label: "Pedidos", Icon: ShoppingBag },
  { href: "/perfil", label: "Perfil", Icon: User },
] as const;

// Menu inferior das três abas principais.
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto flex h-16 max-w-md border-t border-borda bg-superficie"
    >
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold"
          >
            <span
              className={cn(
                "grid h-8 w-14 place-items-center rounded-full",
                active ? "bg-azul-claro text-ifma-azul" : "text-tinta-suave",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className={active ? "text-ifma-azul" : "text-tinta-suave"}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
