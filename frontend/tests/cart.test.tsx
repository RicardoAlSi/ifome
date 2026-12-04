import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "@/lib/cart";
import type { Produto } from "@/lib/types";

// O carrinho só precisa saber quem é o usuário (a chave do armazenamento é por usuário).
let currentUserId = 1;
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: { id_usuario: currentUserId } }) }));

const produto = (over: Partial<Produto> = {}): Produto => ({
  id_produto: 1,
  id_categoria: 1,
  categoria: "Lanches",
  nome: "Pão de queijo",
  descricao: null,
  preco: "3.50",
  foto: null,
  horario_inicio: null,
  horario_fim: null,
  estoque: 10,
  estoque_minimo: 2,
  controla_estoque: true,
  ativo: true,
  disponibilidade: "DISPONIVEL",
  ...over,
});

const setup = () => renderHook(() => useCart(), { wrapper: CartProvider });

beforeEach(() => {
  localStorage.clear();
  currentUserId = 1;
});
afterEach(cleanup);

describe("carrinho", () => {
  it("soma itens e calcula o total", () => {
    const { result } = setup();
    act(() => result.current.add(produto(), 2));
    act(() => result.current.add(produto({ id_produto: 2, nome: "Café", preco: "3.00" }), 1));
    expect(result.current.count).toBe(3);
    expect(result.current.total).toBeCloseTo(10, 2);
  });

  it("adicionar de novo soma a quantidade", () => {
    const { result } = setup();
    act(() => result.current.add(produto(), 2));
    act(() => result.current.add(produto(), 3));
    expect(result.current.quantityOf(1)).toBe(5);
  });

  it("nunca passa do estoque", () => {
    const { result } = setup();
    act(() => result.current.add(produto({ estoque: 4 }), 3));
    act(() => result.current.add(produto({ estoque: 4 }), 3));
    expect(result.current.quantityOf(1)).toBe(4);
  });

  it("nunca passa de 20 unidades do mesmo item", () => {
    const { result } = setup();
    act(() => result.current.add(produto({ estoque: 100 }), 50));
    expect(result.current.quantityOf(1)).toBe(20);
  });

  it("não adiciona produto sem estoque", () => {
    const { result } = setup();
    act(() => result.current.add(produto({ estoque: 0, disponibilidade: "ESGOTADO" }), 1));
    expect(result.current.count).toBe(0);
  });

  it("produto sem contagem aceita pedido mesmo com estoque zero", () => {
    const { result } = setup();
    act(() => result.current.add(produto({ controla_estoque: false, estoque: 0 }), 2));
    expect(result.current.quantityOf(1)).toBe(2);
  });

  it("quantidade zero remove o item", () => {
    const { result } = setup();
    act(() => result.current.add(produto(), 1));
    act(() => result.current.setQuantity(1, 0));
    expect(result.current.items).toHaveLength(0);
  });

  it("clear esvazia itens e o horário escolhido", () => {
    const { result } = setup();
    act(() => result.current.add(produto(), 1));
    act(() => result.current.setSlot({ id_janela: 3, hora_inicio: "09:40:00", hora_fim: "09:55:00" }));
    act(() => result.current.clear());
    expect(result.current.items).toHaveLength(0);
    expect(result.current.slot).toBeNull();
  });

  it("guarda o carrinho por usuário e o recupera ao reabrir", () => {
    const first = setup();
    act(() => first.result.current.add(produto(), 2));
    first.unmount();

    // Mesmo usuário: recupera.
    const again = setup();
    expect(again.result.current.quantityOf(1)).toBe(2);
    again.unmount();

    // Outro usuário no mesmo navegador: carrinho vazio.
    currentUserId = 2;
    const other = setup();
    expect(other.result.current.count).toBe(0);
  });
});
