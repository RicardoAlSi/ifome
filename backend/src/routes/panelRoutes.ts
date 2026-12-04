import { Router } from "express";
import { asyncHandler } from "../lib/http.js";
import { findPanelCodes } from "../models/panelModel.js";
import { toLocalDate } from "../models/slotRules.js";

const router = Router();

// Painel de chamada da TV: rota pública (sem login), só com os códigos de hoje.
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.status(200).json(await findPanelCodes(toLocalDate(new Date())));
  }),
);

export default router;
