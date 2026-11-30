import { Router } from "express";
import { notImplemented } from "../controllers/notImplementedController.js";
import { cancelOrder, createOrder, getMyOrders, getOrder } from "../controllers/orderController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import {
  cancelOrderSchema,
  createOrderSchema,
  idParams,
  listMyOrdersQuerySchema,
  updateOrderStatusSchema,
} from "../schemas/index.js";

const router = Router();

// Todas as rotas de pedido exigem login.
router.use(requireAuth);

router.post("/", requireRole(PERFIS.ALUNO), validate({ body: createOrderSchema }), asyncHandler(createOrder));
router.get(
  "/meus",
  requireRole(PERFIS.ALUNO),
  validate({ query: listMyOrdersQuerySchema }),
  asyncHandler(getMyOrders),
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
  asyncHandler(notImplemented("Atualização de status do pedido")),
);

export default router;
