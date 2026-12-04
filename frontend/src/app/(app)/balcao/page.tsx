"use client";

import { CheckCircle2, LogOut, Plus, Store } from "lucide-react";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { OrderCode } from "@/components/OrderCode";
import { PageHeader } from "@/components/PageHeader";
import { PaymentPicker, type FormaPagamento } from "@/components/PaymentPicker";
import { QuantityStepper } from "@/components/QuantityStepper";
import { StickyAction } from "@/components/StickyAction";
import { AvailabilityBadge } from "@/components/StatusBadge";
import { api, ApiError, fetcher } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { maxQuantity } from "@/lib/stock";
import { formatMoney, toNumber } from "@/lib/format";
import { paymentInfo } from "@/lib/payment";
import type { Pedido, Produto } from "@/lib/types";

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "h-11 shrink-0 rounded-full border px-4 text-sm font-semibold",
        selected ? "border-2 border-ifma-azul bg-azul-claro text-ifma-azul" : "border-tinta-suave/60 bg-superficie",
      )}
    >
      {children}
    </button>
  );
}

// Terminal do balcão (perfil BALCAO): monta o pedido presencial e entrega o código ao cliente.
export default function BalcaoPage() {
  const { logout } = useAuth();
  const { items, count, total, add, setQuantity, clear, quantityOf } = useCart();
  const { data, error, isLoading, mutate } = useSWR<Produto[]>("/produtos", fetcher, { refreshInterval: 15_000 });
  const [categoria, setCategoria] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  // Sem opção pré-marcada: o atendente precisa perguntar como o cliente vai pagar.
  const [pagamento, setPagamento] = useState<FormaPagamento | null>(null);
  const [revisando, setRevisando] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [registrado, setRegistrado] = useState<Pedido | null>(null);

  const categorias = useMemo(() => [...new Set((data ?? []).map((p) => p.categoria))], [data]);
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (data ?? []).filter(
      (p) => (!categoria || p.categoria === categoria) && (!termo || p.nome.toLowerCase().includes(termo)),
    );
  }, [data, categoria, busca]);

  const registrar = async () => {
    setSending(true);
    setFailure(null);
    try {
      // Só ids e quantidades: preços e total são calculados no servidor.
      const pedido = await api<Pedido>("/pedidos/balcao", {
        method: "POST",
        json: {
          itens: items.map((i) => ({ id_produto: i.id_produto, quantidade: i.quantidade })),
          forma_pagamento: pagamento,
        },
      });
      clear();
      setBusca("");
      setPagamento(null);
      setRevisando(false);
      setRegistrado(pedido);
      await mutate();
    } catch (e) {
      setFailure(e instanceof ApiError ? e.message : "Não foi possível registrar o pedido.");
      await mutate(); // o estoque pode ter mudado
    } finally {
      setSending(false);
    }
  };

  const sair = (
    <button type="button" onClick={logout} className="flex items-center gap-1.5 text-sm font-semibold text-ifma-azul">
      <LogOut className="size-4" aria-hidden />
      Sair
    </button>
  );

  if (registrado) {
    return (
      <>
        <PageHeader title="Pedido registrado" action={sair} />
        <div className="flex flex-col gap-3 px-4">
          <Card raised className="flex flex-col items-center gap-2 py-8 text-center">
            <CheckCircle2 className="size-12 text-ifma-verde" aria-hidden />
            <p className="text-sm text-tinta-suave">Informe este código ao cliente</p>
            <OrderCode code={registrado.codigo} className="text-6xl" />
            <p className="text-sm">
              {registrado.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(", ")}
            </p>
            <p className="text-2xl font-bold">{formatMoney(registrado.total)}</p>
            <p className="font-semibold">{paymentInfo(registrado.forma_pagamento).label}</p>
            <p className="text-sm text-tinta-suave">Já está na fila da cantina</p>
          </Card>
          <Button icon={<Plus className="size-5" aria-hidden />} onClick={() => setRegistrado(null)}>
            Novo pedido
          </Button>
        </div>
      </>
    );
  }

  // Etapa de conferência: o atendente lê o pedido com o cliente e escolhe o pagamento antes de registrar.
  if (revisando && count > 0) {
    return (
      <>
        <PageHeader title="Conferir pedido" subtitle="Confirme com o cliente antes de registrar" action={sair} />

        <div className="flex flex-col gap-3 px-4 pb-48">
          {failure && (
            <Alert tone="error" title={failure}>
              Volte para ajustar os itens.
            </Alert>
          )}

          <Card>
            <h2 className="text-lg font-bold">Resumo</h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              {items.map((i) => (
                <li key={i.id_produto} className="flex justify-between gap-3">
                  <span>
                    {i.quantidade}× {i.nome}
                  </span>
                  <span className="whitespace-nowrap">{formatMoney(i.preco * i.quantidade)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-borda pt-3 text-xl font-bold">
              <span>Total</span>
              <span>{formatMoney(total)}</span>
            </div>
          </Card>

          <PaymentPicker
            value={pagamento}
            onChange={setPagamento}
            total={total}
            pixHint="Aponte a câmera do banco para o código"
          />
          {pagamento && pagamento !== "Pix" && (
            <Alert tone="info" title="Pagamento na entrega">
              O cliente paga no {pagamento.toLowerCase()} quando retirar o pedido.
            </Alert>
          )}
        </div>

        <StickyAction>
          {/* Fundo sólido: o conteúdo rola por trás dos dois botões sem se misturar com eles. */}
          <div className="-mx-4 -mb-4 flex flex-col gap-2 border-t border-borda bg-fundo p-4">
            <Button
              disabled={!pagamento}
              loading={sending}
              icon={!sending && <Store className="size-5" aria-hidden />}
              onClick={registrar}
            >
              {!pagamento
                ? "Escolha o pagamento"
                : pagamento === "Pix"
                  ? "Pix recebido · Confirmar pedido"
                  : `Confirmar pedido · ${formatMoney(total)}`}
            </Button>
            <Button
              variant="secondary"
              disabled={sending}
              onClick={() => {
                setFailure(null);
                setRevisando(false);
              }}
            >
              Voltar e alterar itens
            </Button>
          </div>
        </StickyAction>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Balcão" subtitle="Registre o pedido presencial" action={sair} />

      <div className="flex flex-col gap-3 px-4 pb-24">
        <Input
          type="search"
          aria-label="Buscar produto"
          placeholder="Buscar produto"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip selected={categoria === null} onClick={() => setCategoria(null)}>
            Todos
          </Chip>
          {categorias.map((nome) => (
            <Chip key={nome} selected={categoria === nome} onClick={() => setCategoria(nome)}>
              {nome}
            </Chip>
          ))}
        </div>

        {error && <Alert tone="error" title="Não foi possível carregar os produtos" />}
        {isLoading && <div className="h-40 animate-pulse rounded-2xl bg-neutro" aria-busy="true" />}
        {data && visiveis.length === 0 && (
          <p className="py-8 text-center text-tinta-suave">Nenhum produto à venda agora.</p>
        )}

        {visiveis.map((produto) => {
          const quantidade = quantityOf(produto.id_produto);
          const esgotado = produto.disponibilidade === "ESGOTADO";
          return (
            <Card key={produto.id_produto} className="flex items-center justify-between gap-3 p-3.5">
              <div className="min-w-0">
                <p className={cn("font-semibold", esgotado && "text-tinta-suave")}>{produto.nome}</p>
                <p className="mb-1.5 text-sm font-bold">{formatMoney(toNumber(produto.preco))}</p>
                <AvailabilityBadge disponibilidade={produto.disponibilidade} estoque={produto.estoque} />
              </div>
              <QuantityStepper
                value={quantidade}
                min={0}
                max={maxQuantity(produto)}
                label={produto.nome}
                onChange={(q) => {
                  setFailure(null);
                  if (quantidade === 0) add(produto, q);
                  else setQuantity(produto.id_produto, q);
                }}
              />
            </Card>
          );
        })}

        {count > 0 && (
          <Button variant="ghost" className="h-10 text-sm" onClick={clear}>
            Limpar pedido
          </Button>
        )}
      </div>

      <StickyAction>
        <Button
          disabled={count === 0}
          icon={<Store className="size-5" aria-hidden />}
          onClick={() => {
            setFailure(null);
            setRevisando(true);
          }}
        >
          {count === 0
            ? "Adicione itens ao pedido"
            : `Revisar pedido · ${count} ${count === 1 ? "item" : "itens"} · ${formatMoney(total)}`}
        </Button>
      </StickyAction>
    </>
  );
}
