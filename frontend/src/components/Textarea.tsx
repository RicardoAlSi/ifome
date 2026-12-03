import { useId } from "react";
import { cn } from "@/lib/cn";

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Rótulo visível acima do campo. Sem ele, passe aria-label. */
  label?: string;
};

export function Textarea({ label, className, id, ...props }: TextareaProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-tinta">
          {label}
        </label>
      )}
      <textarea
        {...props}
        id={inputId}
        className={cn(
          "min-h-20 w-full resize-y rounded-xl border border-tinta-suave/50 bg-superficie px-4 py-3 text-base text-tinta",
          "placeholder:text-tinta-suave focus-visible:border-ifma-azul",
          className,
        )}
      />
    </div>
  );
}
