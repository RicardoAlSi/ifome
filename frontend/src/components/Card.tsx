import { cn } from "@/lib/cn";

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Card de destaque do protótipo (pedido ativo): sombra mais forte. */
  raised?: boolean;
};

export function Card({ raised = false, className, ...props }: CardProps) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-2xl border border-borda bg-superficie p-4",
        raised && "shadow-md",
        className,
      )}
    />
  );
}
