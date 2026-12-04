import type { Produto } from "./types";

export type ProductFormValues = {
  nome: string;
  descricao: string;
  idCategoria: string;
  preco: string;
  horarioInicio: string;
  horarioFim: string;
  controlaEstoque: boolean;
  estoque: string;
  estoqueMinimo: string;
};

export const emptyProductForm = (idCategoria = ""): ProductFormValues => ({
  nome: "",
  descricao: "",
  idCategoria,
  preco: "",
  horarioInicio: "07:00",
  horarioFim: "21:00",
  controlaEstoque: true,
  estoque: "0",
  estoqueMinimo: "",
});

export const formFromProduct = (p: Produto): ProductFormValues => ({
  nome: p.nome,
  descricao: p.descricao ?? "",
  idCategoria: String(p.id_categoria),
  preco: p.preco.replace(".", ","),
  horarioInicio: p.horario_inicio?.slice(0, 5) ?? "",
  horarioFim: p.horario_fim?.slice(0, 5) ?? "",
  controlaEstoque: p.controla_estoque,
  estoque: String(p.estoque),
  estoqueMinimo: p.estoque_minimo === null ? "" : String(p.estoque_minimo),
});

/** "4,50" ou "4.50" -> 4.5; devolve null se não for um valor válido em reais. */
export const parsePrice = (text: string): number | null => {
  const normalized = text.trim().replace(",", ".");
  return /^\d{1,8}(\.\d{1,2})?$/.test(normalized) ? Number(normalized) : null;
};

const parseCount = (text: string): number | null => (/^\d{1,7}$/.test(text.trim()) ? Number(text.trim()) : null);

export type ProductPayload = Record<string, string | number | boolean | null>;

/**
 * Monta o corpo do POST/PATCH de produto, ou devolve a primeira mensagem de erro.
 * Na edição o saldo não vai junto: quem muda estoque são as movimentações (ficam no histórico).
 */
export const buildProductPayload = (
  form: ProductFormValues,
  mode: "create" | "edit",
): { payload: ProductPayload } | { error: string } => {
  if (!form.nome.trim()) return { error: "Informe o nome do item." };
  if (!form.idCategoria) return { error: "Escolha a categoria." };

  const preco = parsePrice(form.preco);
  if (preco === null) return { error: "Informe um preço válido, como 4,50." };

  if (Boolean(form.horarioInicio) !== Boolean(form.horarioFim)) {
    return { error: "Preencha os dois horários de venda ou deixe ambos vazios." };
  }
  if (form.horarioInicio && form.horarioFim <= form.horarioInicio) {
    return { error: "O horário final precisa ser depois do inicial." };
  }

  const payload: ProductPayload = {
    id_categoria: Number(form.idCategoria),
    nome: form.nome.trim(),
    descricao: form.descricao.trim() || null,
    preco,
    horario_inicio: form.horarioInicio || null,
    horario_fim: form.horarioFim || null,
    controla_estoque: form.controlaEstoque,
  };

  if (form.controlaEstoque) {
    const minimo = form.estoqueMinimo.trim() ? parseCount(form.estoqueMinimo) : null;
    if (form.estoqueMinimo.trim() && minimo === null) return { error: "O estoque mínimo precisa ser um número inteiro." };
    payload.estoque_minimo = minimo;

    if (mode === "create") {
      const estoque = parseCount(form.estoque);
      if (estoque === null) return { error: "O estoque inicial precisa ser um número inteiro." };
      payload.estoque = estoque;
    }
  }

  return { payload };
};
