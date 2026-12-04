"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./auth";
import { toNumber } from "./format";
import { maxQuantity } from "./stock";
import type { Produto } from "./types";

export type CartItem = {
  id_produto: number;
  nome: string;
  /** Preço unitário só para exibir; o backend sempre recalcula o total. */
  preco: number;
  quantidade: number;
};

/** Janela de retirada escolhida na tela "Escolher horário". */
export type SelectedSlot = { id_janela: number; hora_inicio: string; hora_fim: string };

type CartContextValue = {
  items: CartItem[];
  /** false até o carrinho salvo terminar de carregar: não redirecione antes disso. */
  ready: boolean;
  slot: SelectedSlot | null;
  setSlot: (slot: SelectedSlot | null) => void;
  count: number;
  total: number;
  add: (produto: Produto, quantidade?: number) => void;
  setQuantity: (idProduto: number, quantidade: number) => void;
  remove: (idProduto: number) => void;
  clear: () => void;
  quantityOf: (idProduto: number) => number;
};

const CartContext = createContext<CartContextValue | null>(null);

// O carrinho fica no navegador, separado por usuário, e só existe com sessão ativa.
export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const storageKey = `ifome:cart:${user?.id_usuario ?? "anon"}`;
  const [items, setItems] = useState<CartItem[]>([]);
  const [slot, setSlot] = useState<SelectedSlot | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const saved = raw ? JSON.parse(raw) : null;
      // Formato antigo guardava só a lista de itens.
      if (Array.isArray(saved)) {
        setItems(saved as CartItem[]);
        setSlot(null);
      } else {
        setItems((saved?.items as CartItem[]) ?? []);
        setSlot((saved?.slot as SelectedSlot | null) ?? null);
      }
    } catch {
      setItems([]);
      setSlot(null);
    }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (loaded) localStorage.setItem(storageKey, JSON.stringify({ items, slot }));
  }, [items, slot, loaded, storageKey]);

  const add = useCallback((produto: Produto, quantidade = 1) => {
    // Nunca passa do estoque nem do limite por item.
    const limit = maxQuantity(produto);
    setItems((current) => {
      const existing = current.find((i) => i.id_produto === produto.id_produto);
      if (!existing) {
        const q = Math.min(quantidade, limit);
        return q > 0
          ? [...current, { id_produto: produto.id_produto, nome: produto.nome, preco: toNumber(produto.preco), quantidade: q }]
          : current;
      }
      return current.map((i) =>
        i.id_produto === produto.id_produto ? { ...i, quantidade: Math.min(i.quantidade + quantidade, limit) } : i,
      );
    });
  }, []);

  const setQuantity = useCallback((idProduto: number, quantidade: number) => {
    setItems((current) =>
      quantidade <= 0
        ? current.filter((i) => i.id_produto !== idProduto)
        : current.map((i) => (i.id_produto === idProduto ? { ...i, quantidade } : i)),
    );
  }, []);

  const remove = useCallback((idProduto: number) => {
    setItems((current) => current.filter((i) => i.id_produto !== idProduto));
  }, []);

  // Esvazia carrinho e horário escolhido (depois de confirmar o pedido).
  const clear = useCallback(() => {
    setItems([]);
    setSlot(null);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      ready: loaded,
      slot,
      setSlot,
      count: items.reduce((sum, i) => sum + i.quantidade, 0),
      total: items.reduce((sum, i) => sum + i.quantidade * i.preco, 0),
      add,
      setQuantity,
      remove,
      clear,
      quantityOf: (id) => items.find((i) => i.id_produto === id)?.quantidade ?? 0,
    }),
    [items, loaded, slot, add, setQuantity, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart precisa estar dentro de <CartProvider>.");
  return context;
}
