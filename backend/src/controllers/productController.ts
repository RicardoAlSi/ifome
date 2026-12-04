import type { Request, Response } from "express";
import {
  createProduct as insertProduct,
  deactivateProduct,
  findProductById,
  hasUpdatableFields,
  listMenuProducts,
  listProducts,
  updateProduct as saveProduct,
  type ProductData,
} from "../models/productModel.js";
import type { CreateProductInput, ListProductsQuery } from "../schemas/index.js";

// A validação (Zod) acontece no middleware `validate` da rota; aqui os dados já chegam
// tratados. Rotas esperadas:
//   POST   /produtos      validate({ body: createProductSchema })
//   PUT    /produtos/:id  validate({ params: idParams, body: createProductSchema })
//   PATCH  /produtos/:id  validate({ params: idParams, body: patchProductSchema })
//   DELETE /produtos/:id  validate({ params: idParams })
//   GET    /produtos      validate({ query: listProductsQuerySchema })
//   GET    /produtos/:id  validate({ params: idParams })
//   GET    /cardapio      validate({ query: listProductsQuerySchema })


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

// O middleware `validate` já converteu o id da URL para número.
const idFrom = (req: Request): number => req.params.id as unknown as number;

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  const data = req.body as CreateProductInput;

  try {
    // Insere o produto e consulta novamente para responder com os dados completos e o ID criado.
    const id = await insertProduct(data);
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
  const { categoriaId } = req.query as ListProductsQuery;

  try {
    res.status(200).json(await listProducts(categoriaId));
  } catch (error) {
    console.error("Erro ao consultar produtos:", error);
    res.status(500).json({ erro: "Não foi possível consultar os produtos." });
  }
};

export const getProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await findProductById(idFrom(req));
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
  const { categoriaId } = req.query as ListProductsQuery;

  try {
    res.status(200).json(await listMenuProducts(categoriaId));
  } catch (error) {
    console.error("Erro ao consultar o cardápio:", error);
    res.status(500).json({ erro: "Não foi possível carregar o cardápio." });
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  const id = idFrom(req);
  // PUT chega com o produto completo (createProductSchema); PATCH, só com os campos enviados.
  const data = req.body as Partial<ProductData>;

  if (!hasUpdatableFields(data)) {
    res.status(400).json({ erro: "Informe ao menos um campo para atualizar." });
    return;
  }

  try {
    // Confere a existência antes do UPDATE para responder 404 de forma explícita.
    const existing = await findProductById(id);
    if (!existing) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    if (!(await saveProduct(id, data))) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    res.status(200).json(await findProductById(id));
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
  const id = idFrom(req);

  try {
    const product = await findProductById(id);
    if (!product) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    // Desativação idempotente: um produto já inativo continua respondendo com sucesso.
    if (!product.ativo) {
      res.status(200).json({ mensagem: "Produto já está inativo." });
      return;
    }

    // Soft delete (ver deactivateProduct no model): o produto só sai do cardápio.
    if (!(await deactivateProduct(id))) {
      res.status(404).json({ erro: "Produto não encontrado." });
      return;
    }

    res
      .status(200)
      .json({ mensagem: "Produto desativado com sucesso.", produto: await findProductById(id) });
  } catch (error) {
    console.error("Erro ao desativar produto:", error);
    res.status(500).json({ erro: "Não foi possível desativar o produto." });
  }
};
