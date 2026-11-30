"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "./api";
import { useCart } from "./cart";
import type { PedidoResumo, Produto } from "./types";

// "Repetir pedido": coloca no carrinho os itens do pedido antigo que ainda estão à venda.
// Confere o cardápio de agora (disponibilidade, horário e estoque); o que não der fica de fora
// e a tela do carrinho avisa quais itens faltaram.
export function useRepeatOrder() {
  const router = useRouter();
  const { add } = useCart();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const repeat = async (pedido: PedidoResumo) => {
    setBusyId(pedido.id_pedido);
    setError(null);
    try {
      const menu = await api<Produto[]>("/produtos");
      const byId = new Map(menu.map((p) => [p.id_produto, p]));
      const missing: string[] = [];
      let added = 0;

      for (const item of pedido.itens) {
        const produto = byId.get(item.id_produto);
        if (!produto || produto.disponibilidade === "ESGOTADO") {
          missing.push(item.nome);
          continue;
        }
        add(produto, item.quantidade); // o carrinho limita ao estoque
        added += 1;
      }

      if (added === 0) {
        setError("Nenhum item desse pedido está disponível agora.");
        return;
      }
      router.push(missing.length > 0 ? `/carrinho?faltou=${encodeURIComponent(missing.join(","))}` : "/carrinho");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Não foi possível repetir o pedido.");
    } finally {
      setBusyId(null);
    }
  };

  return { repeat, busyId, error };
}
