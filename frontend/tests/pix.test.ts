import { describe, expect, it } from "vitest";
import { createDemoPix, formatCountdown, PIX_TTL_MS } from "@/lib/pix";
import { dayPeriod, groupByCategory, PERIOD_ORDER } from "@/lib/sections";

describe("Pix de demonstração", () => {
  it("vale 10 minutos a partir da criação", () => {
    expect(PIX_TTL_MS).toBe(600_000);
    expect(createDemoPix(1000, 5_000).expiresAt).toBe(605_000);
  });
  it("o código deixa claro que não é pagável e muda a cada geração", () => {
    const a = createDemoPix(1000).code;
    expect(a).toMatch(/^PIX-DEMONSTRACAO-.*-NAO-PAGAVEL$/);
    expect(a.startsWith("000201")).toBe(false); // cabeçalho de um Pix real
    expect(createDemoPix(1000).code).not.toBe(a);
  });
  it("mostra a contagem em mm:ss, sem ficar negativa", () => {
    expect(formatCountdown(600_000)).toBe("10:00");
    expect(formatCountdown(61_000)).toBe("01:01");
    expect(formatCountdown(500)).toBe("00:01");
    expect(formatCountdown(-3_000)).toBe("00:00");
  });
});

describe("horários por parte do dia", () => {
  it("separa manhã, tarde e noite nessa ordem", () => {
    const slots = ["18:00", "07:00", "12:00", "11:45", "17:45"].map((h) => ({ h, categoria: dayPeriod(h) }));
    const sections = groupByCategory(slots, PERIOD_ORDER);
    expect(sections.map((s) => s.categoria)).toEqual(["Manhã", "Tarde", "Noite"]);
    expect(sections[0].items.map((i) => i.h)).toEqual(["07:00", "11:45"]);
    expect(sections[1].items.map((i) => i.h)).toEqual(["12:00", "17:45"]);
  });
});
