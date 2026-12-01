import { describe, expect, it } from "vitest";
import { getProductAvailability } from "../src/models/productAvailability.js";

describe("getProductAvailability", () => {
  it("marca estoque zero como esgotado", () => {
    expect(getProductAvailability(0, 5)).toBe("ESGOTADO");
  });

  it("marca estoque negativo ou inválido como esgotado", () => {
    expect(getProductAvailability(-1, 5)).toBe("ESGOTADO");
    expect(getProductAvailability(Number.NaN, 5)).toBe("ESGOTADO");
    expect(getProductAvailability(Number.POSITIVE_INFINITY, 5)).toBe("ESGOTADO");
  });

  it("marca como últimas unidades quando o estoque é igual ou menor que o mínimo", () => {
    expect(getProductAvailability(5, 5)).toBe("ULTIMAS_UNIDADES");
    expect(getProductAvailability(3, 5)).toBe("ULTIMAS_UNIDADES");
  });

  it("marca como disponível quando o estoque está acima do mínimo", () => {
    expect(getProductAvailability(6, 5)).toBe("DISPONIVEL");
  });

  it("considera disponível quando não há estoque mínimo configurado", () => {
    expect(getProductAvailability(1, null)).toBe("DISPONIVEL");
  });
});
