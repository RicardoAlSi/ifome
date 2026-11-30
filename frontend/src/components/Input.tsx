import { useId } from "react";
import { cn } from "@/lib/cn";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  /** Rótulo visível acima do campo. Sem ele, passe aria-label. */
  label?: string;
};

export function Input({ label, className, id, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-tinta">
          {label}
        </label>
      )}
      <input
        {...props}
        id={inputId}
        className={cn(
          "h-12 w-full rounded-xl border border-tinta-suave/50 bg-superficie px-4 text-base text-tinta",
          "placeholder:text-tinta-suave focus-visible:border-ifma-azul",
          className,
        )}
      />
    </div>
  );
}
