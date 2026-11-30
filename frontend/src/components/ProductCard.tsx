import { Utensils } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatMoney, formatSaleWindow } from "@/lib/format";
import type { Produto } from "@/lib/types";
import { Button } from "./Button";
import { AvailabilityBadge } from "./StatusBadge";

type ProductCardProps = {
  produto: Produto;
  onAdd: (produto: Produto) => void;
};

// Card do cardápio: foto, nome, descrição, horário, preço, selo e botão Adicionar.
export function ProductCard({ produto, onAdd }: ProductCardProps) {
  const soldOut = produto.disponibilidade === "ESGOTADO";
  return (
    <article className="rounded-2xl border border-borda bg-superficie p-4 shadow-sm">
      <div className="flex gap-4">
        <div className="grid size-18 shrink-0 place-items-center overflow-hidden rounded-xl bg-neutro text-tinta-suave">
          {produto.foto ? (
            // eslint-disable-next-line @next/next/no-img-element -- fotos vêm de URLs arbitrárias do cadastro
            <img src={produto.foto} alt="" className="size-full object-cover" />
          ) : (
            <Utensils className="size-6" aria-hidden />
          )}
        </div>
        <div className={cn("min-w-0 flex-1", soldOut && "text-tinta-suave")}>
          <Link href={`/produto/${produto.id_produto}`} className="text-lg font-semibold leading-snug">
            {produto.nome}
          </Link>
          {produto.descricao && <p className="mt-0.5 text-sm text-tinta-suave">{produto.descricao}</p>}
          <p className="mt-1 text-xs text-tinta-suave">
            {formatSaleWindow(produto.horario_inicio, produto.horario_fim)}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <span className={cn("text-xl font-bold", soldOut && "text-tinta-suave")}>{formatMoney(produto.preco)}</span>
          <AvailabilityBadge disponibilidade={produto.disponibilidade} estoque={produto.estoque} />
        </div>
        <Button
          variant="secondary"
          fullWidth={false}
          disabled={soldOut}
          onClick={() => onAdd(produto)}
          aria-label={`Adicionar ${produto.nome}`}
          className="h-11"
        >
          Adicionar
        </Button>
      </div>
    </article>
  );
}
