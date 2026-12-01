import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AppError } from "../lib/http.js";
import {
  createUsuario as createUsuarioInDb,
  findUsuarioById,
  findUsuarioByMatricula,
  listPerfis as listPerfisInDb,
  listUsuarios as listUsuariosInDb,
  toUsuarioPublico,
  updateUsuario as updateUsuarioInDb,
} from "../models/usuarioModel.js";
import type {
  CreateUsuarioInput,
  ListUsuariosQuery,
  LoginInput,
  PatchUsuarioInput,
} from "../schemas/index.js";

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

export const listUsuarios = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListUsuariosQuery;
  const usuarios = await listUsuariosInDb(query);
  res.status(200).json(usuarios);
};

export const createUsuario = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as CreateUsuarioInput;
  const senha_hash = await bcrypt.hash(body.senha, 10);
  const created = await createUsuarioInDb({
    nome: body.nome,
    email: body.email ?? null,
    matricula: body.matricula ?? null,
    curso: body.curso ?? null,
    senha_hash,
    id_perfil: body.id_perfil,
    ativo: body.ativo ?? true,
  });
  res.status(201).json(created);
};

export const patchUsuario = async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body as PatchUsuarioInput;

  const patch: Record<string, unknown> = { ...body };
  if (body.senha) {
    patch.senha_hash = await bcrypt.hash(body.senha, 10);
    delete patch.senha;
  }

  const updated = await updateUsuarioInDb(id, patch as any);
  res.status(200).json(updated);
};

export const listPerfis = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json(await listPerfisInDb());
};
