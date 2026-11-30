import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Rótulo para leitores de tela, ex.: "Pão de queijo". */
  label: string;
  className?: string;
};

const buttonClass =
  "grid size-11 place-items-center rounded-full border border-tinta-suave/60 bg-superficie text-tinta " +
  "disabled:border-transparent disabled:bg-neutro disabled:text-tinta-suave disabled:cursor-not-allowed";

// Seletor − 2 + usado no detalhe do produto e no carrinho.
export function QuantityStepper({ value, onChange, min = 0, max = 20, label, className }: QuantityStepperProps) {
  return (
    <div className={cn("flex items-center gap-3", className)} role="group" aria-label={`Quantidade de ${label}`}>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Diminuir ${label}`}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <span className="min-w-5 text-center text-lg font-semibold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Aumentar ${label}`}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
