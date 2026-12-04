import { Router } from "express";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { listActiveCategories } from "../models/categoryModel.js";

const router = Router();

// Lista usada no formulário de produto (mesmos perfis que podem cadastrar produtos).
router.get(
  "/",
  requireAuth,
  requireRole(PERFIS.CANTINA, PERFIS.GESTAO),
  asyncHandler(async (_req, res) => {
    res.status(200).json(await listActiveCategories());
  }),
);

export default router;
