import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getMenu,
  getProduct,
  getProducts,
  updateProduct,
} from "../controllers/productController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import { createProductSchema, idParams, listProductsQuerySchema, patchProductSchema } from "../schemas/index.js";

const router = Router();

// Quem gerencia o catálogo. Autenticação e perfil são checados antes da validação do corpo.
const gerencia = [requireAuth, requireRole(PERFIS.CANTINA, PERFIS.GESTAO)];

// Cardápio público (README: GET /api/produtos)
router.get("/", validate({ query: listProductsQuerySchema }), asyncHandler(getMenu));
router.get("/admin", ...gerencia, validate({ query: listProductsQuerySchema }), asyncHandler(getProducts));
router.get("/:id", requireAuth, validate({ params: idParams }), asyncHandler(getProduct));
router.post("/", ...gerencia, validate({ body: createProductSchema }), asyncHandler(createProduct));
router.put("/:id", ...gerencia, validate({ params: idParams, body: createProductSchema }), asyncHandler(updateProduct));
router.patch("/:id", ...gerencia, validate({ params: idParams, body: patchProductSchema }), asyncHandler(updateProduct));
router.delete("/:id", ...gerencia, validate({ params: idParams }), asyncHandler(deleteProduct));

export default router;
