import { Router } from "express";
import authRoutes from "./authRoutes.js";
import orderRoutes from "./orderRoutes.js";
import productRoutes from "./productRoutes.js";
import slotRoutes from "./slotRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

router.use("/auth", authRoutes);
router.use("/produtos", productRoutes);
router.use("/janelas", slotRoutes);
router.use("/pedidos", orderRoutes);

export default router;
