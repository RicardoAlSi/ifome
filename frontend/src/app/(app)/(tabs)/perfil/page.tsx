"use client";

import { User } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { usePreferences, type Theme } from "@/lib/preferences";

const themes: Array<{ value: Theme; label: string }> = [
  { value: "claro", label: "Claro" },
  { value: "escuro", label: "Escuro" },
];

export default function PerfilPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { theme, setTheme, notifications, setNotifications } = usePreferences();

  return (
    <>
      <PageHeader title="Perfil" />

      <div className="flex flex-col gap-3 px-4">
        <Card className="flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-full bg-verde-claro text-ifma-verde-escuro">
            <User className="size-7" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold">{user?.nome}</p>
            {user?.matricula && <p className="font-mono text-sm text-tinta-suave">Matrícula {user.matricula}</p>}
            {user?.curso && <p className="text-sm text-tinta-suave">{user.curso}</p>}
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">Preferências</h2>

          <div role="radiogroup" aria-label="Tema" className="flex flex-col gap-2">
            <span>Tema</span>
            <div className="flex gap-2">
              {themes.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={theme === value}
                  onClick={() => setTheme(value)}
                  className={cn(
                    "h-11 rounded-full border px-5 text-sm font-semibold",
                    theme === value ? "border-2 border-ifma-azul bg-azul-claro text-ifma-azul" : "border-tinta-suave/60",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p id="notificacoes-label">Notificações</p>
              <p className="text-sm text-tinta-suave">Avisar quando o pedido ficar pronto.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notifications}
              aria-labelledby="notificacoes-label"
              onClick={() => setNotifications(!notifications)}
              className={cn(
                "relative h-8 w-14 shrink-0 rounded-full transition-colors",
                notifications ? "bg-acao" : "bg-tinta-suave/40",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 size-6 rounded-full bg-white transition-all",
                  notifications ? "left-7" : "left-1",
                )}
              />
            </button>
          </div>
        </Card>

        <p className="text-xs text-tinta-suave">
          Seus dados vêm do SUAP: nome, matrícula e curso. Usamos só para identificar seus pedidos.
        </p>

        <Button
          variant="secondary"
          onClick={() => {
            logout();
            router.replace("/login");
          }}
        >
          Sair da conta
        </Button>
      </div>
    </>
  );
}
