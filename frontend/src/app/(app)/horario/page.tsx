"use client";

import { Clock, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { CategorySections } from "@/components/CategorySections";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { StickyAction } from "@/components/StickyAction";
import { fetcher } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { CANTINA } from "@/lib/config";
import { formatTime, formatTimeRange, toISODate } from "@/lib/format";
import { dayPeriod, PERIOD_ORDER } from "@/lib/sections";
import type { Janela } from "@/lib/types";

// Botão compacto: o número de vagas só aparece quando importa (quase cheio ou lotado).
function SlotButton({ janela, selected, onSelect }: { janela: Janela; selected: boolean; onSelect: () => void }) {
  const full = janela.estado === "LOTADA";
  const low = janela.estado === "QUASE_LOTADA";

  return (
    <button
      type="button"
      disabled={full}
      aria-pressed={selected}
      aria-label={`${formatTimeRange(janela.hora_inicio, janela.hora_fim)}${full ? ", lotado" : low ? `, ${janela.vagas} vagas` : ""}`}
      onClick={onSelect}
      className={cn(
        "flex min-h-16 flex-col items-center justify-center rounded-xl border px-1 py-2",
        full && "cursor-not-allowed border-transparent bg-neutro text-tinta-suave",
        !full && !selected && "border-tinta-suave/50 bg-superficie",
        low && !selected && "border-ifma-amarelo bg-amarelo-claro",
        selected && "border-2 border-ifma-azul bg-azul-claro text-ifma-azul",
      )}
    >
      <span className="font-mono text-lg font-semibold">{formatTime(janela.hora_inicio)}</span>
      {full && <span className="text-xs">Lotado</span>}
      {low && (
        <span className={cn("text-xs font-medium", !selected && "text-amarelo-texto")}>
          {janela.vagas} {janela.vagas === 1 ? "vaga" : "vagas"}
        </span>
      )}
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

  // Horários que já passaram do prazo de antecedência nem aparecem.
  const janelas = useMemo(
    () =>
      (data ?? [])
        .filter((j) => j.estado !== "ENCERRADA")
        .map((j) => ({ ...j, categoria: dayPeriod(j.hora_inicio) })),
    [data],
  );
  const selected = janelas.find((j) => j.id_janela === selectedId) ?? null;
  // O horário escolhido lotou (ou passou do prazo) enquanto o aluno olhava a tela.
  const lostSlot = selectedId !== null && data !== undefined && (!selected || selected.estado === "LOTADA");
  const anyAvailable = janelas.some((j) => j.disponivel);
  const range = selected ? formatTimeRange(selected.hora_inicio, selected.hora_fim) : null;

  return (
    <>
      <PageHeader title="Escolher horário" back />

      <div className="flex flex-col gap-4 px-4 pb-44">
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
          <div className="grid grid-cols-3 gap-2" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-neutro" />
            ))}
          </div>
        )}

        {data && !anyAvailable && (
          <EmptyState
            icon={<Clock />}
            title="Nenhum horário disponível hoje"
            description="Os horários de hoje já passaram ou lotaram. Faça seu pedido direto no balcão da cantina."
          />
        )}

        {data && anyAvailable && (
          <div>
            <h2 className="text-lg font-bold">Quando você quer retirar?</h2>
            <p className="text-sm text-tinta-suave">Escolha um horário com pelo menos 15 minutos de antecedência.</p>
            <CategorySections
              items={janelas}
              order={PERIOD_ORDER}
              listClassName="grid grid-cols-3 gap-2"
              renderItem={(janela) => (
                <SlotButton
                  key={janela.id_janela}
                  janela={janela}
                  selected={janela.id_janela === selectedId && !lostSlot}
                  onSelect={() => setSelectedId(janela.id_janela)}
                />
              )}
            />
          </div>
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
          // Avisos junto do botão: com muitos horários, no fim da lista ninguém veria.
          <div className="-mx-4 -mb-4 flex flex-col gap-2 border-t border-borda bg-fundo p-4">
            {lostSlot && <Alert tone="error" title="Esse horário não está mais disponível. Escolha outro." />}
            {!lostSlot && selected?.estado === "QUASE_LOTADA" && (
              <Alert tone="warning" title={`Restam ${selected.vagas} ${selected.vagas === 1 ? "vaga" : "vagas"} nesse horário`} />
            )}
            <Button
              disabled={!selected || lostSlot}
              onClick={() => {
                if (!selected) return;
                setSlot({ id_janela: selected.id_janela, hora_inicio: selected.hora_inicio, hora_fim: selected.hora_fim });
                router.push("/revisao");
              }}
            >
              {range && !lostSlot ? `Continuar · ${range}` : "Escolha um horário"}
            </Button>
          </div>
        )}
      </StickyAction>
    </>
  );
}
