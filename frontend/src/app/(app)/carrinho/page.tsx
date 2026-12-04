"use client";

import { Clock, ShoppingBag, Utensils } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { QuantityStepper } from "@/components/QuantityStepper";
import { StickyAction } from "@/components/StickyAction";
import { AvailabilityBadge } from "@/components/StatusBadge";
import { fetcher } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { MAX_QTY_PER_ITEM } from "@/lib/config";
import { maxQuantity } from "@/lib/stock";
import { formatMoney } from "@/lib/format";
import type { Produto } from "@/lib/types";

export default function CarrinhoPage() {
  const { items, total, setQuantity, remove } = useCart();
  // "Repetir pedido" manda ?faltou=Item1,Item2 com o que não estava disponível agora.
  const [faltou, setFaltou] = useState<string[]>([]);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("faltou");
    setFaltou(raw ? raw.split(",") : []);
  }, []);
  // Reconfere o estoque a cada abertura: o item pode ter esgotado depois de ser adicionado.
  const { data: menu } = useSWR<Produto[]>("/produtos", fetcher, { revalidateOnMount: true, refreshInterval: 15_000 });

  const status = useMemo(() => {
    const byId = new Map((menu ?? []).map((p) => [p.id_produto, p]));
    return items.map((item) => {
      const produto = byId.get(item.id_produto);
      // Fora do cardápio (esgotou, desativado ou fora do horário) também conta como indisponível.
      const unavailable = menu !== undefined && (!produto || produto.disponibilidade === "ESGOTADO");
      const maxQty = produto ? maxQuantity(produto) : MAX_QTY_PER_ITEM;
      return { item, produto, unavailable, maxQty };
    });
  }, [items, menu]);

  const unavailable = status.filter((s) => s.unavailable);
  const overStock = status.filter((s) => !s.unavailable && s.produto && s.item.quantidade > s.maxQty);
  const blocked = unavailable.length > 0 || overStock.length > 0 || menu === undefined;

  if (items.length === 0) {
    return (
      <>
        <PageHeader title="Carrinho" back />
        <EmptyState
          icon={<ShoppingBag />}
          title="Seu carrinho está vazio"
          description="Escolha itens no cardápio para montar seu pedido."
        />
        <StickyAction>
          <Link
            href="/cardapio"
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-acao px-5 font-semibold text-white"
          >
            <Utensils className="size-5" aria-hidden />
            Ver cardápio
          </Link>
        </StickyAction>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Carrinho" back />

      <div className="flex flex-col gap-3 px-4 pb-28">
        {faltou.length > 0 && (
          <Alert tone="warning" title="Alguns itens ficaram de fora">
            {faltou.join(", ")} {faltou.length === 1 ? "não está disponível" : "não estão disponíveis"} agora.
          </Alert>
        )}
        {unavailable.length > 0 && (
          <Alert tone="error" title={`${unavailable[0].item.nome} esgotou`}>
            Remova o item para escolher o horário.
          </Alert>
        )}
        {unavailable.length === 0 && overStock.length > 0 && (
          <Alert tone="warning" title={`Restam ${overStock[0].maxQty} de ${overStock[0].item.nome}`}>
            Diminua a quantidade para continuar.
          </Alert>
        )}

        {status.map(({ item, produto, unavailable: out, maxQty }) => (
          <Card key={item.id_produto} className="flex items-center justify-between gap-3 p-3.5">
            <div className="min-w-0">
              <p className={out ? "font-semibold text-tinta-suave" : "text-lg font-semibold"}>{item.nome}</p>
              {out ? (
                <div className="mt-1">
                  <AvailabilityBadge disponibilidade="ESGOTADO" estoque={0} />
                </div>
              ) : (
                <p className="text-xs text-tinta-suave">
                  {formatMoney(item.preco)} cada · {formatMoney(item.preco * item.quantidade)}
                </p>
              )}
            </div>
            {out ? (
              <Button variant="ghost" fullWidth={false} onClick={() => remove(item.id_produto)}>
                Remover
              </Button>
            ) : (
              <QuantityStepper
                value={item.quantidade}
                // No protótipo o "−" trava em 1; aqui tirar do 1 remove o item, para não ficar preso no carrinho.
                min={0}
                max={produto ? maxQty : MAX_QTY_PER_ITEM}
                onChange={(q) => setQuantity(item.id_produto, q)}
                label={item.nome}
              />
            )}
          </Card>
        ))}

        <Card className="flex flex-col gap-2">
          <div className="flex justify-between text-tinta-suave">
            <span>Subtotal</span>
            <span>{formatMoney(total)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>
          <p className="text-xs text-tinta-suave">Pagamento no balcão, na retirada.</p>
        </Card>
      </div>

      <StickyAction>
        {/* A tela de horário entra na Fase 2; até lá o botão leva à rota que ainda será criada. */}
        {blocked ? (
          <Button disabled icon={<Clock className="size-5" aria-hidden />}>
            Escolher horário
          </Button>
        ) : (
          <Link
            href="/horario"
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-acao px-5 font-semibold text-white hover:brightness-90"
          >
            <Clock className="size-5" aria-hidden />
            Escolher horário
          </Link>
        )}
      </StickyAction>
    </>
  );
}
