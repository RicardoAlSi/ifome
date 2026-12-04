"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { CategorySections } from "@/components/CategorySections";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { ProductForm, type Categoria } from "@/components/cantina/ProductForm";
import { api, ApiError, fetcher } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMoney, formatSaleWindow } from "@/lib/format";
import type { Produto } from "@/lib/types";

// "novo" = cadastro; um produto = edição; null = lista.
type Editing = Produto | "novo" | null;

export default function ProdutosPage() {
  const { data, error, isLoading, mutate } = useSWR<Produto[]>("/produtos/admin", fetcher);
  const { data: categorias } = useSWR<Categoria[]>("/categorias", fetcher);
  const [editing, setEditing] = useState<Editing>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [busca, setBusca] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (data ?? [])
      .filter((p) => !termo || `${p.nome} ${p.categoria}`.toLowerCase().includes(termo))
      .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, "pt-BR"));
  }, [data, busca]);

  // Remover só desativa (os pedidos antigos continuam íntegros); reativar volta ao cardápio.
  const setActive = async (produto: Produto, ativo: boolean) => {
    setBusy(true);
    setFailure(null);
    setNotice(null);
    try {
      if (ativo) await api(`/produtos/${produto.id_produto}`, { method: "PATCH", json: { ativo: true } });
      else await api(`/produtos/${produto.id_produto}`, { method: "DELETE" });
      setNotice(ativo ? `${produto.nome} voltou ao cardápio.` : `${produto.nome} saiu do cardápio.`);
      setRemoving(null);
      await mutate();
    } catch (e) {
      setFailure(e instanceof ApiError ? e.message : "Não foi possível atualizar o item.");
    } finally {
      setBusy(false);
    }
  };

  const open = (next: Editing) => {
    setNotice(null);
    setFailure(null);
    setRemoving(null);
    setEditing(next);
    window.scrollTo(0, 0);
  };

  if (editing && categorias) {
    const produto = editing === "novo" ? null : editing;
    return (
      <>
        <PageHeader title={produto ? "Editar item" : "Novo item"} />
        <div className="px-4 pb-8">
          <ProductForm
            key={produto?.id_produto ?? "novo"}
            produto={produto}
            categorias={categorias}
            onCancel={() => open(null)}
            onSaved={async (message) => {
              open(null);
              setNotice(message);
              await mutate();
            }}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Produtos" subtitle="Adicione, edite ou retire itens do cardápio" />

      <div className="flex flex-col gap-3 px-4 pb-8">
        <Button icon={<Plus className="size-5" aria-hidden />} disabled={!categorias} onClick={() => open("novo")}>
          Novo item
        </Button>
        <Input
          type="search"
          aria-label="Buscar produto"
          placeholder="Buscar produto ou categoria"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />

        {notice && <Alert tone="success" title={notice} />}
        {failure && <Alert tone="error" title={failure} />}
        {error && <Alert tone="error" title="Não foi possível carregar os produtos" />}
        {isLoading && <div className="h-32 animate-pulse rounded-2xl bg-neutro" aria-busy="true" />}
        {data && visiveis.length === 0 && <p className="py-8 text-center text-tinta-suave">Nenhum item encontrado.</p>}

        <CategorySections
          items={visiveis}
          renderItem={(produto) => (
          <Card key={produto.id_produto} className={cn(!produto.ativo && "bg-neutro")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={cn("font-semibold", !produto.ativo && "text-tinta-suave")}>{produto.nome}</p>
                <p className="text-xs text-tinta-suave">
                  {formatSaleWindow(produto.horario_inicio, produto.horario_fim)}
                </p>
                <p className="text-xs text-tinta-suave">
                  {produto.controla_estoque ? `${produto.estoque} em estoque` : "Sem contagem de unidades"}
                  {!produto.ativo && " · fora do cardápio"}
                </p>
              </div>
              <span className="font-bold whitespace-nowrap">{formatMoney(produto.preco)}</span>
            </div>

            {removing === produto.id_produto ? (
              <Alert tone="warning" className="mt-3" title={`Retirar ${produto.nome} do cardápio?`}>
                <p>Os pedidos antigos continuam guardados e você pode reativar depois.</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="danger" loading={busy} onClick={() => setActive(produto, false)}>
                    Sim, retirar
                  </Button>
                  <Button variant="secondary" disabled={busy} onClick={() => setRemoving(null)}>
                    Voltar
                  </Button>
                </div>
              </Alert>
            ) : (
              <div className="mt-3 flex gap-2">
                <Button
                  variant="secondary"
                  className="h-11"
                  icon={<Pencil className="size-4" aria-hidden />}
                  aria-label={`Editar ${produto.nome}`}
                  onClick={() => open(produto)}
                >
                  Editar
                </Button>
                {produto.ativo ? (
                  <Button
                    variant="secondary"
                    className="h-11"
                    icon={<Trash2 className="size-4" aria-hidden />}
                    aria-label={`Remover ${produto.nome}`}
                    onClick={() => setRemoving(produto.id_produto)}
                  >
                    Remover
                  </Button>
                ) : (
                  <Button className="h-11" loading={busy} aria-label={`Reativar ${produto.nome}`} onClick={() => setActive(produto, true)}>
                    Reativar
                  </Button>
                )}
              </div>
            )}
          </Card>
          )}
        />
      </div>
    </>
  );
}
