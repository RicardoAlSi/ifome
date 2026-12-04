import { describe, expect, it } from "vitest";
import { groupByCategory } from "@/lib/sections";

const p = (nome: string, categoria: string) => ({ nome, categoria });

describe("seções do cardápio", () => {
  it("segue a ordem do protótipo e junta os itens de cada categoria", () => {
    const sections = groupByCategory([
      p("Café com leite", "Bebidas"),
      p("Coxinha", "Lanches"),
      p("Cuscuz", "Café da manhã"),
      p("Suco", "Bebidas"),
    ]);
    expect(sections.map((s) => s.categoria)).toEqual(["Lanches", "Café da manhã", "Bebidas"]);
    expect(sections[2].items.map((i) => i.nome)).toEqual(["Café com leite", "Suco"]);
  });

  it("categorias novas vêm depois, em ordem alfabética", () => {
    const sections = groupByCategory([p("a", "Sobremesas"), p("b", "Almoço"), p("c", "Bebidas")]);
    expect(sections.map((s) => s.categoria)).toEqual(["Bebidas", "Almoço", "Sobremesas"]);
  });

  it("lista vazia não gera seção", () => {
    expect(groupByCategory([])).toEqual([]);
  });
});
