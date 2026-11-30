import { Router } from "express";
import { notImplemented } from "../controllers/notImplementedController.js";
import { asyncHandler } from "../lib/http.js";
import { validate } from "../middlewares/validate.js";
import { loginSchema } from "../schemas/index.js";

const router = Router();

router.post("/login", validate({ body: loginSchema }), asyncHandler(notImplemented("Login")));
router.get("/me", asyncHandler(notImplemented("Consulta do usuário autenticado")));

export default router;
