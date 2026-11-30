"use client";

import { ShoppingBag, Utensils } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { OrderCode } from "@/components/OrderCode";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { fetcher } from "@/lib/api";
import { formatDayMonth, formatMoney, formatTimeRange, toISODate, toNumber } from "@/lib/format";
import { useRepeatOrder } from "@/lib/repeatOrder";
import type { PedidoResumo, StatusPedido } from "@/lib/types";

// Só pedidos que já terminaram podem ser repetidos.
const REPEATABLE: StatusPedido[] = ["ENTREGUE", "CANCELADO", "NAO_RETIRADO"];

function whenLabel(pedido: PedidoResumo): string {
  const day = pedido.data === toISODate() ? `Hoje, ${formatDayMonth(pedido.data)}` : formatDayMonth(pedido.data);
  return pedido.janela ? `${day} · ${formatTimeRange(pedido.janela.hora_inicio, pedido.janela.hora_fim)}` : day;
}

export default function PedidosPage() {
  const { data, error, isLoading, mutate } = useSWR<PedidoResumo[]>("/pedidos/meus", fetcher, {
    refreshInterval: 15_000,
  });
  const { repeat, busyId, error: repeatError } = useRepeatOrder();

  return (
    <>
      <PageHeader title="Meus pedidos" />

      {isLoading && (
        <div className="flex flex-col gap-3 px-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-neutro" />
          ))}
        </div>
      )}

      {error && (
        <div className="px-4">
          <Alert tone="error" title="Não foi possível carregar seus pedidos">
            <button type="button" onClick={() => mutate()} className="font-semibold text-ifma-azul underline">
              Tentar de novo
            </button>
          </Alert>
        </div>
      )}

      {data && data.length === 0 && (
        <EmptyState
          icon={<ShoppingBag />}
          title="Você ainda não fez pedidos"
          description="Seus pedidos aparecem aqui depois da primeira compra."
          action={
            <Link
              href="/cardapio"
              className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-acao px-5 font-semibold text-white"
            >
              <Utensils className="size-5" aria-hidden />
              Ver cardápio
            </Link>
          }
        />
      )}

      {data && data.length > 0 && (
        <div className="flex flex-col gap-3 px-4">
          {repeatError && <Alert tone="warning" title="Não deu para repetir o pedido">{repeatError}</Alert>}

          {data.map((pedido) => (
            <article key={pedido.id_pedido} className="rounded-2xl border border-borda bg-superficie p-4 shadow-sm">
              <Link href={`/pedidos/${pedido.id_pedido}`} className="block">
                <div className="flex items-start justify-between gap-2">
                  <OrderCode code={pedido.codigo} size="md" />
                  <StatusBadge status={pedido.status} />
                </div>
                <p className="mt-1 font-mono text-sm text-tinta-suave">{whenLabel(pedido)}</p>
                <p className="mt-2 text-sm">
                  {pedido.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(", ")} · {formatMoney(toNumber(pedido.total))}
                </p>
              </Link>
              {REPEATABLE.includes(pedido.status) && (
                <Button
                  variant="ghost"
                  fullWidth={false}
                  className="mt-2 -ml-3 h-11"
                  loading={busyId === pedido.id_pedido}
                  onClick={() => repeat(pedido)}
                >
                  Repetir pedido
                </Button>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
