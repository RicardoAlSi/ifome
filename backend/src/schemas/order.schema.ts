import { z } from "zod";
import { bodyId, dateValue } from "./common.js";

export const ORDER_STATUS = [
  "RECEBIDO",
  "EM_PREPARO",
  "PRONTO",
  "ENTREGUE",
  "CANCELADO",
  "NAO_RETIRADO",
] as const;

const orderItem = z
  .object({
    id_produto: bodyId,
    quantidade: z.number().int().min(1).max(20),
  })
  .strict();

// Itens sem produto repetido (a PK de item_pedido é id_pedido + id_produto).
const orderItems = z
  .array(orderItem)
  .min(1, "O pedido precisa ter ao menos um item.")
  .max(30)
  .refine((items) => new Set(items.map((i) => i.id_produto)).size === items.length, {
    message: "Produto repetido no pedido; some as quantidades.",
  });

// Pedido online: preço, total, aluno e data NÃO vêm do cliente.
// O servidor lê o aluno do JWT e busca preços e total no banco.
export const createOrderSchema = z
  .object({
    id_janela: bodyId,
    itens: orderItems,
    // Pix é pago (simulado) ao confirmar; as demais formas, na retirada.
    forma_pagamento: z.enum(["Pix", "Débito", "Crédito", "Dinheiro"]).optional(),
  })
  .strict();

// Pedido presencial (balcão), feito pela cantina.
export const createCounterOrderSchema = z
  .object({
    itens: orderItems,
    forma_pagamento: z.string().trim().min(1).max(40).optional(),
  })
  .strict();

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUS),
    motivo: z.string().trim().min(1).max(500).optional(),
  })
  .strict()
  .superRefine((data, context) => {
    if (data.status === "CANCELADO" && !data.motivo) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["motivo"],
        message: "Informe o motivo do cancelamento.",
      });
    }
  });

// Entrega pelo código (ex.: A-042).
export const deliverByCodeSchema = z
  .object({
    codigo: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]-\d{3}$/, "Código inválido."),
  })
  .strict();

// Cancelamento: o aluno não precisa de motivo; a cantina precisa (checado no controller, por perfil).
export const cancelOrderSchema = z
  .object({ motivo: z.string().trim().min(1).max(500).optional() })
  .strict();

// Histórico do aluno. "ativo=true" devolve só os pedidos de hoje que ainda não terminaram.
export const listMyOrdersQuerySchema = z.object({
  ativo: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

// Fila da cantina: pedidos de um dia (padrão: hoje), opcionalmente de um status.
export const listOrdersQuerySchema = z.object({
  data: dateValue.optional(),
  status: z.enum(ORDER_STATUS).optional(),
});

export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type ListMyOrdersQuery = z.infer<typeof listMyOrdersQuerySchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreateCounterOrderInput = z.infer<typeof createCounterOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
