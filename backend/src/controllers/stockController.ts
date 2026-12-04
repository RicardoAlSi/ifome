import type { Request, Response } from "express";
import { AppError } from "../lib/http.js";
import { listProducts } from "../models/productModel.js";
import { toLocalDate } from "../models/slotRules.js";
import {
  countMovementsToday,
  createStockMovement,
  listStockMovements,
  setSoldOut,
} from "../models/stockModel.js";
import type { CreateStockMovementInput, ListStockMovementsQuery, SetSoldOutInput } from "../schemas/index.js";

export const updateSoldOut = async (req: Request, res: Response): Promise<void> => {
  const { esgotado } = req.body as SetSoldOutInput;
  await setSoldOut(req.params.id as unknown as number, esgotado);
  res.status(200).json({ esgotado });
};

// Tela de estoque: produtos (mesmo inativos, para reposição) + histórico recente + contagem do dia.
export const getStock = async (req: Request, res: Response): Promise<void> => {
  const { limite } = req.query as unknown as ListStockMovementsQuery;
  const day = toLocalDate(new Date());

  const [produtos, movimentacoes, movimentacoesHoje] = await Promise.all([
    listProducts(),
    listStockMovements(limite ?? 30),
    countMovementsToday(day),
  ]);

  res.status(200).json({ produtos, movimentacoes, movimentacoes_hoje: movimentacoesHoje });
};

// Registra entrada, saída ou perda e devolve o saldo já atualizado do produto.
export const createMovement = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const body = req.body as CreateStockMovementInput;

  const produto = await createStockMovement({
    idProduto: body.id_produto,
    idUsuario: auth.sub,
    tipo: body.tipo,
    quantidade: body.quantidade,
    motivo: body.motivo ?? null,
  });

  res.status(201).json({ produto });
};
