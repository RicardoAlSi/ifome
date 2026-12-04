/** Ordem das seções do cardápio (a mesma do protótipo). Categorias fora da lista vêm depois, em ordem alfabética. */
export const CATEGORY_ORDER = ["Lanches", "Café da manhã", "Bebidas"];

export type Section<T> = { categoria: string; items: T[] };

const rank = (categoria: string, order: string[]): number => {
  const index = order.indexOf(categoria);
  return index === -1 ? order.length : index;
};

/** Parte do dia de um horário "HH:MM", usada para agrupar os horários de retirada. */
export const dayPeriod = (time: string): "Manhã" | "Tarde" | "Noite" => {
  const hour = Number(time.slice(0, 2));
  return hour < 12 ? "Manhã" : hour < 18 ? "Tarde" : "Noite";
};

export const PERIOD_ORDER = ["Manhã", "Tarde", "Noite"];

/** Agrupa os produtos em seções por categoria, mantendo a ordem em que vieram dentro de cada uma. */
export const groupByCategory = <T extends { categoria: string }>(
  items: T[],
  order: string[] = CATEGORY_ORDER,
): Section<T>[] => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(item.categoria);
    if (group) group.push(item);
    else groups.set(item.categoria, [item]);
  }
  return [...groups]
    .map(([categoria, grouped]) => ({ categoria, items: grouped }))
    .sort(
      (a, b) => rank(a.categoria, order) - rank(b.categoria, order) || a.categoria.localeCompare(b.categoria, "pt-BR"),
    );
};
