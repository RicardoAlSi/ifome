import { Router } from "express";
import { createMovement, getStock } from "../controllers/stockController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import { createStockMovementSchema, listStockMovementsQuerySchema } from "../schemas/index.js";

const router = Router();

// A cantina opera o estoque; a gestão pode consultar. A leitura vem antes da autenticação de escrita.
router.get(
  "/",
  requireAuth,
  requireRole(PERFIS.CANTINA, PERFIS.GESTAO),
  validate({ query: listStockMovementsQuerySchema }),
  asyncHandler(getStock),
);
router.post(
  "/movimentacoes",
  requireAuth,
  requireRole(PERFIS.CANTINA),
  validate({ body: createStockMovementSchema }),
  asyncHandler(createMovement),
);

export default router;
