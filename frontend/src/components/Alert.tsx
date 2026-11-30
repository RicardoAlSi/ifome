import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "error" | "warning" | "success" | "info";

const tones: Record<Tone, { box: string; title: string; Icon: typeof Info }> = {
  error: { box: "bg-vermelho-claro", title: "text-ifma-vermelho", Icon: AlertTriangle },
  warning: { box: "bg-amarelo-claro", title: "text-amarelo-texto", Icon: AlertTriangle },
  success: { box: "bg-verde-claro", title: "text-ifma-verde-escuro", Icon: CheckCircle2 },
  info: { box: "bg-azul-claro", title: "text-ifma-azul", Icon: Info },
};

type AlertProps = {
  tone?: Tone;
  title: string;
  children?: React.ReactNode;
  className?: string;
};

// Aviso em caixa colorida (erro de login, "horário lotou", "Restam 4 unidades"…).
export function Alert({ tone = "info", title, children, className }: AlertProps) {
  const { box, title: titleColor, Icon } = tones[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-2xl p-4", box, className)}>
      <Icon className={cn("mt-0.5 size-6 shrink-0", titleColor)} aria-hidden />
      <div>
        <p className={cn("text-lg font-semibold leading-snug", titleColor)}>{title}</p>
        {children && <div className="mt-0.5 text-sm text-tinta">{children}</div>}
      </div>
    </div>
  );
}
