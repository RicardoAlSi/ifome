"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type ScrollRowProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & {
  as?: "div" | "nav";
  children: React.ReactNode;
};

const FADE = 28;

/**
 * Fileira de botões que rola para o lado sem mostrar a barra. No celular é o toque; no computador,
 * a rodinha do mouse ou arrastar. A borda esmaece do lado em que ainda há botões escondidos.
 */
export function ScrollRow({ as: Tag = "div", className, children, ...props }: ScrollRowProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0 });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((current) => (current.left === left && current.right === right ? current : { left, right }));
  }, []);

  // O conteúdo muda (categorias carregam, filtros aparecem), então mede a cada renderização.
  useEffect(measure);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Rodinha vertical vira rolagem lateral, só quando há o que rolar.
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const before = el.scrollLeft;
      el.scrollLeft += event.deltaY;
      // No fim da fileira a rodinha volta a rolar a página.
      if (el.scrollLeft !== before) event.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const mask =
    edges.left || edges.right
      ? `linear-gradient(to right, ${edges.left ? "transparent" : "#000"} 0, #000 ${FADE}px, #000 calc(100% - ${FADE}px), ${edges.right ? "transparent" : "#000"} 100%)`
      : undefined;

  return (
    <Tag
      {...props}
      ref={(element: HTMLElement | null) => {
        ref.current = element;
      }}
      className={cn("no-scrollbar flex gap-2 overflow-x-auto select-none", className)}
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      onScroll={measure}
      onPointerDown={(event) => {
        // No toque o navegador já arrasta sozinho; aqui é só para o mouse.
        if (event.pointerType !== "mouse" || !ref.current) return;
        drag.current = { active: true, moved: false, startX: event.clientX, startLeft: ref.current.scrollLeft };
      }}
      onPointerMove={(event) => {
        const state = drag.current;
        if (!state.active || !ref.current) return;
        const delta = event.clientX - state.startX;
        if (Math.abs(delta) > 5) state.moved = true;
        if (state.moved) ref.current.scrollLeft = state.startLeft - delta;
      }}
      onPointerUp={() => {
        drag.current.active = false;
      }}
      onPointerLeave={() => {
        drag.current.active = false;
      }}
      onClickCapture={(event) => {
        // Soltar o mouse depois de arrastar não pode acionar o botão de baixo.
        if (drag.current.moved) {
          event.preventDefault();
          event.stopPropagation();
          drag.current.moved = false;
        }
      }}
    >
      {children}
    </Tag>
  );
}
