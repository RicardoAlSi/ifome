"use client";

import { CheckCircle2, Clock, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { PageHeader } from "@/components/PageHeader";
import { PaymentPicker, type FormaPagamento } from "@/components/PaymentPicker";
import { PixCharge } from "@/components/PixCharge";
import { StickyAction } from "@/components/StickyAction";
import { api, ApiError } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { CANTINA } from "@/lib/config";
import { formatMoney, formatTimeRange } from "@/lib/format";
import { createDemoPix, useRemaining, type PixSession } from "@/lib/pix";
import type { CodigoErro, Pedido } from "@/lib/types";

type Failure = { codigo?: CodigoErro | string; message: string; nome?: string };

export default function RevisaoPage() {
  const router = useRouter();
  const { items, total, slot, clear, ready } = useCart();
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [pagamento, setPagamento] = useState<FormaPagamento | null>(null);
  // Cobrança Pix (simulada): criada ao escolher Pix; trocar de forma e voltar mantém o mesmo prazo.
  const [pix, setPix] = useState<PixSession | null>(null);
  const remaining = useRemaining(pix?.expiresAt ?? null);
  const pixExpired = pagamento === "Pix" && remaining === 0;
  const newPix = () => setPix(createDemoPix(Math.round(total * 100)));
  const choosePayment = (forma: FormaPagamento) => {
    setPagamento(forma);
    if (forma === "Pix" && !pix) newPix();
  };
  // Depois de confirmar o carrinho é esvaziado; este sinal evita o redirecionamento de "carrinho vazio".
  const confirmed = useRef(false);

  useEffect(() => {
    if (!ready || confirmed.current) return;
    if (items.length === 0) router.replace("/carrinho");
    else if (!slot) router.replace("/horario");
  }, [ready, items.length, slot, router]);

  if (!slot || items.length === 0) return <PageHeader title="Revisar pedido" back />;

  const slotLost = failure?.codigo === "JANELA_LOTADA" || failure?.codigo === "FORA_DA_ANTECEDENCIA";
  const stockProblem = failure?.codigo === "ESTOQUE_INSUFICIENTE" || failure?.codigo === "PRODUTO_INDISPONIVEL";
  const tooManyActive = failure?.codigo === "LIMITE_PEDIDOS_ATIVOS";
  const range = formatTimeRange(slot.hora_inicio, slot.hora_fim);

  const confirm = async () => {
    // Confere o prazo no momento do toque, não só pelo último segundo desenhado.
    if (pagamento === "Pix" && (!pix || Date.now() >= pix.expiresAt)) return;
    setSending(true);
    setFailure(null);
    try {
      // O servidor define aluno, preços e total; daqui vão só janela, itens e forma de pagamento.
      const pedido = await api<Pedido>("/pedidos", {
        method: "POST",
        json: {
          id_janela: slot.id_janela,
          itens: items.map((i) => ({ id_produto: i.id_produto, quantidade: i.quantidade })),
          forma_pagamento: pagamento,
        },
      });
      confirmed.current = true;
      clear();
      router.replace(`/pedidos/${pedido.id_pedido}?novo=1`);
    } catch (e) {
      setSending(false);
      if (e instanceof ApiError) {
        const detalhes = e.detalhes as { nome?: string } | undefined;
        setFailure({ codigo: e.codigo, message: e.message, nome: detalhes?.nome });
      } else {
        setFailure({ message: "Não foi possível enviar o pedido. Tente de novo." });
      }
    }
  };

  return (
    <>
      <PageHeader title="Revisar pedido" back />

      <div className="flex flex-col gap-3 px-4 pb-32">
        {slotLost && (
          <Alert tone="error" title={`O horário ${range} ${failure?.codigo === "JANELA_LOTADA" ? "lotou agora" : "não aceita mais pedidos"}`}>
            Escolha outro horário para confirmar seu pedido.
          </Alert>
        )}
        {stockProblem && (
          <Alert tone="error" title={failure?.message ?? "Um item não está mais disponível"}>
            Volte ao carrinho para ajustar o pedido.
          </Alert>
        )}
        {tooManyActive && (
          <Alert tone="warning" title="Limite de pedidos ativos">
            {failure?.message}
          </Alert>
        )}
        {failure && !slotLost && !stockProblem && !tooManyActive && (
          <Alert tone="error" title="Não foi possível confirmar">
            {failure.message}
          </Alert>
        )}

        <Card>
          <h2 className="text-lg font-bold">Itens</h2>
          <ul className="mt-2 flex flex-col gap-1.5">
            {items.map((item) => (
              <li key={item.id_produto} className="flex justify-between text-sm">
                <span>
                  {item.quantidade}× {item.nome}
                </span>
                <span>{formatMoney(item.preco * item.quantidade)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-borda pt-3 text-lg font-bold">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>
        </Card>

        <Card className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Retirada</h2>
            <Link href="/horario" className="text-sm font-semibold text-ifma-azul">
              Trocar horário
            </Link>
          </div>
          <p className={cn("flex items-center gap-2 font-mono text-sm", slotLost && "text-ifma-vermelho")}>
            <Clock className="size-5 text-tinta" aria-hidden />
            {range}
            {slotLost && " · Lotado"}
          </p>
          <p className="flex items-center gap-2 text-sm">
            <Store className="size-5" aria-hidden />
            {CANTINA.local}
          </p>
        </Card>

        <PaymentPicker
          value={pagamento}
          onChange={choosePayment}
          total={total}
          pixContent={
            pix && <PixCharge session={pix} remaining={remaining ?? 0} total={total} onRenew={newPix} />
          }
        />
        {pagamento && pagamento !== "Pix" && (
          <Alert tone="info" title="Pagamento na retirada">
            Você paga no {pagamento.toLowerCase()} quando retirar o pedido no balcão.
          </Alert>
        )}
      </div>

      <StickyAction>
        {/* Fundo sólido: o QR Code rola por trás do botão sem se misturar com ele. */}
        <div className="-mx-4 -mb-4 border-t border-borda bg-fundo p-4">
        {slotLost ? (
          <Link
            href="/horario"
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-acao px-5 font-semibold text-white hover:brightness-90"
          >
            <Clock className="size-5" aria-hidden />
            Escolher outro horário
          </Link>
        ) : stockProblem ? (
          <Link
            href="/carrinho"
            className="flex h-13 w-full items-center justify-center rounded-xl bg-acao px-5 font-semibold text-white hover:brightness-90"
          >
            Voltar ao carrinho
          </Link>
        ) : tooManyActive ? (
          <Link
            href="/pedidos"
            className="flex h-13 w-full items-center justify-center rounded-xl bg-acao px-5 font-semibold text-white hover:brightness-90"
          >
            Ver meus pedidos
          </Link>
        ) : (
          <Button
            disabled={!pagamento || pixExpired}
            loading={sending}
            icon={!sending && <CheckCircle2 className="size-5" aria-hidden />}
            onClick={confirm}
          >
            {sending
              ? "Enviando pedido…"
              : !pagamento
                ? "Escolha o pagamento"
                : pixExpired
                  ? "Código expirado: gere outro"
                  : pagamento === "Pix"
                  ? "Já paguei · Confirmar pedido"
                  : "Confirmar pedido"}
          </Button>
        )}
        </div>
      </StickyAction>
    </>
  );
}
