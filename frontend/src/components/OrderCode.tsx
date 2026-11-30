import { cn } from "@/lib/cn";

type OrderCodeProps = {
  /** Código do pedido, ex.: A-042. */
  code: string;
  size?: "md" | "lg";
  className?: string;
};

// O código vai em fonte monoespaçada para ser lido rápido no balcão.
export function OrderCode({ code, size = "lg", className }: OrderCodeProps) {
  return (
    <span
      className={cn(
        "font-mono font-semibold tracking-wide text-tinta",
        size === "lg" ? "text-4xl" : "text-2xl",
        className,
      )}
    >
      {code}
    </span>
  );
}
