"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { Logo } from "@/components/Logo";
import { fetcher } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CANTINA } from "@/lib/config";

type PanelCodes = { em_preparo: string[]; prontos: string[] };

/** Por quanto tempo um código recém-chamado fica piscando. */
const HIGHLIGHT_MS = 8_000;

// Painel de chamada da TV: tela pública, sem login, que mostra apenas os códigos.
export default function PainelPage() {
  const { data, error } = useSWR<PanelCodes>("/painel", fetcher, {
    refreshInterval: 3_000,
    // A TV pode ficar em segundo plano; continua atualizando assim mesmo.
    refreshWhenHidden: true,
  });
  const [clock, setClock] = useState("");
  const [fresh, setFresh] = useState<string[]>([]);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 5_000);
    return () => clearInterval(id);
  }, []);

  // Destaca os códigos que acabaram de ficar prontos (não na primeira carga da página).
  useEffect(() => {
    if (!data) return;
    const previous = seen.current;
    seen.current = new Set(data.prontos);
    if (!previous) return;
    const arrived = data.prontos.filter((code) => !previous.has(code));
    if (arrived.length === 0) return;
    setFresh((current) => [...current, ...arrived]);
    setTimeout(() => setFresh((current) => current.filter((c) => !arrived.includes(c))), HIGHLIGHT_MS);
  }, [data]);

  return (
    <main className="flex min-h-dvh flex-col bg-fundo">
      <header className="flex items-center justify-between gap-4 border-b border-borda bg-superficie px-8 py-4">
        <div className="flex items-center gap-4">
          <Logo className="text-4xl" />
          <span className="text-xl text-tinta-suave">{CANTINA.nome}</span>
        </div>
        <time className="font-mono text-4xl font-semibold">{clock}</time>
      </header>

      {error && (
        <p role="alert" className="bg-vermelho-claro px-8 py-2 text-center text-ifma-vermelho">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}

      <div className="grid flex-1 gap-6 p-6 md:grid-cols-2">
        <section aria-label="Em preparo" className="flex flex-col rounded-3xl bg-amarelo-claro p-6">
          <h2 className="text-3xl font-bold text-amarelo-texto">Em preparo</h2>
          <ul className="mt-6 flex flex-wrap content-start gap-4">
            {data?.em_preparo.map((code) => (
              <li key={code} className="rounded-2xl bg-superficie px-6 py-4 font-mono text-5xl font-semibold">
                {code}
              </li>
            ))}
          </ul>
          {data && data.em_preparo.length === 0 && <p className="mt-2 text-xl text-tinta-suave">Nenhum pedido agora.</p>}
        </section>

        <section aria-label="Pronto para retirada" className="flex flex-col rounded-3xl bg-verde-claro p-6">
          <h2 className="text-3xl font-bold text-ifma-verde-escuro">Pronto — retire</h2>
          <ul className="mt-6 flex flex-wrap content-start gap-4" aria-live="polite">
            {data?.prontos.map((code) => (
              <li
                key={code}
                className={cn(
                  "rounded-2xl px-8 py-5 font-mono text-7xl font-semibold",
                  fresh.includes(code) ? "animate-pulse bg-acao text-white" : "bg-superficie text-ifma-verde-escuro",
                )}
              >
                {code}
              </li>
            ))}
          </ul>
          {data && data.prontos.length === 0 && <p className="mt-2 text-xl text-tinta-suave">Nenhum pedido agora.</p>}
        </section>
      </div>

      <footer className="border-t border-borda bg-superficie px-8 py-4 text-center text-2xl">
        Retire no {CANTINA.local.split(" · ")[0]} informando o seu código
      </footer>
    </main>
  );
}
