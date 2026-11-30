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
import { validate } from "../middlewares/validate.js";
import { createProductSchema, idParams, listProductsQuerySchema, patchProductSchema } from "../schemas/index.js";

const router = Router();

// Cardápio público (README: GET /api/produtos)
router.get("/", validate({ query: listProductsQuerySchema }), asyncHandler(getMenu));
router.get("/admin", validate({ query: listProductsQuerySchema }), asyncHandler(getProducts));
router.get("/:id", validate({ params: idParams }), asyncHandler(getProduct));
router.post("/", validate({ body: createProductSchema }), asyncHandler(createProduct));
router.put("/:id", validate({ params: idParams, body: createProductSchema }), asyncHandler(updateProduct));
router.patch("/:id", validate({ params: idParams, body: patchProductSchema }), asyncHandler(updateProduct));
router.delete("/:id", validate({ params: idParams }), asyncHandler(deleteProduct));

export default router;
