import { MAX_QTY_PER_ITEM } from "./config";
import type { Produto } from "./types";

export type NivelEstoque = "OK" | "BAIXO" | "ESGOTADO";

type StockInfo = Pick<Produto, "estoque" | "estoque_minimo"> &
  Partial<Pick<Produto, "controla_estoque" | "disponibilidade">>;

/** Mesma regra do backend: zero é esgotado; até o mínimo é estoque baixo. */
export const stockLevel = (produto: StockInfo): NivelEstoque => {
  // Sem contagem de unidades, só existe "disponível" ou "esgotado" (marcado pela cantina).
  if (produto.controla_estoque === false) return produto.disponibilidade === "ESGOTADO" ? "ESGOTADO" : "OK";
  if (produto.estoque <= 0) return "ESGOTADO";
  if (produto.estoque_minimo !== null && produto.estoque <= produto.estoque_minimo) return "BAIXO";
  return "OK";
};

/** Quantas unidades dá para pedir agora de um produto. */
export const maxQuantity = (produto: Pick<Produto, "estoque" | "controla_estoque" | "disponibilidade">): number => {
  if (produto.disponibilidade === "ESGOTADO") return 0;
  return produto.controla_estoque === false ? MAX_QTY_PER_ITEM : Math.min(MAX_QTY_PER_ITEM, produto.estoque);
};

export const STOCK_LEVEL_LABEL: Record<NivelEstoque, string> = {
  OK: "Em estoque",
  BAIXO: "Estoque baixo",
  ESGOTADO: "Esgotado",
};

/** Quantidade sugerida para repor até o mínimo (nunca menor que 1). */
export const suggestRestock = (produto: Pick<Produto, "estoque" | "estoque_minimo">): number =>
  Math.max((produto.estoque_minimo ?? 0) - produto.estoque, 1);
