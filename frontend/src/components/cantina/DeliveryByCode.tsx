"use client";

import { ScanLine } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { paymentInfo } from "@/lib/payment";
import type { Pedido } from "@/lib/types";

type Props = {
  onDelivered: () => void;
};

// Atalho do balcão: digita o código do pedido e confirma a entrega sem procurar na fila.
export function DeliveryByCode({ onDelivered }: Props) {
  const [codigo, setCodigo] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const code = codigo.trim().toUpperCase();
    if (!/^[A-Z]-\d{3}$/.test(code)) {
      setFeedback({ tone: "error", message: "Use o formato do código, como A-042." });
      return;
    }

    setSending(true);
    setFeedback(null);
    try {
      const pedido = await api<Pedido>("/pedidos/entregar", { method: "PATCH", json: { codigo: code } });
      // Na entrega pelo código, lembra de cobrar quando o pedido ainda não foi pago.
      const payment = paymentInfo(pedido.forma_pagamento);
      const reminder = payment.paid ? payment.label : `${payment.label} (${formatMoney(pedido.total)})`;
      setFeedback({ tone: "success", message: `Pedido ${pedido.codigo} entregue. ${reminder}.` });
      setCodigo("");
      onDelivered();
    } catch (error) {
      setFeedback({
        tone: "error",
        message: error instanceof ApiError ? error.message : "Não foi possível entregar o pedido.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="rounded-2xl border border-borda bg-superficie p-4">
      <div className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-xl bg-verde-claro text-ifma-verde-escuro">
          <ScanLine className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-bold leading-tight">Entregar pelo código</h2>
          <p className="text-xs text-tinta-suave">O pedido precisa estar “Pronto para retirada”.</p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-3 flex items-end gap-2">
        <div className="flex-1">
          <Input
            label="Código do pedido"
            aria-label="Código do pedido para entrega"
            placeholder="A-042"
            value={codigo}
            onChange={(event) => setCodigo(event.target.value.toUpperCase())}
            maxLength={5}
            autoCapitalize="characters"
            autoComplete="off"
            className="font-mono text-lg tracking-widest"
          />
        </div>
        <Button type="submit" fullWidth={false} loading={sending} className="h-12 px-4">
          Entregar
        </Button>
      </form>

      {feedback && (
        <Alert
          tone={feedback.tone}
          className="mt-3"
          title={feedback.message}
        />
      )}
    </section>
  );
}
