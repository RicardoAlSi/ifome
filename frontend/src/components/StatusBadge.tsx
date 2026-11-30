import { AlertTriangle, CheckCircle2, Clock, ShoppingBag, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { STATUS_LABEL, type Disponibilidade, type StatusPedido } from "@/lib/types";

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

const orderStyles: Record<StatusPedido, { className: string; Icon: typeof Clock }> = {
  RECEBIDO: { className: "bg-azul-claro text-ifma-azul", Icon: ShoppingBag },
  EM_PREPARO: { className: "bg-amarelo-claro text-amarelo-texto", Icon: Clock },
  PRONTO: { className: "bg-verde-claro text-ifma-verde-escuro", Icon: CheckCircle2 },
  ENTREGUE: { className: "bg-neutro text-tinta-suave", Icon: CheckCircle2 },
  CANCELADO: { className: "bg-vermelho-claro text-ifma-vermelho", Icon: AlertTriangle },
  NAO_RETIRADO: { className: "bg-neutro text-ifma-vermelho", Icon: XCircle },
};

/** Selo de status do pedido (Recebido, Em preparo, Pronto…). */
export function StatusBadge({ status }: { status: StatusPedido }) {
  const { className, Icon } = orderStyles[status];
  return (
    <Pill className={className}>
      <Icon className="size-3.5" aria-hidden />
      {STATUS_LABEL[status]}
    </Pill>
  );
}

/** Selo de disponibilidade do produto: Disponível, Últimas N ou Esgotado. */
export function AvailabilityBadge({
  disponibilidade,
  estoque,
}: {
  disponibilidade: Disponibilidade;
  estoque: number;
}) {
  if (disponibilidade === "ESGOTADO") {
    return (
      <Pill className="bg-vermelho-claro text-ifma-vermelho">
        <AlertTriangle className="size-3.5" aria-hidden />
        Esgotado
      </Pill>
    );
  }
  if (disponibilidade === "ULTIMAS_UNIDADES") {
    return (
      <Pill className="bg-amarelo-claro text-amarelo-texto">
        <AlertTriangle className="size-3.5" aria-hidden />
        Últimas {estoque}
      </Pill>
    );
  }
  return (
    <Pill className="bg-verde-claro text-ifma-verde-escuro">
      <CheckCircle2 className="size-3.5" aria-hidden />
      Disponível
    </Pill>
  );
}
