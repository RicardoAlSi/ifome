import { describe, expect, it } from "vitest";
import { centsToDecimal, computeTotalCents, formatOrderCode, toCents } from "../src/models/orderRules.js";
import { computeSlotState, isWithinAdvance, toLocalDate } from "../src/models/slotRules.js";

const at = (hh: number, mm: number) => new Date(2025, 10, 24, hh, mm, 0);

describe("isWithinAdvance (30 min)", () => {
  it("aceita até exatamente 30 min antes do início", () => {
    expect(isWithinAdvance("2025-11-24", "09:40:00", at(9, 10), 30)).toBe(true);
  });
  it("recusa a menos de 30 min do início", () => {
    expect(isWithinAdvance("2025-11-24", "09:40:00", at(9, 11), 30)).toBe(false);
  });
  it("recusa janela que já começou ou passou", () => {
    expect(isWithinAdvance("2025-11-24", "09:40:00", at(9, 45), 30)).toBe(false);
    expect(isWithinAdvance("2025-11-24", "09:40:00", at(15, 0), 30)).toBe(false);
  });
  it("aceita qualquer janela de uma data futura", () => {
    expect(isWithinAdvance("2025-11-25", "07:00:00", at(23, 59), 30)).toBe(true);
  });
});

describe("computeSlotState", () => {
  const base = { limit: 30, withinAdvance: true };
  it("disponível com muitas vagas", () => {
    expect(computeSlotState({ ...base, occupied: 12 })).toBe("DISPONIVEL");
  });
  it("quase lotada com 5 vagas ou menos", () => {
    expect(computeSlotState({ ...base, occupied: 25 })).toBe("QUASE_LOTADA");
    expect(computeSlotState({ ...base, occupied: 29 })).toBe("QUASE_LOTADA");
  });
  it("lotada ao atingir o limite", () => {
    expect(computeSlotState({ ...base, occupied: 30 })).toBe("LOTADA");
  });
  it("encerrada fora da antecedência, mesmo com vagas", () => {
    expect(computeSlotState({ limit: 30, occupied: 0, withinAdvance: false })).toBe("ENCERRADA");
  });
});

describe("toLocalDate", () => {
  it("formata AAAA-MM-DD com zero à esquerda", () => {
    expect(toLocalDate(new Date(2025, 0, 5, 23, 59))).toBe("2025-01-05");
  });
});

describe("código do pedido", () => {
  it("formata letra, hífen e 3 dígitos", () => {
    expect(formatOrderCode("A", 42)).toBe("A-042");
    expect(formatOrderCode("B", 1)).toBe("B-001");
    expect(formatOrderCode("A", 999)).toBe("A-999");
  });
  it("recusa sequência fora de 1..999 (cabe em CHAR(5))", () => {
    expect(() => formatOrderCode("A", 0)).toThrow(RangeError);
    expect(() => formatOrderCode("A", 1000)).toThrow(RangeError);
  });
});

describe("total em centavos", () => {
  it("evita erro de ponto flutuante", () => {
    expect(toCents("0.10") + toCents("0.20")).toBe(30);
    expect(computeTotalCents([{ unitPrice: "3.50", quantity: 2 }, { unitPrice: "4.00", quantity: 1 }])).toBe(1100);
    expect(centsToDecimal(1100)).toBe("11.00");
  });
});
