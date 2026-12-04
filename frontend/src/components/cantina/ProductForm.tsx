"use client";

import { useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { api, ApiError } from "@/lib/api";
import { buildProductPayload, emptyProductForm, formFromProduct, type ProductFormValues } from "@/lib/productForm";
import type { Produto } from "@/lib/types";

export type Categoria = { id_categoria: number; nome: string };

type Props = {
  /** Sem produto: cadastro de um item novo. */
  produto: Produto | null;
  categorias: Categoria[];
  onSaved: (message: string) => void;
  onCancel: () => void;
};

export function ProductForm({ produto, categorias, onSaved, onCancel }: Props) {
  const [form, setForm] = useState<ProductFormValues>(() =>
    produto ? formFromProduct(produto) : emptyProductForm(String(categorias[0]?.id_categoria ?? "")),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = buildProductPayload(form, produto ? "edit" : "create");
    if ("error" in result) {
      setError(result.error);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await api(produto ? `/produtos/${produto.id_produto}` : "/produtos", {
        method: produto ? "PATCH" : "POST",
        json: result.payload,
      });
      onSaved(produto ? `${form.nome.trim()} atualizado.` : `${form.nome.trim()} adicionado ao cardápio.`);
    } catch (e) {
      if (e instanceof ApiError) {
        const detalhes = e.detalhes as Array<{ mensagem?: string }> | undefined;
        setError(Array.isArray(detalhes) && detalhes[0]?.mensagem ? detalhes[0].mensagem : e.message);
      } else {
        setError("Não foi possível salvar o item.");
      }
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <Card className="flex flex-col gap-3">
        <Input label="Nome" value={form.nome} maxLength={150} onChange={(e) => set("nome", e.target.value)} />
        <Textarea
          label="Descrição (opcional)"
          value={form.descricao}
          maxLength={5000}
          onChange={(e) => set("descricao", e.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="categoria" className="text-sm font-medium">
            Categoria
          </label>
          <select
            id="categoria"
            value={form.idCategoria}
            onChange={(e) => set("idCategoria", e.target.value)}
            className="h-12 w-full rounded-xl border border-tinta-suave/50 bg-superficie px-4 text-base"
          >
            {categorias.map((c) => (
              <option key={c.id_categoria} value={c.id_categoria}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <Input
          label="Preço (R$)"
          inputMode="decimal"
          placeholder="4,50"
          value={form.preco}
          onChange={(e) => set("preco", e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Vende das" type="time" value={form.horarioInicio} onChange={(e) => set("horarioInicio", e.target.value)} />
          <Input label="até" type="time" value={form.horarioFim} onChange={(e) => set("horarioFim", e.target.value)} />
        </div>
        <p className="text-xs text-tinta-suave">Deixe os dois horários vazios para vender o dia todo.</p>
      </Card>

      <Card className="flex flex-col gap-3">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={form.controlaEstoque}
            onChange={(e) => set("controlaEstoque", e.target.checked)}
            className="mt-1 size-5 accent-[var(--color-acao)]"
          />
          <span>
            <span className="font-semibold">Contar por unidade</span>
            <span className="block text-sm text-tinta-suave">
              Desmarque para itens feitos sem medida, como cuscuz: a cantina só marca quando esgotar.
            </span>
          </span>
        </label>

        {form.controlaEstoque && (
          <div className="grid grid-cols-2 gap-3">
            {!produto && (
              <Input label="Estoque inicial" inputMode="numeric" value={form.estoque} onChange={(e) => set("estoque", e.target.value)} />
            )}
            <Input
              label="Estoque mínimo"
              inputMode="numeric"
              placeholder="opcional"
              value={form.estoqueMinimo}
              onChange={(e) => set("estoqueMinimo", e.target.value)}
            />
          </div>
        )}
        {form.controlaEstoque && produto && (
          <p className="text-xs text-tinta-suave">O saldo é ajustado na aba Estoque, para ficar no histórico.</p>
        )}
      </Card>

      {error && <Alert tone="error" title={error} />}

      <Button type="submit" loading={saving}>
        {produto ? "Salvar alterações" : "Adicionar item"}
      </Button>
      <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>
        Cancelar
      </Button>
    </form>
  );
}
