"use client";

import { useEffect, useState } from "react";

/** Quanto tempo o código Pix vale antes de expirar. */
export const PIX_TTL_MS = 10 * 60 * 1000;

export type PixSession = { code: string; expiresAt: number };

/**
 * Cobrança Pix de DEMONSTRAÇÃO. O texto não segue o formato do Pix de propósito:
 * nenhum banco aceita, e dá para ler que é uma simulação.
 */
export const createDemoPix = (totalCents: number, now: number = Date.now()): PixSession => {
  const random = Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, "0");
  return {
    code: `PIX-DEMONSTRACAO-IFOME-${totalCents}-${now.toString(36).toUpperCase()}-${random}-NAO-PAGAVEL`,
    expiresAt: now + PIX_TTL_MS,
  };
};

/** 600000 -> "10:00"; nunca negativo. */
export const formatCountdown = (ms: number): string => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

/** Milissegundos que faltam, atualizado a cada segundo. null quando não há cobrança aberta. */
export function useRemaining(expiresAt: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (expiresAt === null) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [expiresAt]);
  return expiresAt === null ? null : Math.max(0, expiresAt - now);
}
