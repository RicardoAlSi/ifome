import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/http.js";

// Perfis do sistema (tabela `perfil`). Os nomes são comparados sem acento e em maiúsculas,
// então "Gestão", "GESTAO" e "gestao" valem o mesmo.
export const PERFIS = {
  ALUNO: "ALUNO",
  CANTINA: "CANTINA",
  GESTAO: "GESTAO",
  BENEFICIO: "BENEFICIO",
  /** Terminal de atendimento presencial: só registra pedidos de balcão. */
  BALCAO: "BALCAO",
} as const;

export type PerfilNome = (typeof PERFIS)[keyof typeof PERFIS];

export const normalizePerfil = (perfil: string): string =>
  perfil
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toUpperCase();

// Deve vir DEPOIS de `requireAuth`. Responde 401 sem login e 403 se o perfil não for permitido.
// Uso: router.post("/", requireAuth, requireRole(PERFIS.CANTINA, PERFIS.GESTAO), ...)
export const requireRole =
  (...allowed: PerfilNome[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError(401, "Autenticação necessária."));
      return;
    }
    if (!allowed.includes(normalizePerfil(req.auth.perfil) as PerfilNome)) {
      next(new AppError(403, "Você não tem permissão para esta ação."));
      return;
    }
    next();
  };
