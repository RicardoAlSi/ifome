import type { Request, Response } from "express";
import { AppError } from "../lib/http.js";
import { normalizePerfil, PERFIS } from "../middlewares/requireRole.js";
import {
  advanceOrderStatus,
  cancelOrder as cancelOrderInDb,
  createCounterOrder,
  createOnlineOrder,
  deliverOrderByCode,
  findOrderById,
  listOrdersByUser,
  listOrdersForStaff,
} from "../models/orderModel.js";
import { toLocalDate } from "../models/slotRules.js";
import type {
  CancelOrderInput,
  CreateCounterOrderInput,
  CreateOrderInput,
  ListMyOrdersQuery,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from "../schemas/index.js";

// Dados já validados pelo middleware `validate` (createOrderSchema). O aluno vem do JWT,
// nunca do corpo; preços e total são calculados no servidor.
export const createOrder = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const body = req.body as CreateOrderInput;

  const id = await createOnlineOrder({
    idUsuario: auth.sub,
    idJanela: body.id_janela,
    itens: body.itens,
    formaPagamento: body.forma_pagamento,
  });
  const order = await findOrderById(id);
  res.status(201).json(withoutOwner(order));
};

// Pedido presencial, feito pelo perfil BALCAO. Preços e total também vêm do banco.
export const createCounterSale = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const body = req.body as CreateCounterOrderInput;

  const id = await createCounterOrder({
    idOperador: auth.sub,
    itens: body.itens,
    formaPagamento: body.forma_pagamento ?? "NO_BALCAO",
  });
  res.status(201).json(withoutOwner(await findOrderById(id)));
};

export const getOrder = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");

  const order = await findOrderById(req.params.id as unknown as number);
  // O aluno só enxerga os próprios pedidos; para os outros responde 404 (não revela que existem).
  const perfil = normalizePerfil(auth.perfil);
  const isStudent = perfil === PERFIS.ALUNO;
  // O terminal do balcão só enxerga pedidos de balcão.
  const hiddenFromCounter = perfil === PERFIS.BALCAO && order?.origem !== "BALCAO";
  if (!order || hiddenFromCounter || (isStudent && order.id_usuario !== auth.sub)) {
    throw new AppError(404, "Pedido não encontrado.");
  }
  res.status(200).json(withoutOwner(order));
};

// Histórico do próprio aluno (o id vem do JWT). ?ativo=true devolve só os pedidos de hoje em andamento.
export const getMyOrders = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const { ativo } = req.query as unknown as ListMyOrdersQuery;

  res.status(200).json(await listOrdersByUser(auth.sub, { onlyActive: ativo === true, today: toLocalDate(new Date()) }));
};

// Fila da cantina: pedidos do dia (ou de outra data, via ?data=), já ordenados por status.
export const listOrders = async (req: Request, res: Response): Promise<void> => {
  const { data, status } = req.query as unknown as ListOrdersQuery;
  const day = data ?? toLocalDate(new Date());
  res.status(200).json(await listOrdersForStaff({ data: day, status }));
};

// Entrega pelo código (A-042) sem precisar procurar o pedido na fila.
export const deliverOrder = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const { codigo } = req.body as { codigo: string };

  const id = await deliverOrderByCode(codigo, auth.sub, toLocalDate(new Date()));
  res.status(200).json(withoutOwner(await findOrderById(id)));
};

// O aluno cancela o próprio pedido enquanto ele está Recebido; a cantina cancela com motivo.
export const cancelOrder = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const { motivo } = req.body as CancelOrderInput;

  const role = normalizePerfil(auth.perfil) === PERFIS.CANTINA ? "CANTINA" : "ALUNO";
  if (role === "CANTINA" && !motivo) {
    throw new AppError(400, "Informe o motivo do cancelamento.", undefined, "MOTIVO_OBRIGATORIO");
  }

  const id = req.params.id as unknown as number;
  await cancelOrderInDb(id, { idUsuario: auth.sub, role }, motivo ?? null);
  res.status(200).json(withoutOwner(await findOrderById(id)));
};

// Rota da cantina: avança o status. "CANCELADO" passa pelo cancelamento, que devolve o estoque
// (o schema já exige o motivo nesse caso).
export const updateOrderStatus = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");
  const { status, motivo } = req.body as UpdateOrderStatusInput;
  const id = req.params.id as unknown as number;

  if (status === "CANCELADO") {
    await cancelOrderInDb(id, { idUsuario: auth.sub, role: "CANTINA" }, motivo ?? null);
  } else {
    await advanceOrderStatus(id, auth.sub, status, motivo ?? null);
  }
  res.status(200).json(withoutOwner(await findOrderById(id)));
};

const withoutOwner = <T extends { id_usuario: number | null } | null>(order: T) => {
  if (!order) return order;
  const { id_usuario: _owner, ...rest } = order;
  return rest;
};
