"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { formatTimeRange } from "@/lib/format";
import type { PedidoResumo } from "@/lib/types";
import { Card } from "./Card";
import { OrderCode } from "./OrderCode";
import { StatusBadge } from "./StatusBadge";

// Pedidos de hoje em andamento, no topo do cardápio ("Seu pedido · retirada 09:40–09:55 · A-042").
export function ActiveOrders() {
  const { data } = useSWR<PedidoResumo[]>("/pedidos/meus?ativo=true", fetcher, { refreshInterval: 15_000 });
  if (!data || data.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {data.map((pedido) => (
        <Card key={pedido.id_pedido} raised className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-tinta-suave">
              Seu pedido{pedido.janela && ` · retirada ${formatTimeRange(pedido.janela.hora_inicio, pedido.janela.hora_fim)}`}
            </p>
            <OrderCode code={pedido.codigo} size="md" className="block" />
            <div className="mt-1">
              <StatusBadge status={pedido.status} />
            </div>
          </div>
          <Link href={`/pedidos/${pedido.id_pedido}`} className="shrink-0 text-lg font-semibold text-ifma-azul">
            Ver pedido
          </Link>
        </Card>
      ))}
    </div>
  );
}
