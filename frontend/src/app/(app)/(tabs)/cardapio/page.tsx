"use client";

import { Clock } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { ActiveOrders } from "@/components/ActiveOrders";
import { Alert } from "@/components/Alert";
import { CartBar } from "@/components/CartBar";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { ProductCard } from "@/components/ProductCard";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { CANTINA, isCantinaOpen } from "@/lib/config";
import { fetcher } from "@/lib/api";
import { firstName, greeting } from "@/lib/format";
import type { Produto } from "@/lib/types";

export default function CardapioPage() {
  const { user } = useAuth();
  const { add } = useCart();
  // O backend já entrega só o que está ativo e dentro do horário de venda; atualiza a cada 30 s.
  const { data, error, isLoading, mutate } = useSWR<Produto[]>("/produtos", fetcher, { refreshInterval: 30_000 });
  const [categoria, setCategoria] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const open = isCantinaOpen();
  const title = `${greeting()}, ${firstName(user?.nome ?? "")}`;
  const subtitle = open
    ? `${CANTINA.nome} · aberta até ${CANTINA.fechaHora}h`
    : `${CANTINA.nome} · fechada agora`;

  const categorias = useMemo(() => [...new Set((data ?? []).map((p) => p.categoria))], [data]);
  const ativa = categoria && categorias.includes(categoria) ? categoria : (categorias[0] ?? null);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (termo) {
      // Buscando, procura em todas as categorias.
      return (data ?? []).filter((p) => `${p.nome} ${p.descricao ?? ""}`.toLowerCase().includes(termo));
    }
    return (data ?? []).filter((p) => p.categoria === ativa);
  }, [data, busca, ativa]);

  if (!open) {
    return (
      <>
        <PageHeader title={title} subtitle={subtitle} />
        <EmptyState
          icon={<Clock />}
          title="O cardápio volta amanhã"
          description={`A cantina abre às ${CANTINA.abreHora}h. Os itens aparecem aqui no horário de venda de cada um.`}
          action={
            <Link
              href="/pedidos"
              className="mx-auto flex h-12 w-fit items-center rounded-xl border border-tinta-suave/50 bg-superficie px-6 font-semibold"
            >
              Ver meus pedidos
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />

      <div className="flex flex-col gap-3 px-4">
        <ActiveOrders />
        <Input type="search" aria-label="Buscar no cardápio" placeholder="Buscar no cardápio" value={busca} onChange={(e) => setBusca(e.target.value)} />

        {categorias.length > 0 && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Categorias">
            {categorias.map((nome) => {
              const selected = !busca.trim() && nome === ativa;
              return (
                <button
                  key={nome}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setCategoria(nome);
                    setBusca("");
                  }}
                  className={cn(
                    "h-11 shrink-0 rounded-full border px-4 text-sm font-semibold",
                    selected ? "border-2 border-ifma-azul bg-azul-claro text-ifma-azul" : "border-tinta-suave/60 bg-superficie",
                  )}
                >
                  {nome}
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <Alert tone="error" title="Não foi possível carregar o cardápio">
            <button type="button" onClick={() => mutate()} className="font-semibold text-ifma-azul underline">
              Tentar de novo
            </button>
          </Alert>
        )}

        {isLoading && (
          <div className="flex flex-col gap-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-neutro" />
            ))}
          </div>
        )}

        {!isLoading && !error && visiveis.length === 0 && (
          <p className="py-10 text-center text-tinta-suave">
            {busca.trim() ? "Nenhum item encontrado para essa busca." : "Nenhum item disponível agora."}
          </p>
        )}

        <div className="flex flex-col gap-3 pb-20">
          {visiveis.map((produto) => (
            <ProductCard key={produto.id_produto} produto={produto} onAdd={(p) => add(p, 1)} />
          ))}
        </div>
      </div>

      <CartBar />
    </>
  );
}
