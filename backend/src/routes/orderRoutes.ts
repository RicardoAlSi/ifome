import { Router } from "express";
import {
  cancelOrder,
  createCounterSale,
  createOrder,
  deliverOrder,
  getMyOrders,
  getOrder,
  listOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import {
  cancelOrderSchema,
  createCounterOrderSchema,
  createOrderSchema,
  deliverByCodeSchema,
  idParams,
  listMyOrdersQuerySchema,
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from "../schemas/index.js";

const router = Router();

// Todas as rotas de pedido exigem login.
router.use(requireAuth);

router.post("/", requireRole(PERFIS.ALUNO), validate({ body: createOrderSchema }), asyncHandler(createOrder));
// Atendimento presencial: rota exclusiva do perfil BALCAO.
router.post(
  "/balcao",
  requireRole(PERFIS.BALCAO),
  validate({ body: createCounterOrderSchema }),
  asyncHandler(createCounterSale),
);
router.get(
  "/meus",
  requireRole(PERFIS.ALUNO),
  validate({ query: listMyOrdersQuerySchema }),
  asyncHandler(getMyOrders),
);
// Fila da cantina (todos os pedidos do dia) e entrega rápida pelo código.
router.get(
  "/",
  requireRole(PERFIS.CANTINA, PERFIS.GESTAO),
  validate({ query: listOrdersQuerySchema }),
  asyncHandler(listOrders),
);
router.patch(
  "/entregar",
  requireRole(PERFIS.CANTINA),
  validate({ body: deliverByCodeSchema }),
  asyncHandler(deliverOrder),
);
// Qualquer perfil logado chega aqui; o controller garante que o ALUNO só veja o próprio pedido.
router.get("/:id", validate({ params: idParams }), asyncHandler(getOrder));
// O ALUNO cancela só o próprio pedido (o controller confere o dono); a CANTINA cancela com motivo.
router.patch(
  "/:id/cancelar",
  requireRole(PERFIS.ALUNO, PERFIS.CANTINA),
  validate({ params: idParams, body: cancelOrderSchema }),
  asyncHandler(cancelOrder),
);
router.patch(
  "/:id/status",
  requireRole(PERFIS.CANTINA),
  validate({ params: idParams, body: updateOrderStatusSchema }),
  asyncHandler(updateOrderStatus),
);

export default router;
