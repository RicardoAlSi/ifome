import { z } from "zod";
import { bodyId, checkTimeRange, money, positiveId, timeValue } from "./common.js";

// .strict() rejeita campos desconhecidos no corpo (evita mass assignment).
export const createProductSchema = z
  .object({
    id_categoria: bodyId,
    nome: z.string().trim().min(1).max(150),
    descricao: z.string().trim().max(5000).nullable().optional().default(null),
    preco: money,
    foto: z.string().trim().max(255).nullable().optional().default(null),
    horario_inicio: timeValue.nullable().optional().default(null),
    horario_fim: timeValue.nullable().optional().default(null),
    estoque: z.number().int().nonnegative().max(1_000_000).optional().default(0),
    estoque_minimo: z.number().int().nonnegative().max(1_000_000).nullable().optional().default(null),
    ativo: z.boolean().optional().default(true),
    controla_estoque: z.boolean().optional().default(true),
  })
  .strict()
  .superRefine(checkTimeRange);

// PATCH: nenhum campo tem valor padrão, para não sobrescrever o que não foi enviado.
// Os horários continuam vindo em par (ambos enviados ou ambos ausentes).
export const patchProductSchema = z
  .object({
    id_categoria: bodyId.optional(),
    nome: z.string().trim().min(1).max(150).optional(),
    descricao: z.string().trim().max(5000).nullable().optional(),
    preco: money.optional(),
    foto: z.string().trim().max(255).nullable().optional(),
    horario_inicio: timeValue.nullable().optional(),
    horario_fim: timeValue.nullable().optional(),
    estoque: z.number().int().nonnegative().max(1_000_000).optional(),
    estoque_minimo: z.number().int().nonnegative().max(1_000_000).nullable().optional(),
    ativo: z.boolean().optional(),
    controla_estoque: z.boolean().optional(),
  })
  .strict()
  .superRefine((product, context) => {
    const hasStart = product.horario_inicio !== undefined;
    const hasEnd = product.horario_fim !== undefined;

    if (hasStart !== hasEnd) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasStart ? "horario_fim" : "horario_inicio"],
        message: "Informe os dois horários de venda ou deixe ambos vazios.",
      });
      return;
    }
    if (hasStart) checkTimeRange(product, context);
  });

export const listProductsQuerySchema = z.object({
  categoriaId: positiveId.optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type PatchProductInput = z.infer<typeof patchProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
