import type { Request, Response } from "express";
import type { ResultSetHeader } from "mysql2";
import { z } from "zod";
import { db } from "../lib/db.js";
import {
  createProduct as insertProduct,
  findProductById,
  listMenuProducts,
  listProducts,
  type ProductData,
} from "../models/productModel.js";

const positiveId = z.coerce.number().int().positive();
// Horário opcional: quando não informado, o produto pode ser vendido o dia todo.
const timeValue = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/, "Use o formato HH:MM ou HH:MM:SS.")
  .nullable()
  .optional()
  .default(null);

// Valida e aplica padrões ao corpo recebido antes de chamar o Model.
const productInput = z
  .object({
    id_categoria: z.number().int().positive(),
    nome: z.string().trim().min(1).max(150),
    descricao: z.string().trim().max(5000).nullable().optional().default(null),
    preco: z.number().finite().nonnegative(),
    foto: z.string().trim().max(255).nullable().optional().default(null),
    horario_inicio: timeValue,
    horario_fim: timeValue,
    estoque: z.number().int().nonnegative().optional().default(0),
    estoque_minimo: z.number().int().nonnegative().nullable().optional().default(null),
    ativo: z.boolean().optional().default(true),
  })
  .superRefine((product, context) => {
    const hasStart = product.horario_inicio !== null;
    const hasEnd = product.horario_fim !== null;

    // Os dois horários devem vir juntos; a regra do banco também exige fim posterior ao início.
    if (hasStart !== hasEnd) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasStart ? "horario_fim" : "horario_inicio"],
        message: "Informe os dois horários de venda ou deixe ambos vazios.",
      });
      return;
    }

    if (hasStart && hasEnd) {
      const toSeconds = (time: string) => {
        const [hours, minutes, seconds = "0"] = time.split(":");
        return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
      };

      if (toSeconds(product.horario_fim!) <= toSeconds(product.horario_inicio!)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["horario_fim"],
          message: "O horário final precisa ser posterior ao inicial.",
        });
      }
    }
  });

// Horário opcional sem valor padrão: no PATCH, a ausência do campo significa "não alterar".
const patchTimeValue = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/, "Use o formato HH:MM ou HH:MM:SS.")
  .nullable()
  .optional();

// Validação do PATCH: nenhum campo tem valor padrão, para não sobrescrever o que não foi enviado.
// O método .strict() rejeita chaves desconhecidas, como id_produto.
const productPatchInput = z
  .object({
    id_categoria: z.number().int().positive().optional(),
    nome: z.string().trim().min(1).max(150).optional(),
    descricao: z.string().trim().max(5000).nullable().optional(),
    preco: z.number().finite().nonnegative().optional(),
    foto: z.string().trim().max(255).nullable().optional(),
    horario_inicio: patchTimeValue,
    horario_fim: patchTimeValue,
    estoque: z.number().int().nonnegative().optional(),
    estoque_minimo: z.number().int().nonnegative().nullable().optional(),
    ativo: z.boolean().optional(),
  })
  .strict()
  .superRefine((product, context) => {
    const hasStart = product.horario_inicio !== undefined;
    const hasEnd = product.horario_fim !== undefined;

    // Os horários continuam vindo em par, como no cadastro.
    if (hasStart !== hasEnd) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasStart ? "horario_fim" : "horario_inicio"],
        message: "Informe os dois horários de venda ou deixe ambos vazios.",
      });
      return;
    }

    if (!hasStart || !hasEnd) return;

    const start = product.horario_inicio ?? null;
    const end = product.horario_fim ?? null;

    // Limpar os dois horários é válido; limpar apenas um não é.
    if ((start === null) !== (end === null)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["horario_fim"],
        message: "Informe os dois horários de venda ou deixe ambos vazios.",
      });
      return;
    }

    if (start !== null && end !== null) {
      const toSeconds = (time: string) => {
        const [hours, minutes, seconds = "0"] = time.split(":");
        return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
      };

      if (toSeconds(end) <= toSeconds(start)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["horario_fim"],
          message: "O horário final precisa ser posterior ao inicial.",
        });
      }
    }
  });

// Colunas que o UPDATE pode alterar; a lista é fixa para nenhum nome vir da requisição.
const UPDATABLE_COLUMNS = [
  "id_categoria",
  "nome",
  "descricao",
  "preco",
  "foto",
  "horario_inicio",
  "horario_fim",
  "estoque",
  "estoque_minimo",
  "ativo",
] as const;

const isForeignKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "ER_NO_REFERENCED_ROW_2";

