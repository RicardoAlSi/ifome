export type ProductAvailability = "DISPONIVEL" | "ULTIMAS_UNIDADES" | "ESGOTADO";

// Traduz a quantidade em estoque para o estado que a API envia à tela.
export const getProductAvailability = (
  stock: number,
  minimumStock: number | null,
  // Produto sem contagem de unidades (ex.: cuscuz): vale só a marcação manual da cantina.
  options: { tracked: boolean; soldOut: boolean } = { tracked: true, soldOut: false },
): ProductAvailability => {
  if (!options.tracked) return options.soldOut ? "ESGOTADO" : "DISPONIVEL";
  // Estoque zero é esgotado; estoque positivo até o mínimo é sinalizado como últimas unidades.
  if (!Number.isFinite(stock) || stock <= 0) return "ESGOTADO";
  if (minimumStock !== null && stock <= minimumStock) return "ULTIMAS_UNIDADES";
  return "DISPONIVEL";
};

