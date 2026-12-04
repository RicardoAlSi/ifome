"use client";

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Loader2,
  Package,
  PackageX,
  RefreshCw,
  ShoppingBag,
  TriangleAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { CategorySections } from "@/components/CategorySections";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { ScrollRow } from "@/components/ScrollRow";
import { StockProductCard } from "@/components/cantina/StockProductCard";
import { fetcher } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatElapsed, formatMoney } from "@/lib/format";
import { stockLevel, type NivelEstoque } from "@/lib/stock";
import type { EstoqueResponse, MovimentacaoEstoque, TipoMovimentacao } from "@/lib/types";

// Filtros de situação são opcionais (tocar de novo desliga); as categorias são seções da lista.
type Filtro = "BAIXOS" | "ESGOTADOS";

const FILTROS: Array<{ value: Filtro; label: string }> = [
  { value: "BAIXOS", label: "Só estoque baixo" },
  { value: "ESGOTADOS", label: "Só esgotados" },
];

const movementStyle: Record<TipoMovimentacao, { Icon: typeof Package; className: string; label: string }> = {
  ENTRADA: { Icon: ArrowDownToLine, className: "bg-verde-claro text-ifma-verde-escuro", label: "Entrada" },
  SAIDA: { Icon: ArrowUpFromLine, className: "bg-azul-claro text-ifma-azul", label: "Saída" },
  PERDA: { Icon: TriangleAlert, className: "bg-vermelho-claro text-ifma-vermelho", label: "Perda" },
  VENDA: { Icon: ShoppingBag, className: "bg-neutro text-tinta-suave", label: "Venda" },
};

function MovementRow({ movement }: { movement: MovimentacaoEstoque }) {
  const { Icon, className, label } = movementStyle[movement.tipo];
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl", className)}>
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {movement.produto} · {movement.quantidade} un.
        </p>
        <p className="text-xs text-tinta-suave">
          {label}
          {movement.motivo ? ` · ${movement.motivo}` : ""}
        </p>
      </div>
      <span className="shrink-0 text-right text-xs text-tinta-suave">
        {formatElapsed(movement.ocorrido_em)}
        <br />
        <span className="text-[11px]">{movement.usuario.split(" ")[0]}</span>
      </span>
    </li>
  );
}

function SummaryTile({
  label,
  value,
  Icon,
  tone,
}: {
  label: string;
  value: string | number;
  Icon: typeof Package;
  tone: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-borda bg-superficie p-3", tone)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-tinta-suave">{label}</span>
        <Icon className="size-4 text-tinta-suave" aria-hidden />
      </div>
      <p className="mt-1 text-2xl font-bold leading-none">{value}</p>
    </div>
  );
}

