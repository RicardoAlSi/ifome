"use client";

import { CheckCircle2, ChevronRight, Clock, Play, Store, User, XCircle } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { OrderCode } from "@/components/OrderCode";
import { StatusBadge } from "@/components/StatusBadge";
import { Textarea } from "@/components/Textarea";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatElapsed, formatMoney, formatTimeRange } from "@/lib/format";
import { paymentInfo } from "@/lib/payment";
import { STATUS_LABEL, type PedidoCantina, type StatusPedido } from "@/lib/types";

type Props = {
  pedido: PedidoCantina;
  onChanged: () => void;
};

type ConfirmKind = "CANCELADO" | "NAO_RETIRADO" | null;

// Card da fila: mostra o pedido inteiro e as ações permitidas no status atual.
export function OrderQueueCard({ pedido, onChanged }: Props) {
  const [busy, setBusy] = useState<StatusPedido | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<ConfirmKind>(null);
  const [motivo, setMotivo] = useState("");

  const itemsSummary = pedido.itens.map((item) => `${item.quantidade}× ${item.nome}`).join(" · ");
  const payment = paymentInfo(pedido.forma_pagamento);
  const ativo = pedido.status === "RECEBIDO" || pedido.status === "EM_PREPARO" || pedido.status === "PRONTO";

  const update = async (status: StatusPedido, reason?: string) => {
    if (status === "CANCELADO" && !reason?.trim()) {
      setError("Informe o motivo do cancelamento.");
      return;
    }

    setBusy(status);
    setError(null);
    try {
      await api(`/pedidos/${pedido.id_pedido}/status`, {
        method: "PATCH",
        json: { status, ...(reason?.trim() ? { motivo: reason.trim() } : {}) },
      });
      setConfirming(null);
      setMotivo("");
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Não foi possível atualizar o pedido.");
      // Outra pessoa pode ter mexido no pedido enquanto a tela estava aberta.
      if (e instanceof ApiError && e.codigo === "TRANSICAO_INVALIDA") onChanged();
    } finally {
      setBusy(null);
    }
  };

  return (
    <article className="rounded-2xl border border-borda bg-superficie p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <OrderCode code={pedido.codigo} size="md" />
          <p className="mt-1 flex items-center gap-1.5 text-xs text-tinta-suave">
            <Clock className="size-3.5" aria-hidden />
            Recebido {formatElapsed(pedido.criado_em)}
            {pedido.janela && <> · retirada {formatTimeRange(pedido.janela.hora_inicio, pedido.janela.hora_fim)}</>}
          </p>
        </div>
        <StatusBadge status={pedido.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-borda py-2.5 text-sm">
        <span className="flex items-center gap-1.5 font-medium">
          <User className="size-4 text-tinta-suave" aria-hidden />
          {pedido.cliente_nome ?? "Pedido de balcão"}
        </span>
        {pedido.cliente_matricula && (
          <span className="font-mono text-xs text-tinta-suave">{pedido.cliente_matricula}</span>
        )}
        {pedido.origem === "BALCAO" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amarelo-claro px-2 py-0.5 text-xs font-semibold text-amarelo-texto">
            <Store className="size-3" aria-hidden />
            Balcão
          </span>
        )}
      </div>

      <p className="mt-2 text-sm">{itemsSummary}</p>
      <p className="mt-1 text-xs text-tinta-suave">
        {pedido.itens.reduce((total, item) => total + item.quantidade, 0)} itens · {formatMoney(pedido.total)}
      </p>
      {pedido.status !== "CANCELADO" && (
        <p
          className={cn(
            "mt-2 w-fit rounded-full px-3 py-1 text-xs font-semibold",
            payment.paid ? "bg-verde-claro text-ifma-verde-escuro" : "bg-amarelo-claro text-amarelo-texto",
          )}
        >
          {payment.label}
        </p>
      )}

      {error && <Alert tone="error" className="mt-3" title={error} />}

      {confirming === "CANCELADO" && (
        <Alert tone="warning" className="mt-3" title={`Cancelar o pedido ${pedido.codigo}?`}>
          <p>As unidades voltam ao estoque e o aluno é avisado na tela do pedido.</p>
          {payment.paid && <p className="font-semibold">Já foi pago no Pix: devolva o valor ao cliente.</p>}
          <Textarea
            label="Motivo do cancelamento"
            className="mt-3"
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            maxLength={500}
            placeholder="Ex.: acabou o ingrediente"
            required
          />
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              loading={busy === "CANCELADO"}
              onClick={() => update("CANCELADO", motivo)}
            >
              Sim, cancelar
            </Button>
            <Button
              variant="secondary"
              disabled={busy !== null}
              onClick={() => {
                setConfirming(null);
                setMotivo("");
              }}
            >
              Voltar
            </Button>
          </div>
        </Alert>
      )}

      {confirming === "NAO_RETIRADO" && (
        <Alert tone="warning" className="mt-3" title={`Marcar ${pedido.codigo} como não retirado?`}>
          <p>Use isso quando o aluno não aparecer na janela de retirada.</p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              loading={busy === "NAO_RETIRADO"}
              onClick={() => update("NAO_RETIRADO")}
            >
              Sim, marcar
            </Button>
            <Button variant="secondary" disabled={busy !== null} onClick={() => setConfirming(null)}>
              Voltar
            </Button>
          </div>
        </Alert>
      )}

      {!confirming && ativo && (
        <div className="mt-3 flex flex-col gap-2">
          {pedido.status === "RECEBIDO" && (
            <Button
              icon={<Play className="size-4" aria-hidden />}
              loading={busy === "EM_PREPARO"}
              onClick={() => update("EM_PREPARO")}
            >
              Iniciar preparo
            </Button>
          )}

          {pedido.status === "EM_PREPARO" && (
            <Button
              icon={<CheckCircle2 className="size-4" aria-hidden />}
              loading={busy === "PRONTO"}
              onClick={() => update("PRONTO")}
            >
              Marcar como pronto
            </Button>
          )}

          {pedido.status === "PRONTO" && (
            <>
              <Button
                icon={<ChevronRight className="size-4" aria-hidden />}
                loading={busy === "ENTREGUE"}
                onClick={() => update("ENTREGUE")}
              >
                Confirmar entrega
              </Button>
              <Button
                variant="secondary"
                icon={<XCircle className="size-4" aria-hidden />}
                onClick={() => setConfirming("NAO_RETIRADO")}
              >
                Não retirado
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            className="h-10 text-sm"
            onClick={() => setConfirming("CANCELADO")}
          >
            Cancelar pedido
          </Button>
        </div>
      )}

      {!ativo && (
        <p className="mt-3 rounded-xl bg-neutro px-3 py-2 text-xs text-tinta-suave">
          {STATUS_LABEL[pedido.status]} · pedido encerrado
        </p>
      )}
    </article>
  );
}
