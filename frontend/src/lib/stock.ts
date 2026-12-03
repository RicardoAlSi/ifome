import type { Produto } from "./types";

export type NivelEstoque = "OK" | "BAIXO" | "ESGOTADO";

/** Mesma regra do backend: zero é esgotado; até o mínimo é estoque baixo. */
export const stockLevel = (produto: Pick<Produto, "estoque" | "estoque_minimo">): NivelEstoque => {
  if (produto.estoque <= 0) return "ESGOTADO";
  if (produto.estoque_minimo !== null && produto.estoque <= produto.estoque_minimo) return "BAIXO";
  return "OK";
};

export const STOCK_LEVEL_LABEL: Record<NivelEstoque, string> = {
  OK: "Em estoque",
  BAIXO: "Estoque baixo",
  ESGOTADO: "Esgotado",
};

/** Quantidade sugerida para repor até o mínimo (nunca menor que 1). */
export const suggestRestock = (produto: Pick<Produto, "estoque" | "estoque_minimo">): number =>
  Math.max((produto.estoque_minimo ?? 0) - produto.estoque, 1);
