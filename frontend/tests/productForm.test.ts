import { describe, expect, it } from "vitest";
import { buildProductPayload, emptyProductForm, parsePrice } from "@/lib/productForm";

const form = (over = {}) => ({ ...emptyProductForm("1"), nome: " Bolo ", preco: "4,50", ...over });

describe("formulário de produto", () => {
  it("lê preço com vírgula ou ponto e recusa lixo", () => {
    expect(parsePrice("4,50")).toBe(4.5);
    expect(parsePrice("4.5")).toBe(4.5);
    for (const bad of ["", "abc", "-1", "1,234", "R$ 4"]) expect(parsePrice(bad)).toBeNull();
  });

  it("cadastro envia o estoque inicial", () => {
    const result = buildProductPayload(form({ estoque: "12", estoqueMinimo: "3" }), "create");
    expect(result).toMatchObject({ payload: { nome: "Bolo", preco: 4.5, estoque: 12, estoque_minimo: 3 } });
  });

  it("edição não mexe no saldo", () => {
    const result = buildProductPayload(form({ estoque: "999" }), "edit");
    expect("payload" in result && "estoque" in result.payload).toBe(false);
  });

  it("item sem contagem não envia números de estoque", () => {
    const result = buildProductPayload(form({ controlaEstoque: false }), "create");
    expect("payload" in result && Object.keys(result.payload)).not.toContain("estoque");
    expect(result).toMatchObject({ payload: { controla_estoque: false } });
  });

  it("valida horários e campos obrigatórios", () => {
    expect(buildProductPayload(form({ horarioFim: "" }), "create")).toHaveProperty("error");
    expect(buildProductPayload(form({ horarioInicio: "10:00", horarioFim: "09:00" }), "create")).toHaveProperty("error");
    expect(buildProductPayload(form({ nome: "  " }), "create")).toHaveProperty("error");
    expect(buildProductPayload(form({ horarioInicio: "", horarioFim: "" }), "create")).toMatchObject({
      payload: { horario_inicio: null, horario_fim: null },
    });
  });
});