export default function EstoquePage() {
  const [filtro, setFiltro] = useState<Filtro | null>(null);
  const [busca, setBusca] = useState("");
  const [showAll, setShowAll] = useState(false);
  const { data, error, isLoading, isValidating, mutate } = useSWR<EstoqueResponse>("/estoque", fetcher, {
    refreshInterval: 15_000,
    keepPreviousData: true,
  });

  const produtos = data?.produtos ?? [];
  const resumo = useMemo(() => {
    const byLevel: Record<NivelEstoque, number> = { OK: 0, BAIXO: 0, ESGOTADO: 0 };
    for (const produto of produtos) byLevel[stockLevel(produto)] += 1;
    // Itens sem contagem de unidades não têm saldo para valorar.
    const valor = produtos
      .filter((produto) => produto.controla_estoque !== false)
      .reduce((total, produto) => total + produto.estoque * Number(produto.preco), 0);
    return { ...byLevel, valor };
  }, [produtos]);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const order: Record<NivelEstoque, number> = { ESGOTADO: 0, BAIXO: 1, OK: 2 };
    return produtos
      .filter((produto) => {
        const level = stockLevel(produto);
        if (filtro === "BAIXOS" && level !== "BAIXO") return false;
        if (filtro === "ESGOTADOS" && level !== "ESGOTADO") return false;
        if (!termo) return true;
        return `${produto.nome} ${produto.categoria}`.toLowerCase().includes(termo);
      })
      .sort((a, b) => order[stockLevel(a)] - order[stockLevel(b)] || a.nome.localeCompare(b.nome, "pt-BR"));
  }, [produtos, filtro, busca]);

  const movimentacoes = data?.movimentacoes ?? [];
  const visibleMovements = showAll ? movimentacoes : movimentacoes.slice(0, 8);

  return (
    <>
      <PageHeader
        title="Estoque"
        subtitle="Entradas, saídas, perdas e saldo por item"
        action={
          <button
            type="button"
            onClick={() => mutate()}
            aria-label="Atualizar estoque agora"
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
          <SummaryTile label="Itens cadastrados" value={produtos.length} Icon={Package} tone="border-l-4 border-l-ifma-azul" />
          <SummaryTile label="Estoque baixo" value={resumo.BAIXO} Icon={TriangleAlert} tone="border-l-4 border-l-ifma-amarelo" />
          <SummaryTile label="Esgotados" value={resumo.ESGOTADO} Icon={PackageX} tone="border-l-4 border-l-ifma-vermelho" />
          <SummaryTile
            label="Movimentações hoje"
            value={data?.movimentacoes_hoje ?? 0}
            Icon={ArrowDownToLine}
            tone="border-l-4 border-l-ifma-verde"
          />
        </div>

        <p className="rounded-2xl bg-verde-claro px-4 py-3 text-sm text-ifma-verde-escuro">
          Valor parado no estoque: <strong>{formatMoney(resumo.valor)}</strong>
        </p>

        <Input
          type="search"
          aria-label="Buscar produto no estoque"
          placeholder="Buscar produto ou categoria"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
        />

        <ScrollRow className="-mx-4 px-4" role="group" aria-label="Filtrar por situação">
          {FILTROS.map(({ value, label }) => {
            const selected = filtro === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => setFiltro(selected ? null : value)}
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
          <Alert tone="error" title="Não foi possível carregar o estoque">
            <button type="button" onClick={() => mutate()} className="font-semibold text-ifma-azul underline">
              Tentar de novo
            </button>
          </Alert>
        )}

        {isLoading && (
          <div className="flex flex-col gap-3" aria-busy="true">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-32 animate-pulse rounded-2xl bg-neutro" />
            ))}
          </div>
        )}

        {!isLoading && !error && visiveis.length === 0 && (
          <EmptyState
            icon={<Package />}
            title={busca.trim() ? "Nenhum item encontrado" : "Nada nesse filtro"}
            description={
              busca.trim()
                ? "Tente outro nome de produto ou categoria."
                : filtro === "BAIXOS"
                  ? "Nenhum produto está no estoque mínimo. Bom sinal!"
                  : "Nenhum produto está esgotado agora."
            }
          />
        )}

        <CategorySections
          items={visiveis}
          renderItem={(produto) => (
            <StockProductCard key={produto.id_produto} produto={produto} onChanged={() => mutate()} />
          )}
        />

        <section className="rounded-2xl border border-borda bg-superficie p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Movimentações recentes</h2>
            <span className="text-xs text-tinta-suave">mais novas primeiro</span>
          </div>

          {movimentacoes.length === 0 ? (
            <p className="mt-3 text-sm text-tinta-suave">
              Ainda não há movimentações. As vendas e os ajustes manuais aparecem aqui.
            </p>
          ) : (
            <>
              <ul className="mt-1 divide-y divide-borda">
                {visibleMovements.map((movement) => (
                  <MovementRow key={movement.id_movimentacao} movement={movement} />
                ))}
              </ul>
              {movimentacoes.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAll((value) => !value)}
                  className="mt-2 text-sm font-semibold text-ifma-azul"
                >
                  {showAll ? "Mostrar menos" : `Ver todas (${movimentacoes.length})`}
                </button>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
