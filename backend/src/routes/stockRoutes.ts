import { Router } from "express";
import { createMovement, getStock, updateSoldOut } from "../controllers/stockController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import {
  createStockMovementSchema,
  idParams,
  listStockMovementsQuerySchema,
  setSoldOutSchema,
} from "../schemas/index.js";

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

router.patch(
  "/produtos/:id/esgotado",
  requireAuth,
  requireRole(PERFIS.CANTINA),
  validate({ params: idParams, body: setSoldOutSchema }),
  asyncHandler(updateSoldOut),
);

export default router;
