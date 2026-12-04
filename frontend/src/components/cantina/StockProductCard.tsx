"use client";

import { PackageMinus, PackagePlus, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { STOCK_LEVEL_LABEL, stockLevel, suggestRestock, type NivelEstoque } from "@/lib/stock";
import type { Produto } from "@/lib/types";

type ManualType = "ENTRADA" | "SAIDA" | "PERDA";

type Props = {
  produto: Produto;
  onChanged: () => void;
};

const levelStyle: Record<NivelEstoque, string> = {
  OK: "bg-verde-claro text-ifma-verde-escuro",
  BAIXO: "bg-amarelo-claro text-amarelo-texto",
  ESGOTADO: "bg-vermelho-claro text-ifma-vermelho",
};

const MOVEMENT_LABEL: Record<ManualType, string> = {
  ENTRADA: "entrada",
  SAIDA: "saída",
  PERDA: "perda",
};

// Linha do estoque com ajuste rápido de entrada, saída e perda.
export function StockProductCard({ produto, onChanged }: Props) {
  const [tipo, setTipo] = useState<ManualType | null>(null);
  const [quantidade, setQuantidade] = useState("1");
  const [motivo, setMotivo] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const level = stockLevel(produto);
  const counted = produto.controla_estoque !== false;
  const soldOut = level === "ESGOTADO";

  // Marcações simples: esgotou/voltou (sem contagem) e a troca entre os dois tipos de produto.
  const patch = async (path: string, json: Record<string, boolean>) => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    setTipo(null);
    try {
      await api(path, { method: "PATCH", json });
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Não foi possível atualizar o produto.");
    } finally {
      setSaving(false);
    }
  };

  const open = (next: ManualType) => {
    setTipo(next);
    setQuantidade(next === "ENTRADA" ? String(suggestRestock(produto)) : "1");
    setMotivo("");
    setError(null);
    setSuccess(null);
  };

  const close = () => {
    setTipo(null);
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!tipo) return;

    const quantity = Number(quantidade);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError("Informe uma quantidade inteira maior que zero.");
      return;
    }
    if (tipo === "PERDA" && !motivo.trim()) {
      setError("Informe o motivo da perda.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const result = await api<{ produto: { estoque: number } }>("/estoque/movimentacoes", {
        method: "POST",
        json: {
          id_produto: produto.id_produto,
          tipo,
          quantidade: quantity,
          ...(motivo.trim() ? { motivo: motivo.trim() } : {}),
        },
      });
      setSuccess(
        `Registrada ${MOVEMENT_LABEL[tipo]} de ${quantity}. Agora são ${result.produto.estoque} unidades.`,
      );
      setTipo(null);
      setMotivo("");
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Não foi possível registrar a movimentação.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="rounded-2xl border border-borda bg-superficie p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{produto.nome}</p>
          <p className="text-xs text-tinta-suave">
            {produto.categoria}
            {!produto.ativo && " · inativo no cardápio"}
          </p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", levelStyle[level])}>
          {!counted && level === "OK" ? "Disponível" : STOCK_LEVEL_LABEL[level]}
        </span>
      </div>

      {!counted && (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-xs text-tinta-suave">Sem contagem de unidades: marque quando acabar.</p>
          <Button
            variant={soldOut ? "primary" : "danger"}
            loading={saving}
            className="h-11"
            onClick={() => patch(`/estoque/produtos/${produto.id_produto}/esgotado`, { esgotado: !soldOut })}
          >
            {soldOut ? "Voltar a vender" : "Marcar como esgotado"}
          </Button>
        </div>
      )}

      {counted && (
      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-2xl font-bold leading-none">
            {produto.estoque} <span className="text-sm font-medium text-tinta-suave">un.</span>
          </p>
          <p className="mt-1 text-xs text-tinta-suave">
            {produto.estoque_minimo !== null ? `mínimo ${produto.estoque_minimo}` : "sem mínimo definido"}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => open("ENTRADA")}
            className="grid size-10 place-items-center rounded-xl border border-tinta-suave/50 text-ifma-verde-escuro"
            aria-label={`Registrar entrada de ${produto.nome}`}
          >
            <PackagePlus className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => open("SAIDA")}
            className="grid size-10 place-items-center rounded-xl border border-tinta-suave/50 text-ifma-azul"
            aria-label={`Registrar saída de ${produto.nome}`}
          >
            <PackageMinus className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => open("PERDA")}
            className="grid size-10 place-items-center rounded-xl border border-tinta-suave/50 text-ifma-vermelho"
            aria-label={`Registrar perda de ${produto.nome}`}
          >
            <TriangleAlert className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={() => patch(`/produtos/${produto.id_produto}`, { controla_estoque: !counted })}
        className="mt-3 text-xs font-semibold text-ifma-azul"
      >
        {counted ? "Não contar unidades deste item" : "Passar a contar por unidade"}
      </button>

      {success && <Alert tone="success" className="mt-3" title={success} />}
      {error && !tipo && <Alert tone="error" className="mt-3" title={error} />}

      {tipo && (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-3 rounded-xl border border-borda bg-fundo p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">
              {tipo === "ENTRADA" ? "Repor estoque" : tipo === "SAIDA" ? "Retirar do estoque" : "Registrar perda"}
            </p>
            <button type="button" onClick={close} className="text-xs font-semibold text-ifma-azul">
              Fechar
            </button>
          </div>

          <Input
            label="Quantidade"
            type="number"
            inputMode="numeric"
            min={1}
            max={1_000_000}
            value={quantidade}
            onChange={(event) => setQuantidade(event.target.value)}
            required
          />

          <Input
            label={tipo === "PERDA" ? "Motivo da perda" : "Motivo (opcional)"}
            placeholder={tipo === "PERDA" ? "Ex.: produto venceu" : "Ex.: reposição do fornecedor"}
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            maxLength={500}
            required={tipo === "PERDA"}
          />

          {error && <Alert tone="error" title={error} />}

          <div className="flex gap-2">
            <Button
              type="submit"
              loading={saving}
              variant={tipo === "PERDA" ? "danger" : "primary"}
            >
              Confirmar {MOVEMENT_LABEL[tipo]}
            </Button>
            <Button type="button" variant="secondary" disabled={saving} onClick={close}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </article>
  );
}
