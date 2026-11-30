import { Router } from "express";
import { login, me } from "../controllers/usuarioController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { loginSchema } from "../schemas/index.js";

const router = Router();

router.post("/login", validate({ body: loginSchema }), asyncHandler(login));
router.get("/me", requireAuth, asyncHandler(me));

export default router;
