"use client";

import { ClipboardList, LogOut, Package, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";

const items = [
  { href: "/cantina", label: "Fila", Icon: ClipboardList },
  { href: "/cantina/estoque", label: "Estoque", Icon: Package },
  { href: "/cantina/produtos", label: "Produtos", Icon: Utensils },
] as const;

// Menu inferior do painel da cantina. O de cima (BottomNav) é só do aluno.
export function CantinaNav() {
  const pathname = usePathname();
  const { logout } = useAuth();
  return (
    <nav
      aria-label="Painel da cantina"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto flex h-16 max-w-md border-t border-borda bg-superficie"
    >
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href;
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
                active ? "bg-verde-claro text-ifma-verde-escuro" : "text-tinta-suave",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className={active ? "text-ifma-verde-escuro" : "text-tinta-suave"}>{label}</span>
          </Link>
        );
      })}
      {/* A cantina não tem tela de perfil, então a saída fica no próprio menu.
          Sem sessão, o layout (app) redireciona para /login. */}
      <button
        type="button"
        onClick={logout}
        aria-label="Sair da conta"
        className="flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-tinta-suave"
      >
        <span className="grid h-8 w-14 place-items-center rounded-full">
          <LogOut className="size-5" aria-hidden />
        </span>
        <span>Sair</span>
      </button>
    </nav>
  );
}
