import { describe, expect, it } from "vitest";
import { stockLevel, suggestRestock } from "@/lib/stock";

describe("nível de estoque", () => {
  it("marca zero como esgotado e até o mínimo como baixo", () => {
    expect(stockLevel({ estoque: 0, estoque_minimo: 5 })).toBe("ESGOTADO");
    expect(stockLevel({ estoque: 5, estoque_minimo: 5 })).toBe("BAIXO");
    expect(stockLevel({ estoque: 6, estoque_minimo: 5 })).toBe("OK");
  });

  it("sem mínimo definido, qualquer quantidade positiva está ok", () => {
    expect(stockLevel({ estoque: 1, estoque_minimo: null })).toBe("OK");
    expect(stockLevel({ estoque: 0, estoque_minimo: null })).toBe("ESGOTADO");
  });
});

describe("sugestão de reposição", () => {
  it("repõe até o mínimo, mas nunca sugere zero", () => {
    expect(suggestRestock({ estoque: 2, estoque_minimo: 10 })).toBe(8);
    expect(suggestRestock({ estoque: 10, estoque_minimo: 10 })).toBe(1);
    expect(suggestRestock({ estoque: 12, estoque_minimo: 10 })).toBe(1);
    expect(suggestRestock({ estoque: 0, estoque_minimo: null })).toBe(1);
  });
});
