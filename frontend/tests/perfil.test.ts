import { describe, expect, it } from "vitest";
import { homePathFor, isWrongArea } from "@/lib/perfil";
import type { Usuario } from "@/lib/types";

const user = (perfil: string) => ({ perfil }) as Usuario;

describe("áreas por perfil", () => {
  it("manda cada perfil para a própria área", () => {
    expect(homePathFor(user("BALCAO"))).toBe("/balcao");
    expect(homePathFor(user("CANTINA"))).toBe("/cantina");
    expect(homePathFor(user("Gestão"))).toBe("/gestao");
    expect(homePathFor(user("ALUNO"))).toBe("/cardapio");
  });

  it("o balcão não sai da própria área", () => {
    expect(isWrongArea(user("BALCAO"), "/balcao")).toBe(false);
    expect(isWrongArea(user("BALCAO"), "/cantina")).toBe(true);
    expect(isWrongArea(user("BALCAO"), "/cardapio")).toBe(true);
  });

  it("aluno e cantina não entram no balcão", () => {
    expect(isWrongArea(user("ALUNO"), "/balcao")).toBe(true);
    expect(isWrongArea(user("CANTINA"), "/balcao")).toBe(true);
    expect(isWrongArea(user("ALUNO"), "/cardapio")).toBe(false);
    expect(isWrongArea(user("CANTINA"), "/cantina/estoque")).toBe(false);
  });
});
