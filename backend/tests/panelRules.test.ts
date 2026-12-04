import { describe, expect, it } from "vitest";
import { groupPanelCodes } from "../src/models/panelRules.js";

describe("painel da TV", () => {
  it("separa em preparo e prontos, com o último pronto primeiro", () => {
    const result = groupPanelCodes([
      { codigo: "A-001", status: "PRONTO" },
      { codigo: "A-002", status: "EM_PREPARO" },
      { codigo: "B-001", status: "PRONTO" },
      { codigo: "A-003", status: "EM_PREPARO" },
    ]);
    expect(result).toEqual({ em_preparo: ["A-002", "A-003"], prontos: ["B-001", "A-001"] });
  });

  it("não repassa nenhum outro dado das linhas", () => {
    const row = { codigo: "A-001", status: "PRONTO", cliente_nome: "Ana", total: "10.00" };
    expect(JSON.stringify(groupPanelCodes([row]))).not.toMatch(/Ana|10\.00/);
  });
});
