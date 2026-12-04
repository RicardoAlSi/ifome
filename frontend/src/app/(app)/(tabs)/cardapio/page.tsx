"use client";

import { Clock } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { ActiveOrders } from "@/components/ActiveOrders";
import { Alert } from "@/components/Alert";
import { CartBar } from "@/components/CartBar";
import { CategorySections } from "@/components/CategorySections";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { ProductCard } from "@/components/ProductCard";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { CANTINA, isCantinaOpen } from "@/lib/config";
import { fetcher } from "@/lib/api";
import { firstName, greeting } from "@/lib/format";
import type { Produto } from "@/lib/types";

export default function CardapioPage() {
  const { user } = useAuth();
  const { add } = useCart();
  // O backend já entrega só o que está ativo e dentro do horário de venda; atualiza a cada 30 s.
  const { data, error, isLoading, mutate } = useSWR<Produto[]>("/produtos", fetcher, { refreshInterval: 30_000 });
  const [busca, setBusca] = useState("");

  const open = isCantinaOpen();
  const title = `${greeting()}, ${firstName(user?.nome ?? "")}`;
  const subtitle = open
    ? `${CANTINA.nome} · aberta até ${CANTINA.fechaHora}h`
    : `${CANTINA.nome} · fechada agora`;

  // A busca é o único filtro; as categorias viram seções da mesma lista.
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (data ?? []).filter((p) => !termo || `${p.nome} ${p.descricao ?? ""}`.toLowerCase().includes(termo));
  }, [data, busca]);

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

        <div className="pb-20">
          <CategorySections
            items={visiveis}
            renderItem={(produto) => (
              <ProductCard key={produto.id_produto} produto={produto} onAdd={(p) => add(p, 1)} />
            )}
          />
        </div>
      </div>

      <CartBar />
    </>
  );
}
