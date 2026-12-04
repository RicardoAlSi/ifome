"use client";

import { Check, Clock, Copy, RefreshCw } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { formatCountdown, type PixSession } from "@/lib/pix";
import { Button } from "./Button";
import { Card } from "./Card";
import { FakePixQr } from "./FakePixQr";

type PixChargeProps = {
  session: PixSession;
  remaining: number;
  total: number;
  onRenew: () => void;
};

// QR Code com "Pix copia e cola" e contagem regressiva (tudo simulado).
export function PixCharge({ session, remaining, total, onRenew }: PixChargeProps) {
  const [copied, setCopied] = useState(false);
  const expired = remaining <= 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(session.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Sem permissão de área de transferência: o código está na tela para selecionar à mão.
    }
  };

  return (
    <Card className="flex flex-col items-center gap-2 text-center">
      <h2 className="text-lg font-bold">Pague com Pix agora</h2>
      <p className="rounded-full bg-amarelo-claro px-3 py-1 text-xs font-semibold text-amarelo-texto">
        Simulação: este código não cobra nada
      </p>

      <p
        className={cn(
          "flex items-center gap-1.5 text-sm font-semibold",
          expired || remaining < 60_000 ? "text-ifma-vermelho" : "text-tinta-suave",
        )}
      >
        <Clock className="size-4" aria-hidden />
        {expired ? "Código expirado" : <>Expira em <span className="font-mono">{formatCountdown(remaining)}</span></>}
      </p>

      <div className={cn(expired && "opacity-20 grayscale")}>
        <FakePixQr seed={session.expiresAt % 1_000_000} />
      </div>
      <p className="text-2xl font-bold">{formatMoney(total)}</p>

      {expired ? (
        <Button variant="secondary" icon={<RefreshCw className="size-4" aria-hidden />} onClick={onRenew}>
          Gerar novo código
        </Button>
      ) : (
        <>
          <p className="text-sm text-tinta-suave">Ou copie o código e cole no app do seu banco:</p>
          <p className="w-full rounded-xl bg-neutro px-3 py-2 font-mono text-xs break-all select-all">{session.code}</p>
          <Button
            variant="secondary"
            icon={copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            onClick={copy}
          >
            {copied ? "Código copiado" : "Copiar código Pix"}
          </Button>
        </>
      )}
    </Card>
  );
}
