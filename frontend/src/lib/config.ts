// Dados da cantina que ainda não vêm do backend (decisão do plano: constantes por enquanto).
export const CANTINA = {
  nome: "Cantina do IFMA",
  local: "Balcão 2 · Cantina",
  /** Horário de funcionamento, em horas cheias (0–23). */
  abreHora: 7,
  fechaHora: 21,
} as const;

export const isCantinaOpen = (date: Date = new Date()): boolean => {
  const hour = date.getHours();
  return hour >= CANTINA.abreHora && hour < CANTINA.fechaHora;
};

/** Máximo de unidades do mesmo produto num pedido (igual ao schema do backend). */
export const MAX_QTY_PER_ITEM = 20;
