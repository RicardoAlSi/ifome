"use client";

import { Clock, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { StickyAction } from "@/components/StickyAction";
import { fetcher } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { CANTINA } from "@/lib/config";
import { formatTimeRange, toISODate } from "@/lib/format";
import type { Janela } from "@/lib/types";

function SlotButton({ janela, selected, onSelect }: { janela: Janela; selected: boolean; onSelect: () => void }) {
  const full = janela.estado === "LOTADA";
  const low = janela.estado === "QUASE_LOTADA";
  const filled = Math.min(100, Math.round((janela.ocupadas / janela.limite_pedidos) * 100));

  return (
    <button
      type="button"
      disabled={full}
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-2 rounded-2xl border p-4 text-left",
        full && "cursor-not-allowed border-transparent bg-neutro text-tinta-suave",
        !full && !selected && "border-tinta-suave/50 bg-superficie",
        selected && "border-2 border-ifma-azul bg-azul-claro text-ifma-azul",
      )}
    >
      <span className="font-mono text-base font-semibold">{formatTimeRange(janela.hora_inicio, janela.hora_fim)}</span>
      <span className={cn("text-sm", low && !selected && "font-medium text-amarelo-texto")}>
        {full ? "Lotado" : `${janela.vagas} ${janela.vagas === 1 ? "vaga" : "vagas"}`}
      </span>
      <span className="h-1.5 w-full overflow-hidden rounded-full bg-neutro" aria-hidden>
        <span
          className={cn("block h-full rounded-full", full ? "bg-tinta-suave/60" : low ? "bg-ifma-amarelo" : "bg-ifma-verde")}
          style={{ width: `${full ? 100 : filled}%` }}
        />
      </span>
    </button>
  );
}

export default function HorarioPage() {
  const router = useRouter();
  const { items, slot, setSlot, ready } = useCart();
  const { data, error, isLoading, mutate } = useSWR<Janela[]>(`/janelas?data=${toISODate()}`, fetcher, {
    refreshInterval: 10_000,
  });
  const [selectedId, setSelectedId] = useState<number | null>(slot?.id_janela ?? null);

  // Sem itens não há o que agendar.
  useEffect(() => {
    if (ready && items.length === 0) router.replace("/carrinho");
  }, [ready, items.length, router]);

  // Janelas que já passaram do prazo de antecedência nem aparecem.
  const janelas = useMemo(() => (data ?? []).filter((j) => j.estado !== "ENCERRADA"), [data]);
  const selected = janelas.find((j) => j.id_janela === selectedId) ?? null;
  // A janela escolhida lotou (ou sumiu) enquanto o aluno olhava a tela.
  const lostSlot = selectedId !== null && data !== undefined && (!selected || selected.estado === "LOTADA");
  const lostLabel = slot && slot.id_janela === selectedId ? formatTimeRange(slot.hora_inicio, slot.hora_fim) : null;
  const anyAvailable = janelas.some((j) => j.disponivel);

  return (
    <>
      <PageHeader title="Escolher horário" back />

      <div className="flex flex-col gap-4 px-4 pb-28">
        <Card className="flex items-center gap-3 p-3.5">
          <Store className="size-7 text-ifma-verde-escuro" aria-hidden />
          <div>
            <p className="text-xs text-tinta-suave">Local de retirada</p>
            <p className="text-lg font-semibold">{CANTINA.local}</p>
          </div>
        </Card>

        {error && (
          <Alert tone="error" title="Não foi possível carregar os horários">
            <button type="button" onClick={() => mutate()} className="font-semibold text-ifma-azul underline">
              Tentar de novo
            </button>
          </Alert>
        )}

        {isLoading && (
          <div className="grid grid-cols-2 gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-neutro" />
            ))}
          </div>
        )}

        {data && !anyAvailable && (
          <EmptyState
            icon={<Clock />}
            title="Nenhum horário com vagas hoje"
            description="Todos os horários lotaram. Faça seu pedido direto no balcão da cantina."
          />
        )}

        {data && anyAvailable && (
          <>
            <div>
              <h2 className="text-lg font-bold">Horários de hoje</h2>
              <p className="text-xs text-tinta-suave">
                Cada horário tem 15 minutos e até 30 pedidos. Peça até 30 minutos antes.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {janelas.map((janela) => (
                <SlotButton
                  key={janela.id_janela}
                  janela={janela}
                  selected={janela.id_janela === selectedId && !lostSlot}
                  onSelect={() => setSelectedId(janela.id_janela)}
                />
              ))}
            </div>

            {lostSlot && (
              <Alert tone="error" title="Esse horário lotou. Escolha outro.">
                {lostLabel ? `${lostLabel} atingiu o limite de 30 pedidos.` : "Ele não aceita mais pedidos."}
              </Alert>
            )}
            {!lostSlot && selected?.estado === "QUASE_LOTADA" && (
              <Alert tone="warning" title={`Restam ${selected.vagas} ${selected.vagas === 1 ? "vaga" : "vagas"} nesse horário`}>
                Confirme logo para garantir sua vaga.
              </Alert>
            )}
          </>
        )}
      </div>

      <StickyAction>
        {data && !anyAvailable ? (
          <Link
            href="/carrinho"
            className="flex h-13 w-full items-center justify-center rounded-xl border border-tinta-suave/50 bg-superficie px-5 font-semibold"
          >
            Voltar ao carrinho
          </Link>
        ) : (
          <Button
            disabled={!selected || lostSlot}
            onClick={() => {
              if (!selected) return;
              setSlot({ id_janela: selected.id_janela, hora_inicio: selected.hora_inicio, hora_fim: selected.hora_fim });
              router.push("/revisao");
            }}
          >
            Continuar
          </Button>
        )}
      </StickyAction>
    </>
  );
}
