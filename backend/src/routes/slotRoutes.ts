import { Router } from "express";
import { notImplemented } from "../controllers/notImplementedController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { listSlotsQuerySchema } from "../schemas/index.js";

const router = Router();

router.get(
  "/",
  requireAuth,
  validate({ query: listSlotsQuerySchema }),
  asyncHandler(notImplemented("Listagem de janelas")),
);

export default router;
