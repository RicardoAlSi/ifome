import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AppError } from "../lib/http.js";
import { findUsuarioById, findUsuarioByMatricula, toUsuarioPublico } from "../models/usuarioModel.js";
import type { LoginInput } from "../schemas/index.js";

const signToken = (payload: { sub: number; id_perfil: number; perfil: string }): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new AppError(500, "JWT_SECRET não configurado.");
  return jwt.sign(payload, secret, { expiresIn: "8h" });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { matricula, senha } = req.body as LoginInput;

  const usuario = await findUsuarioByMatricula(matricula);
  if (!usuario || !Boolean(usuario.ativo)) {
    throw new AppError(401, "Matrícula ou senha inválidos.");
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
  if (!senhaValida) {
    throw new AppError(401, "Matrícula ou senha inválidos.");
  }

  const payload = {
    sub: usuario.id_usuario,
    id_perfil: usuario.id_perfil,
    perfil: usuario.perfil,
  };

  res.status(200).json({
    token: signToken(payload),
    usuario: toUsuarioPublico(usuario),
  });
};

export const me = async (req: Request, res: Response): Promise<void> => {
  const auth = req.auth;
  if (!auth) throw new AppError(401, "Autenticação necessária.");

  const usuario = await findUsuarioById(auth.sub);
  if (!usuario || !Boolean(usuario.ativo)) {
    throw new AppError(401, "Usuário não encontrado ou inativo.");
  }

  res.status(200).json(toUsuarioPublico(usuario));
};
