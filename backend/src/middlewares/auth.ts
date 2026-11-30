import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../lib/http.js";

export type AuthPayload = {
  sub: number;
  id_perfil: number;
  perfil: string;
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(new AppError(401, "Autenticação necessária."));
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    next(new AppError(500, "JWT_SECRET não configurado."));
    return;
  }

  try {
    const payload = jwt.verify(token, secret) as jwt.JwtPayload;
    const sub = Number(payload.sub);
    if (!Number.isInteger(sub) || sub <= 0) {
      next(new AppError(401, "Token inválido."));
      return;
    }
    req.auth = {
      sub,
      id_perfil: Number(payload.id_perfil),
      perfil: String(payload.perfil ?? ""),
    };
    next();
  } catch {
    next(new AppError(401, "Token inválido ou expirado."));
  }
};
