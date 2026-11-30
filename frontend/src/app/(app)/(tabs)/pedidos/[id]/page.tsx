"use client";

import { AlertTriangle, CheckCircle2, Clock, Store, Utensils } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Card } from "@/components/Card";
import { OrderCode } from "@/components/OrderCode";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { ApiError, fetcher } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CANTINA } from "@/lib/config";
import { formatClock, formatMoney, formatTimeRange, toNumber } from "@/lib/format";
import { STATUS_LABEL, type Pedido, type StatusPedido } from "@/lib/types";

// Etapas normais do pedido, na ordem do protótipo.
const STEPS: StatusPedido[] = ["RECEBIDO", "EM_PREPARO", "PRONTO", "ENTREGUE"];
const FINAL: StatusPedido[] = ["ENTREGUE", "CANCELADO", "NAO_RETIRADO"];

function Timeline({ pedido }: { pedido: Pedido }) {
  const when = new Map(pedido.historico.map((h) => [h.status, h.ocorrido_em]));
  const rows: StatusPedido[] = [...STEPS];
  // Cancelado e não retirado entram no fim da linha do tempo, em vermelho.
  if (pedido.status === "CANCELADO" || pedido.status === "NAO_RETIRADO") {
    rows.splice(
      rows.findLastIndex((s) => when.has(s)) + 1,
      rows.length,
      pedido.status,
    );
  }

  return (
    <Card>
      <h2 className="text-lg font-bold">Andamento</h2>
      <ol className="mt-3 flex flex-col gap-3.5">
        {rows.map((status) => {
          const at = when.get(status);
          const bad = status === "CANCELADO" || status === "NAO_RETIRADO";
          const current = status === pedido.status;
          const Icon = bad ? AlertTriangle : at ? (current && status === "EM_PREPARO" ? Clock : CheckCircle2) : Clock;
          return (
            <li key={status} className="flex items-center gap-3">
              <Icon
                className={cn(
                  "size-6 shrink-0",
                  bad && "text-ifma-vermelho",
                  !bad && at && (current && status === "EM_PREPARO" ? "text-amarelo-texto" : "text-ifma-verde"),
                  !at && !bad && "text-tinta-suave",
                )}
                aria-hidden
              />
              <span className={cn("flex-1", bad && "text-ifma-vermelho", !at && !bad && "text-tinta-suave")}>
                {STATUS_LABEL[status]}
              </span>
              <span className="font-mono text-sm text-tinta-suave">{at ? formatClock(at) : "–"}</span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function PedidoView() {
  const { id } = useParams<{ id: string }>();
  const isNew = useSearchParams().get("novo") === "1";
  const { data: pedido, error, isLoading } = useSWR<Pedido>(`/pedidos/${id}`, fetcher, {
    // Acompanha o andamento sem recarregar a página, até o pedido chegar a um estado final.
    refreshInterval: (latest) => (latest && FINAL.includes(latest.status) ? 0 : 10_000),
  });

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <>
        <PageHeader title="Seu pedido" />
        <div className="px-4">
          <Alert tone="error" title={notFound ? "Pedido não encontrado" : "Não foi possível carregar o pedido"} />
        </div>
      </>
    );
  }

  if (isLoading || !pedido) {
    return (
      <>
        <PageHeader title="Seu pedido" />
        <div className="mx-4 h-40 animate-pulse rounded-2xl bg-neutro" aria-busy="true" />
      </>
    );
  }

  const summary = pedido.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(", ");
  const canceledAt = pedido.historico.find((h) => h.status === "CANCELADO")?.ocorrido_em;
  const done = pedido.status === "ENTREGUE" || pedido.status === "CANCELADO";

  return (
    <>
      <PageHeader title={isNew && pedido.status === "RECEBIDO" ? "Pedido confirmado" : "Seu pedido"} />

      <div className="flex flex-col gap-3 px-4">
        {pedido.status === "PRONTO" && (
          <Card raised className="flex items-center gap-3 p-3.5">
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-verde-claro text-ifma-verde-escuro">
              <CheckCircle2 className="size-6" aria-hidden />
            </div>
            <div>
              <p className="text-xs text-tinta-suave">IFome · agora</p>
              <p className="font-medium">Seu pedido está pronto. Retire no {CANTINA.local.split(" · ")[0].toLowerCase()}.</p>
            </div>
          </Card>
        )}

        <Card raised>
          <p className="text-xs text-tinta-suave">Código do pedido</p>
          <div className="mt-1 flex items-center justify-between gap-2 border-b border-borda pb-3">
            <OrderCode code={pedido.codigo} />
            <StatusBadge status={pedido.status} />
          </div>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <p className="flex items-center gap-2">
              <Store className="size-5" aria-hidden />
              {CANTINA.local}
            </p>
            {pedido.janela && (
              <p className="flex items-center gap-2 font-mono">
                <Clock className="size-5" aria-hidden />
                {formatTimeRange(pedido.janela.hora_inicio, pedido.janela.hora_fim)}
              </p>
            )}
          </div>
        </Card>

        {pedido.status === "CANCELADO" && (
          <Alert tone="error" title="Pedido cancelado">
            {canceledAt ? `Cancelado às ${formatClock(canceledAt)}. ` : ""}
            {pedido.motivo_cancelamento ? `${pedido.motivo_cancelamento} ` : ""}Nada foi cobrado.
          </Alert>
        )}

        <Timeline pedido={pedido} />

        <p className="text-xs text-tinta-suave">
          {summary} · {formatMoney(toNumber(pedido.total))} · pagamento no balcão
        </p>

        {done && (
          <Link
            href="/cardapio"
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl border border-tinta-suave/50 bg-superficie px-5 font-semibold"
          >
            <Utensils className="size-5" aria-hidden />
            Fazer novo pedido
          </Link>
        )}
      </div>
    </>
  );
}

export default function PedidoPage() {
  // useSearchParams exige Suspense no build do Next.
  return (
    <Suspense fallback={<div className="mx-4 mt-6 h-40 animate-pulse rounded-2xl bg-neutro" aria-busy="true" />}>
      <PedidoView />
    </Suspense>
  );
}
