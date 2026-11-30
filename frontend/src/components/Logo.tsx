import { cn } from "@/lib/cn";

// Logotipo provisório em texto: "IF" verde, "o" amarelo e "me" azul, como no protótipo.
// Trocar por um SVG/PNG oficial quando a equipe tiver o arquivo.
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("text-6xl leading-none font-extrabold tracking-tight", className)} aria-label="IFome">
      <span className="text-ifma-verde">IF</span>
      <span className="text-ifma-amarelo">o</span>
      <span className="text-ifma-azul">me</span>
    </span>
  );
}
