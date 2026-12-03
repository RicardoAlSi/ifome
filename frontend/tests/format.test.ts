import { describe, expect, it } from "vitest";
import {
  firstName,
  formatDayMonth,
  formatElapsed,
  formatHourLabel,
  formatMoney,
  formatSaleWindow,
  formatTime,
  formatTimeRange,
  greeting,
  toISODate,
  toNumber,
} from "@/lib/format";

// O Intl usa espaço não separável entre "R$" e o valor; normaliza para comparar.
const plain = (s: string) => s.replace(/ /g, " ");

describe("dinheiro", () => {
  it("formata em reais, aceitando o texto DECIMAL do MySQL", () => {
    expect(plain(formatMoney("3.50"))).toBe("R$ 3,50");
    expect(plain(formatMoney(11))).toBe("R$ 11,00");
    expect(toNumber("4.00")).toBe(4);
  });
});

describe("horários", () => {
  it("corta os segundos", () => {
    expect(formatTime("09:40:00")).toBe("09:40");
    expect(formatTimeRange("09:40:00", "09:55:00")).toBe("09:40–09:55");
  });
  it("usa o formato dos cards: 7h e 9h30", () => {
    expect(formatHourLabel("07:00:00")).toBe("7h");
    expect(formatHourLabel("09:30:00")).toBe("9h30");
    expect(formatHourLabel("21:00:00")).toBe("21h");
  });
  it("monta o horário de venda, com e sem limite", () => {
    expect(formatSaleWindow("07:00:00", "21:00:00")).toBe("Das 7h às 21h");
    expect(formatSaleWindow(null, null)).toBe("Vendido o dia todo");
  });
});

describe("datas e saudação", () => {
  it("gera a data local sem desvio de fuso", () => {
    expect(toISODate(new Date(2025, 10, 24, 23, 59))).toBe("2025-11-24");
    expect(toISODate(new Date(2025, 0, 5, 0, 1))).toBe("2025-01-05");
  });
  it("mostra dia/mês", () => {
    expect(formatDayMonth("2025-11-24")).toBe("24/11");
  });
  it("cumprimenta conforme a hora", () => {
    expect(greeting(new Date(2025, 0, 1, 8))).toBe("Bom dia");
    expect(greeting(new Date(2025, 0, 1, 15))).toBe("Boa tarde");
    expect(greeting(new Date(2025, 0, 1, 20))).toBe("Boa noite");
  });
  it("pega só o primeiro nome", () => {
    expect(firstName("Ana Beatriz Sousa")).toBe("Ana");
    expect(firstName("  Ana  ")).toBe("Ana");
  });
});

describe("tempo decorrido", () => {
  const now = new Date("2025-11-24T10:00:00Z");
  it("mostra agora, minutos e horas", () => {
    expect(formatElapsed("2025-11-24T09:59:40Z", now)).toBe("agora");
    expect(formatElapsed("2025-11-24T09:52:00Z", now)).toBe("8 min");
    expect(formatElapsed("2025-11-24T08:55:00Z", now)).toBe("1h05");
    expect(formatElapsed("2025-11-24T09:00:00Z", now)).toBe("1h");
  });
  it("não mostra tempo negativo", () => {
    expect(formatElapsed("2025-11-24T10:05:00Z", now)).toBe("agora");
  });
});
