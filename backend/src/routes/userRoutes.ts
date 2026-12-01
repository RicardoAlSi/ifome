import { Router } from "express";
import { createUsuario, listPerfis, listUsuarios, patchUsuario } from "../controllers/usuarioController.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middlewares/auth.js";
import { PERFIS, requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import {
  createUsuarioSchema,
  idParams,
  listUsuariosQuerySchema,
  patchUsuarioSchema,
} from "../schemas/index.js";

const router = Router();
const gestao = [requireAuth, requireRole(PERFIS.GESTAO)];

router.get("/perfis", ...gestao, asyncHandler(listPerfis));
router.get("/", ...gestao, validate({ query: listUsuariosQuerySchema }), asyncHandler(listUsuarios));
router.post("/", ...gestao, validate({ body: createUsuarioSchema }), asyncHandler(createUsuario));
router.patch("/:id", ...gestao, validate({ params: idParams, body: patchUsuarioSchema }), asyncHandler(patchUsuario));

export default router;
