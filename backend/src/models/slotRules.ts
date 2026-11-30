// Regras puras das janelas de retirada (sem banco), fáceis de testar.

/** Minutos de antecedência exigidos para pedir (README: 30). Pode ser ajustado por ambiente. */
export const SLOT_ADVANCE_MINUTES = Number(process.env.SLOT_ADVANCE_MINUTES ?? 30);

/** Com esta quantidade de vagas (ou menos) a janela é sinalizada como "quase lotada". */
export const LOW_SLOTS_THRESHOLD = 5;

export type SlotState = "DISPONIVEL" | "QUASE_LOTADA" | "LOTADA" | "ENCERRADA";

const pad = (n: number): string => String(n).padStart(2, "0");

/** Data local AAAA-MM-DD. */
export const toLocalDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Início da janela como Date local, a partir da data (AAAA-MM-DD) e do horário (HH:MM[:SS]). */
export const slotStartDate = (date: string, startTime: string): Date => {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm, ss = 0] = startTime.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm, ss);
};

/** O pedido só é aceito até `advanceMinutes` antes do início da janela. */
export const isWithinAdvance = (
  date: string,
  startTime: string,
  now: Date,
  advanceMinutes: number = SLOT_ADVANCE_MINUTES,
): boolean => slotStartDate(date, startTime).getTime() - advanceMinutes * 60_000 >= now.getTime();

export const computeSlotState = (input: {
  limit: number;
  occupied: number;
  withinAdvance: boolean;
}): SlotState => {
  // Janela que já passou do prazo não aceita pedidos, mesmo com vagas.
  if (!input.withinAdvance) return "ENCERRADA";
  const free = input.limit - input.occupied;
  if (free <= 0) return "LOTADA";
  if (free <= LOW_SLOTS_THRESHOLD) return "QUASE_LOTADA";
  return "DISPONIVEL";
};
