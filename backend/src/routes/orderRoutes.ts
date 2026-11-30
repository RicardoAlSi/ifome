import { Router } from "express";
import { notImplemented } from "../controllers/notImplementedController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import { createOrderSchema, idParams, updateOrderStatusSchema } from "../schemas/index.js";

const router = Router();

// Todas as rotas de pedido exigem login.
router.use(requireAuth);

router.post(
  "/",
  requireRole(PERFIS.ALUNO),
  validate({ body: createOrderSchema }),
  asyncHandler(notImplemented("Criação de pedido")),
);
router.get("/meus", requireRole(PERFIS.ALUNO), asyncHandler(notImplemented("Histórico de pedidos")));
// Qualquer perfil logado chega aqui; o controller deve garantir que o ALUNO só veja o próprio pedido.
router.get("/:id", validate({ params: idParams }), asyncHandler(notImplemented("Detalhe do pedido")));
// O ALUNO cancela só o próprio pedido (o controller confere o dono); a CANTINA cancela com motivo.
router.patch(
  "/:id/cancelar",
  requireRole(PERFIS.ALUNO, PERFIS.CANTINA),
  validate({ params: idParams }),
  asyncHandler(notImplemented("Cancelamento de pedido")),
);
router.patch(
  "/:id/status",
  requireRole(PERFIS.CANTINA),
  validate({ params: idParams, body: updateOrderStatusSchema }),
  asyncHandler(notImplemented("Atualização de status do pedido")),
);

export default router;
