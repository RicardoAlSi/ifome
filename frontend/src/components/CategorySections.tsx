"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ScrollRow } from "@/components/ScrollRow";
import { cn } from "@/lib/cn";
import { groupByCategory } from "@/lib/sections";

type Props<T> = {
  items: T[];
  /** Desenha um produto; a lista e os títulos ficam por conta deste componente. */
  renderItem: (item: T) => React.ReactNode;
  /** Ordem das seções; o padrão é a das categorias do cardápio. */
  order?: string[];
  /** Como os itens de uma seção se arrumam (padrão: um embaixo do outro). */
  listClassName?: string;
};

/**
 * Lista de produtos dividida em seções, como nos apps de pedido: os botões no topo não filtram nada,
 * só levam até a seção, e o botão aceso acompanha a rolagem.
 */
export function CategorySections<T extends { categoria: string }>({
  items,
  renderItem,
  order,
  listClassName = "flex flex-col gap-3",
}: Props<T>) {
  const sections = useMemo(() => groupByCategory(items, order), [items, order]);
  const names = sections.map((s) => s.categoria).join("|");
  const prefix = useId();
  const bar = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<string, HTMLElement>());
  const [active, setActive] = useState<string | null>(null);
  // Enquanto a rolagem do clique acontece, não deixa as seções do caminho roubarem o destaque.
  const lockedUntil = useRef(0);
  const current = active && sections.some((s) => s.categoria === active) ? active : sections[0]?.categoria;

  useEffect(() => {
    const onScroll = () => {
      if (Date.now() < lockedUntil.current) return;
      const list = names ? names.split("|") : [];
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let found = list[0];
      for (const name of list) {
        const element = refs.current.get(name);
        if (element && element.getBoundingClientRect().top <= line) found = name;
      }
      // No fim da página a última seção pode não alcançar o topo; destaca ela mesmo assim.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom && window.scrollY > 0) found = list[list.length - 1];
      setActive(found ?? null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [names]);

  // Mantém o botão aceso visível na barra horizontal (sem rolar a página).
  useEffect(() => {
    const container = bar.current?.firstElementChild as HTMLElement | null;
    const chip = container?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!container || !chip) return;
    container.scrollLeft = chip.offsetLeft - container.offsetLeft - 16;
  }, [current]);

  const goTo = (categoria: string) => {
    const element = refs.current.get(categoria);
    if (!element) return;
    setActive(categoria);
    lockedUntil.current = Date.now() + 700;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  if (sections.length === 0) return null;

  return (
    <div className="flex flex-col">
      <div ref={bar} className="sticky top-0 z-10 -mx-4 bg-fundo">
        <ScrollRow as="nav" aria-label="Seções" className="px-4 py-2">
          {sections.map(({ categoria }) => {
            const selected = categoria === current;
            return (
              <button
                key={categoria}
                type="button"
                aria-current={selected ? "true" : undefined}
                onClick={() => goTo(categoria)}
                className={cn(
                  "h-11 shrink-0 rounded-full border px-4 text-sm font-semibold",
                  selected
                    ? "border-2 border-ifma-azul bg-azul-claro text-ifma-azul"
                    : "border-tinta-suave/60 bg-superficie",
                )}
              >
                {categoria}
              </button>
            );
          })}
        </ScrollRow>
      </div>

      {sections.map((section, index) => (
        <section
          key={section.categoria}
          ref={(element) => {
            if (element) refs.current.set(section.categoria, element);
            else refs.current.delete(section.categoria);
          }}
          aria-labelledby={`${prefix}-${index}`}
          // Margem de rolagem = altura da barra fixa, para o título não ficar escondido atrás dela.
          className="scroll-mt-16 pt-3"
        >
          <h2 id={`${prefix}-${index}`} className="mb-2 text-xl font-bold">
            {section.categoria}
          </h2>
          <div className={listClassName}>{section.items.map(renderItem)}</div>
        </section>
      ))}
    </div>
  );
}
