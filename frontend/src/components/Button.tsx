import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "danger" | "ghost";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  /** Mostra o ícone de carregamento e bloqueia cliques (ex.: "Enviando pedido…"). */
  loading?: boolean;
  /** Ícone à esquerda do texto. */
  icon?: React.ReactNode;
  fullWidth?: boolean;
};

const variants: Record<Variant, string> = {
  primary: "bg-acao text-white hover:bg-ifma-verde-escuro",
  secondary: "border border-tinta-suave/50 bg-superficie text-tinta hover:bg-neutro",
  danger: "bg-ifma-vermelho text-white hover:bg-red-700",
  ghost: "bg-transparent text-ifma-azul hover:bg-azul-claro",
};

export function Button({
  variant = "primary",
  loading = false,
  icon,
  fullWidth = true,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      {...props}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex h-13 items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-colors",
        fullWidth && "w-full",
        // Desabilitado segue o protótipo: cinza-esverdeado, sem hover.
        isDisabled ? "cursor-not-allowed bg-neutro text-tinta-suave hover:bg-neutro" : variants[variant],
        isDisabled && variant === "secondary" && "border-transparent",
        className,
      )}
    >
      {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}
