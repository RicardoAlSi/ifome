import type { Request, Response } from "express";
import { AppError } from "../lib/http.js";
import { normalizePerfil, PERFIS } from "../middlewares/requireRole.js";
import { createOnlineOrder, findOrderById } from "../models/orderModel.js";
import type { CreateOrderInput } from "../schemas/index.js";

// Dados já validados pelo middleware `validate` (createOrderSchema). O aluno vem do JWT,
// nunca do corpo; preços e total são calculados no servidor.
export const createOrder = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const body = req.body as CreateOrderInput;

  const id = await createOnlineOrder({ idUsuario: auth.sub, idJanela: body.id_janela, itens: body.itens });
  const order = await findOrderById(id);
  res.status(201).json(withoutOwner(order));
};

export const getOrder = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");

  const order = await findOrderById(req.params.id as unknown as number);
  // O aluno só enxerga os próprios pedidos; para os outros responde 404 (não revela que existem).
  const isStudent = normalizePerfil(auth.perfil) === PERFIS.ALUNO;
  if (!order || (isStudent && order.id_usuario !== auth.sub)) {
    throw new AppError(404, "Pedido não encontrado.");
  }
  res.status(200).json(withoutOwner(order));
};

const withoutOwner = <T extends { id_usuario: number | null } | null>(order: T) => {
  if (!order) return order;
  const { id_usuario: _owner, ...rest } = order;
  return rest;
};
