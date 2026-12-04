/** Ordem das seções do cardápio (a mesma do protótipo). Categorias fora da lista vêm depois, em ordem alfabética. */
export const CATEGORY_ORDER = ["Lanches", "Café da manhã", "Bebidas"];

export type Section<T> = { categoria: string; items: T[] };

const rank = (categoria: string): number => {
  const index = CATEGORY_ORDER.indexOf(categoria);
  return index === -1 ? CATEGORY_ORDER.length : index;
};

/** Agrupa os produtos em seções por categoria, mantendo a ordem em que vieram dentro de cada uma. */
export const groupByCategory = <T extends { categoria: string }>(items: T[]): Section<T>[] => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(item.categoria);
    if (group) group.push(item);
    else groups.set(item.categoria, [item]);
  }
  return [...groups]
    .map(([categoria, grouped]) => ({ categoria, items: grouped }))
    .sort((a, b) => rank(a.categoria) - rank(b.categoria) || a.categoria.localeCompare(b.categoria, "pt-BR"));
};
