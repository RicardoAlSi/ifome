"use client";

import { Clock, ShoppingBag, Utensils } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { QuantityStepper } from "@/components/QuantityStepper";
import { StickyAction } from "@/components/StickyAction";
import { AvailabilityBadge } from "@/components/StatusBadge";
import { ApiError, fetcher } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { MAX_QTY_PER_ITEM } from "@/lib/config";
import { formatHourLabel, formatMoney, formatSaleWindow, toNumber } from "@/lib/format";
import type { Produto } from "@/lib/types";

export default function ProdutoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { add } = useCart();
  const { data: produto, error, isLoading } = useSWR<Produto>(`/produtos/${id}`, fetcher);
  const [quantidade, setQuantidade] = useState(1);

  const soldOut = produto?.disponibilidade === "ESGOTADO";
  const max = produto ? Math.min(MAX_QTY_PER_ITEM, produto.estoque) : 1;

  // Garante que a quantidade escolhida nunca passa do estoque quando ele muda.
  useEffect(() => {
    if (produto) setQuantidade((q) => (soldOut ? 0 : Math.min(Math.max(q, 1), max)));
  }, [produto, soldOut, max]);

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <>
        <PageHeader title="Produto" back />
        <div className="px-4">
          <Alert tone="error" title={notFound ? "Produto não encontrado" : "Não foi possível carregar o produto"} />
        </div>
      </>
    );
  }

  if (isLoading || !produto) {
    return (
      <>
        <PageHeader title=" " back />
        <div className="mx-4 h-56 animate-pulse rounded-3xl bg-neutro" aria-busy="true" />
      </>
    );
  }

  const horario = formatSaleWindow(produto.horario_inicio, produto.horario_fim);
  // No protótipo, itens de café da manhã dizem "Servido das…"; aqui vale o texto genérico de venda.
  const horarioTexto = horario.startsWith("Das") ? `Vendido ${horario.replace("Das", "das")}` : horario;
  const subtotal = toNumber(produto.preco) * quantidade;

  return (
    <>
      <PageHeader title={produto.categoria} back />

      <div className="flex flex-col gap-3 px-4 pb-44">
        <div className="grid h-56 place-items-center overflow-hidden rounded-3xl bg-neutro text-tinta-suave">
          {produto.foto ? (
            // eslint-disable-next-line @next/next/no-img-element -- fotos vêm de URLs arbitrárias do cadastro
            <img src={produto.foto} alt={produto.nome} className="size-full object-cover" />
          ) : (
            <Utensils className="size-12" aria-hidden />
          )}
        </div>

        <div className="flex items-start justify-between gap-3">
          <h2 className={soldOut ? "text-3xl font-bold text-tinta-suave" : "text-3xl font-bold"}>{produto.nome}</h2>
          <span className="pt-2 text-lg font-bold whitespace-nowrap">{formatMoney(produto.preco)}</span>
        </div>

        <div>
          <AvailabilityBadge disponibilidade={produto.disponibilidade} estoque={produto.estoque} />
        </div>

        {produto.descricao && <p className="text-tinta-suave">{produto.descricao}</p>}

        <p className="flex items-center gap-2 text-sm">
          <Clock className="size-5" aria-hidden />
          {horarioTexto}
        </p>

        {produto.disponibilidade === "ULTIMAS_UNIDADES" && (
          <Alert tone="warning" title={`Restam ${produto.estoque} unidades`}>
            Peça agora para garantir a sua.
          </Alert>
        )}
        {soldOut && (
          <Alert tone="error" title={`${produto.nome} esgotado hoje`}>
            Volte amanhã
            {produto.horario_inicio ? ` a partir das ${formatHourLabel(produto.horario_inicio)}` : ""} ou escolha outro item.
          </Alert>
        )}
      </div>

      <StickyAction>
        <div className="mb-3 flex items-center justify-between">
          <span className={soldOut ? "text-lg font-semibold text-tinta-suave" : "text-lg font-semibold"}>Quantidade</span>
          <QuantityStepper
            value={quantidade}
            onChange={setQuantidade}
            min={soldOut ? 0 : 1}
            max={soldOut ? 0 : max}
            label={produto.nome}
          />
        </div>
        <Button
          disabled={soldOut}
          icon={!soldOut && <ShoppingBag className="size-5" aria-hidden />}
          onClick={() => {
            add(produto, quantidade);
            router.back();
          }}
        >
          {soldOut ? "Esgotado hoje" : `Adicionar · ${formatMoney(subtotal)}`}
        </Button>
      </StickyAction>
    </>
  );
}
