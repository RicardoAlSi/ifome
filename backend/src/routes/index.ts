import { Router } from "express";
import authRoutes from "./authRoutes.js";
import categoryRoutes from "./categoryRoutes.js";
import orderRoutes from "./orderRoutes.js";
import panelRoutes from "./panelRoutes.js";
import productRoutes from "./productRoutes.js";
import slotRoutes from "./slotRoutes.js";
import stockRoutes from "./stockRoutes.js";
import userRoutes from "./userRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

router.use("/auth", authRoutes);
router.use("/produtos", productRoutes);
router.use("/categorias", categoryRoutes);
router.use("/janelas", slotRoutes);
router.use("/pedidos", orderRoutes);
router.use("/estoque", stockRoutes);
router.use("/usuarios", userRoutes);
router.use("/painel", panelRoutes);

export default router;