// Violações das constraints CHECK do produto (preço, estoque e horário).
const isCheckConstraintError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error.code === "ER_CHECK_CONSTRAINT_VIOLATED" || error.code === "ER_WARN_DATA_OUT_OF_RANGE");

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  // Dados inválidos param aqui e não chegam à consulta INSERT.
  const parsed = productInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ erro: "Dados do produto inválidos.", detalhes: parsed.error.issues });
    return;
  }

  try {
    // Insere o produto e consulta novamente para responder com os dados completos e o ID criado.
    const id = await insertProduct(parsed.data);
    const product = await findProductById(id);
    res.status(201).json(product);
  } catch (error) {
    if (isForeignKeyError(error)) {
      res.status(400).json({ erro: "A categoria informada não existe." });
      return;
    }
    console.error("Erro ao cadastrar produto:", error);
    res.status(500).json({ erro: "Não foi possível cadastrar o produto." });
  }
};

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  // Permite filtrar a lista por categoria; sem categoria, retorna todos os produtos.
  const rawCategoryId = req.query.categoriaId;
  const parsedCategoryId =
    rawCategoryId === undefined ? undefined : positiveId.safeParse(rawCategoryId);

  if (parsedCategoryId && !parsedCategoryId.success) {
    res.status(400).json({ erro: "categoriaId deve ser um número inteiro positivo." });
    return;
  }

  try {
    const products = await listProducts(parsedCategoryId?.data);
    res.status(200).json(products);
  } catch (error) {
    console.error("Erro ao consultar produtos:", error);
    res.status(500).json({ erro: "Não foi possível consultar os produtos." });
  }
};

export const getProduct = async (req: Request, res: Response): Promise<void> => {
  // Valida o ID antes de consultar; produto inexistente recebe resposta 404.
  const parsedId = positiveId.safeParse(req.params.id);
  if (!parsedId.success) {
    res.status(400).json({ erro: "O id do produto deve ser um número inteiro positivo." });
    return;
  }

  try {
    const product = await findProductById(parsedId.data);
    if (!product) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }
    res.status(200).json(product);
  } catch (error) {
    console.error("Erro ao consultar produto:", error);
    res.status(500).json({ erro: "Não foi possível consultar o produto." });
  }
};

export const getMenu = async (req: Request, res: Response): Promise<void> => {
  // Leitura voltada ao aluno: o Model aplica os filtros de ativo e horário de venda.
  const rawCategoryId = req.query.categoriaId;
  const parsedCategoryId =
    rawCategoryId === undefined ? undefined : positiveId.safeParse(rawCategoryId);

  if (parsedCategoryId && !parsedCategoryId.success) {
    res.status(400).json({ erro: "categoriaId deve ser um número inteiro positivo." });
    return;
  }

  try {
    const products = await listMenuProducts(parsedCategoryId?.data);
    res.status(200).json(products);
  } catch (error) {
    console.error("Erro ao consultar o cardápio:", error);
    res.status(500).json({ erro: "Não foi possível carregar o cardápio." });
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  // Valida o ID antes de qualquer consulta de escrita.
  const parsedId = positiveId.safeParse(req.params.id);
  if (!parsedId.success) {
    res.status(400).json({ erro: "O id do produto deve ser um número inteiro positivo." });
    return;
  }

  // PUT exige o produto completo; PATCH aceita apenas os campos enviados.
  const parsed =
    req.method === "PUT"
      ? productInput.safeParse(req.body)
      : productPatchInput.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ erro: "Dados do produto inválidos.", detalhes: parsed.error.issues });
    return;
  }

  const data: Partial<ProductData> = parsed.data;

  // O SET recebe apenas nomes fixos de coluna; os valores vão sempre como parâmetros.
  const assignments: string[] = [];
  const values: (string | number | boolean | null)[] = [];

  for (const column of UPDATABLE_COLUMNS) {
    const value = data[column];
    if (value !== undefined) {
      assignments.push(`${column} = ?`);
      values.push(value);
    }
  }

  if (assignments.length === 0) {
    res.status(400).json({ erro: "Informe ao menos um campo para atualizar." });
    return;
  }

  try {
    // Confere a existência antes do UPDATE para responder 404 de forma explícita.
    const existing = await findProductById(parsedId.data);
    if (!existing) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    const [result] = await db.execute<ResultSetHeader>(
      `UPDATE produto SET ${assignments.join(", ")} WHERE id_produto = ?`,
      [...values, parsedId.data],
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    const product = await findProductById(parsedId.data);
    res.status(200).json(product);
  } catch (error) {
    if (isForeignKeyError(error)) {
      res.status(400).json({ erro: "A categoria informada não existe." });
      return;
    }
    if (isCheckConstraintError(error)) {
      res.status(400).json({ erro: "Dados do produto violam as regras do banco." });
      return;
    }
    console.error("Erro ao atualizar produto:", error);
    res.status(500).json({ erro: "Não foi possível atualizar o produto." });
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  // Valida o ID antes de consultar o produto.
  const parsedId = positiveId.safeParse(req.params.id);
  if (!parsedId.success) {
    res.status(400).json({ erro: "O id do produto deve ser um número inteiro positivo." });
    return;
  }

  try {
    const product = await findProductById(parsedId.data);
    if (!product) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    // Desativação idempotente: um produto já inativo continua respondendo com sucesso.
    if (!product.ativo) {
      res.status(200).json({ mensagem: "Produto já está inativo." });
      return;
    }

    // Soft delete: itens de pedidos e movimentações referenciam o produto,
    // então a linha é preservada e apenas sai do cardápio (ativo = FALSE).
    const [result] = await db.execute<ResultSetHeader>(
      "UPDATE produto SET ativo = FALSE WHERE id_produto = ?",
      [parsedId.data],
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    const updated = await findProductById(parsedId.data);
    res.status(200).json({ mensagem: "Produto desativado com sucesso.", produto: updated });
  } catch (error) {
    console.error("Erro ao desativar produto:", error);
    res.status(500).json({ erro: "Não foi possível desativar o produto." });
  }
};
