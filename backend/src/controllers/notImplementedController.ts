import type { Request, Response } from "express";
import { AppError } from "../lib/http.js";

export const notImplemented = (feature: string) =>
  async (_req: Request, _res: Response): Promise<void> => {
    throw new AppError(501, `${feature} ainda não implementado.`);
  };
