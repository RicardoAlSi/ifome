import { describe, expect, it } from "vitest";
import { getProductAvailability } from "../src/models/productAvailability.js";
import { createOrderSchema, setSoldOutSchema } from "../src/schemas/index.js";

describe("pagamento no pedido online", () => {
  const base = { id_janela: 1, itens: [{ id_produto: 1, quantidade: 1 }] };

  it("aceita as formas conhecidas e o campo é opcional", () => {
    for (const forma of ["Pix", "Débito", "Crédito", "Dinheiro"]) {
      expect(createOrderSchema.safeParse({ ...base, forma_pagamento: forma }).success).toBe(true);
    }
    expect(createOrderSchema.safeParse(base).success).toBe(true);
  });
  it("recusa forma inventada", () => {
    expect(createOrderSchema.safeParse({ ...base, forma_pagamento: "Pago" }).success).toBe(false);
  });
});

describe("produto sem contagem de unidades", () => {
  const untracked = (soldOut: boolean) => ({ tracked: false, soldOut });

  it("ignora o número em estoque e segue só a marcação da cantina", () => {
    expect(getProductAvailability(0, null, untracked(false))).toBe("DISPONIVEL");
    expect(getProductAvailability(99, 5, untracked(true))).toBe("ESGOTADO");
  });
  it("nunca mostra 'últimas unidades'", () => {
    expect(getProductAvailability(1, 5, untracked(false))).toBe("DISPONIVEL");
  });
  it("a marcação aceita só o campo esgotado", () => {
    expect(setSoldOutSchema.safeParse({ esgotado: true }).success).toBe(true);
    expect(setSoldOutSchema.safeParse({ esgotado: "sim" }).success).toBe(false);
    expect(setSoldOutSchema.safeParse({ esgotado: true, estoque: 10 }).success).toBe(false);
  });
});
