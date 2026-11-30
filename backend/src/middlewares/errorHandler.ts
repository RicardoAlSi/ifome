import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/http.js";

export const notFound = (_req: Request, res: Response): void => {
  res.status(404).json({ erro: "Rota não encontrada." });
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      erro: error.message,
      ...(error.codigo ? { codigo: error.codigo } : {}),
      ...(error.details ? { detalhes: error.details } : {}),
    });
    return;
  }

  console.error("Erro interno:", error);
  res.status(500).json({ erro: "Erro interno do servidor." });
};
