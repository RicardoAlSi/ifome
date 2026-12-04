import { z } from "zod";
import { bodyId } from "./common.js";

// VENDA é gerado pelo sistema na entrega do pedido; a cantina só registra os demais.
export const createStockMovementSchema = z
  .object({
    id_produto: bodyId,
    tipo: z.enum(["ENTRADA", "SAIDA", "PERDA"]),
    quantidade: z.number().int().positive().max(1_000_000),
    motivo: z.string().trim().min(1).max(500).optional(),
  })
  .strict()
  .superRefine((data, context) => {
    if (data.tipo === "PERDA" && !data.motivo) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["motivo"],
        message: "Informe o motivo da perda.",
      });
    }
  });

// Produto sem contagem de unidades: a cantina só diz se esgotou.
export const setSoldOutSchema = z.object({ esgotado: z.boolean() }).strict();

export type SetSoldOutInput = z.infer<typeof setSoldOutSchema>;

// Histórico recente de movimentações exibido na tela de estoque.
export const listStockMovementsQuerySchema = z.object({
  limite: z.coerce.number().int().min(1).max(100).optional(),
});

export type CreateStockMovementInput = z.infer<typeof createStockMovementSchema>;
export type ListStockMovementsQuery = z.infer<typeof listStockMovementsQuerySchema>;
