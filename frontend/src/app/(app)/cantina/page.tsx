"use client";

import { CheckCircle2, ClipboardList, Clock, Loader2, RefreshCw, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { ScrollRow } from "@/components/ScrollRow";
import { DeliveryByCode } from "@/components/cantina/DeliveryByCode";
import { OrderQueueCard } from "@/components/cantina/OrderQueueCard";
import { fetcher } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDayMonth, toISODate } from "@/lib/format";
import type { PedidoCantina, StatusPedido } from "@/lib/types";

type Filtro = "FILA" | "RECEBIDO" | "EM_PREPARO" | "PRONTO" | "ENCERRADOS";

const FILTROS: Array<{ value: Filtro; label: string }> = [
  { value: "FILA", label: "Na fila" },
  { value: "RECEBIDO", label: "Recebidos" },
  { value: "EM_PREPARO", label: "Em preparo" },
  { value: "PRONTO", label: "Prontos" },
  { value: "ENCERRADOS", label: "Encerrados" },
];

const ACTIVE: StatusPedido[] = ["RECEBIDO", "EM_PREPARO", "PRONTO"];
const FINAL: StatusPedido[] = ["ENTREGUE", "CANCELADO", "NAO_RETIRADO"];

function StatTile({
  label,
  value,
  Icon,
  className,
}: {
  label: string;
  value: number;
  Icon: typeof Clock;
  className: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-borda bg-superficie p-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-tinta-suave">{label}</span>
        <Icon className="size-4 text-tinta-suave" aria-hidden />
      </div>
      <p className="mt-1 text-2xl font-bold leading-none">{value}</p>
    </div>
  );
}

export default function CantinaPage() {
  const [filtro, setFiltro] = useState<Filtro>("FILA");
  const [busca, setBusca] = useState("");
  const { data, error, isLoading, isValidating, mutate } = useSWR<PedidoCantina[]>(
    `/pedidos?data=${toISODate()}`,
    fetcher,
    { refreshInterval: 5_000, keepPreviousData: true },
  );

  const pedidos = data ?? [];
  const counts = useMemo(() => {
    const result: Record<StatusPedido, number> = {
      RECEBIDO: 0,
      EM_PREPARO: 0,
      PRONTO: 0,
      ENTREGUE: 0,
      CANCELADO: 0,
      NAO_RETIRADO: 0,
    };
    for (const pedido of pedidos) result[pedido.status] += 1;
    return result;
  }, [pedidos]);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return pedidos.filter((pedido) => {
      if (filtro === "FILA" && !ACTIVE.includes(pedido.status)) return false;
      if (filtro === "ENCERRADOS" && !FINAL.includes(pedido.status)) return false;
      if (filtro === "RECEBIDO" && pedido.status !== "RECEBIDO") return false;
      if (filtro === "EM_PREPARO" && pedido.status !== "EM_PREPARO") return false;
      if (filtro === "PRONTO" && pedido.status !== "PRONTO") return false;
      if (!termo) return true;
      return `${pedido.codigo} ${pedido.cliente_nome ?? ""} ${pedido.cliente_matricula ?? ""}`
        .toLowerCase()
        .includes(termo);
    });
  }, [pedidos, filtro, busca]);

  const todayLabel = formatDayMonth(toISODate());

  return (
    <>
      <PageHeader
        title="Fila da cantina"
        subtitle={`${todayLabel} · atualiza sozinha a cada 5 s`}
        action={
          <button
            type="button"
            onClick={() => mutate()}
            aria-label="Atualizar fila agora"
            className="grid size-10 place-items-center rounded-full border border-tinta-suave/50 bg-superficie text-tinta"
          >
            {isValidating ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="size-4" aria-hidden />
            )}
          </button>
        }
      />

      <div className="flex flex-col gap-3 px-4 pb-24">
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Recebidos" value={counts.RECEBIDO} Icon={ClipboardList} className="border-l-4 border-l-ifma-azul" />
          <StatTile label="Em preparo" value={counts.EM_PREPARO} Icon={UtensilsCrossed} className="border-l-4 border-l-ifma-amarelo" />
          <StatTile label="Prontos" value={counts.PRONTO} Icon={CheckCircle2} className="border-l-4 border-l-ifma-verde" />
          <StatTile label="Entregues hoje" value={counts.ENTREGUE} Icon={CheckCircle2} className="border-l-4 border-l-tinta-suave" />
        </div>

        <DeliveryByCode onDelivered={() => mutate()} />

        <Input
          type="search"
          aria-label="Buscar pedido por código ou aluno"
          placeholder="Buscar por código ou aluno"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
        />

        <ScrollRow className="-mx-4 px-4 pb-1" role="tablist" aria-label="Filtrar pedidos">
          {FILTROS.map(({ value, label }) => {
            const selected = filtro === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFiltro(value)}
                className={cn(
                  "h-10 shrink-0 rounded-full border px-4 text-sm font-semibold",
                  selected
                    ? "border-2 border-ifma-verde-escuro bg-verde-claro text-ifma-verde-escuro"
                    : "border-tinta-suave/60 bg-superficie text-tinta",
                )}
              >
                {label}
              </button>
            );
          })}
        </ScrollRow>

        {error && (
          <Alert tone="error" title="Não foi possível carregar a fila">
            <button type="button" onClick={() => mutate()} className="font-semibold text-ifma-azul underline">
              Tentar de novo
            </button>
          </Alert>
        )}

        {isLoading && (
          <div className="flex flex-col gap-3" aria-busy="true">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-44 animate-pulse rounded-2xl bg-neutro" />
            ))}
          </div>
        )}

        {!isLoading && !error && visiveis.length === 0 && (
          <EmptyState
            icon={<UtensilsCrossed />}
            title={busca.trim() ? "Nenhum pedido encontrado" : "Nada por aqui agora"}
            description={
              busca.trim()
                ? "Confira o código ou o nome do aluno e tente de novo."
                : "Os pedidos novos aparecem nesta tela automaticamente."
            }
          />
        )}

        <div className="flex flex-col gap-3">
          {visiveis.map((pedido) => (
            <OrderQueueCard key={pedido.id_pedido} pedido={pedido} onChanged={() => mutate()} />
          ))}
        </div>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-tinta-suave">
          <Clock className="size-3.5" aria-hidden />
          A tela do aluno acompanha o status em tempo real.
          {isValidating && <span className="sr-only">Atualizando…</span>}
        </p>
      </div>
    </>
  );
}
