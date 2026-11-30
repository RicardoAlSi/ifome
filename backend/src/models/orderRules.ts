// Regras puras de pedido (sem banco), fáceis de testar.

export type OrderStatus =
  | "RECEBIDO"
  | "EM_PREPARO"
  | "PRONTO"
  | "ENTREGUE"
  | "CANCELADO"
  | "NAO_RETIRADO";

/** Status em que o pedido ainda conta como "ativo" (limite de 2 por aluno). */
export const ACTIVE_STATUSES: OrderStatus[] = ["RECEBIDO", "EM_PREPARO", "PRONTO"];
export const MAX_ACTIVE_ORDERS = 2;

/** Letra do código: A para pedidos online, B para o balcão (decisão provisória). */
export const CODE_PREFIX = { ONLINE: "A", BALCAO: "B" } as const;

/** O código cabe em CHAR(5): letra, hífen e 3 dígitos. */
export const MAX_DAILY_SEQUENCE = 999;

export const formatOrderCode = (prefix: string, sequence: number): string => {
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > MAX_DAILY_SEQUENCE) {
    throw new RangeError(`Sequência de código fora do limite: ${sequence}`);
  }
  return `${prefix}-${String(sequence).padStart(3, "0")}`;
};

/**
 * Avanços de status feitos pela cantina: Recebido → Em preparo → Pronto → Entregue.
 * Um pedido Pronto que ninguém retira passa a Não retirado. Cancelar é outro caminho
 * (devolve o estoque) e por isso não aparece aqui.
 */
const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  RECEBIDO: ["EM_PREPARO"],
  EM_PREPARO: ["PRONTO"],
  PRONTO: ["ENTREGUE", "NAO_RETIRADO"],
};

export const canTransition = (from: OrderStatus, to: OrderStatus): boolean =>
  NEXT_STATUS[from]?.includes(to) ?? false;

/** O aluno só cancela enquanto o pedido está Recebido (README). */
export const canStudentCancel = (status: OrderStatus): boolean => status === "RECEBIDO";

/** A cantina cancela qualquer pedido ainda ativo, antes da entrega (README). */
export const canStaffCancel = (status: OrderStatus): boolean => ACTIVE_STATUSES.includes(status);

/** Valor em reais (ex.: "3.50" ou 3.5) para centavos inteiros, evitando erro de ponto flutuante. */
export const toCents = (value: string | number): number => Math.round(Number(value) * 100);

/** Centavos para o texto DECIMAL do MySQL: 1100 -> "11.00". */
export const centsToDecimal = (cents: number): string => (cents / 100).toFixed(2);

export const computeTotalCents = (items: Array<{ unitPrice: string | number; quantity: number }>): number =>
  items.reduce((sum, item) => sum + toCents(item.unitPrice) * item.quantity, 0);
