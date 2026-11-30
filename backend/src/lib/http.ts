import type { NextFunction, Request, Response } from "express";

export class AppError extends Error {
  status: number;
  details?: unknown;
  /** Código de máquina para o front decidir o que mostrar (ex.: JANELA_LOTADA). */
  codigo?: string;

  constructor(status: number, message: string, details?: unknown, codigo?: string) {
    super(message);
    this.status = status;
    this.details = details;
    this.codigo = codigo;
  }
}

export const asyncHandler =
  <T extends Request>(fn: (req: T, res: Response, next: NextFunction) => Promise<void>) =>
  (req: T, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
