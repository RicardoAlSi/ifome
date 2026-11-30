import { Router } from "express";
import { notImplemented } from "../controllers/notImplementedController.js";
import { asyncHandler } from "../lib/http.js";
import { validate } from "../middlewares/validate.js";
import { createOrderSchema, idParams, updateOrderStatusSchema } from "../schemas/index.js";

const router = Router();

router.post("/", validate({ body: createOrderSchema }), asyncHandler(notImplemented("Criação de pedido")));
router.get("/meus", asyncHandler(notImplemented("Histórico de pedidos")));
router.get("/:id", validate({ params: idParams }), asyncHandler(notImplemented("Detalhe do pedido")));
router.patch("/:id/cancelar", validate({ params: idParams }), asyncHandler(notImplemented("Cancelamento de pedido")));
router.patch(
  "/:id/status",
  validate({ params: idParams, body: updateOrderStatusSchema }),
  asyncHandler(notImplemented("Atualização de status do pedido")),
);

export default router;
