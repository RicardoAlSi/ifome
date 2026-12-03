"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type PageHeaderProps = {
  title: string;
  /** Mostra "‹ Voltar" (telas internas: detalhe, carrinho, horário, revisão). */
  back?: boolean;
  /** Linha de apoio abaixo do título (ex.: "Cantina do IFMA · aberta até 21h"). */
  subtitle?: string;
  /** Ação alinhada à direita do título (ex.: atualizar a fila). */
  action?: React.ReactNode;
};

export function PageHeader({ title, back = false, subtitle, action }: PageHeaderProps) {
  const router = useRouter();
  return (
    <header className="px-4 pt-5 pb-3">
      <div className="flex items-center gap-3">
        {back && (
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center text-sm font-medium text-ifma-azul"
          >
            <ChevronLeft className="size-4" aria-hidden />
            Voltar
          </button>
        )}
        <h1 className="flex-1 text-2xl font-bold leading-tight">{title}</h1>
        {action}
      </div>
      {subtitle && <p className="mt-1 text-xs text-tinta-suave">{subtitle}</p>}
    </header>
  );
}
