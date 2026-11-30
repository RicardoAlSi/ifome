import type { RowDataPacket } from "mysql2";
import { db } from "../lib/db.js";

export type UsuarioRow = RowDataPacket & {
  id_usuario: number;
  nome: string;
  email: string | null;
  senha_hash: string;
  matricula: string | null;
  curso: string | null;
  ativo: boolean | number;
  criado_em: Date;
  id_perfil: number;
  perfil: string;
};

export type UsuarioPublico = {
  id_usuario: number;
  nome: string;
  email: string | null;
  matricula: string | null;
  curso: string | null;
  ativo: boolean;
  criado_em: Date;
  id_perfil: number;
  perfil: string;
};

const SELECT_USUARIO = `
  SELECT
    u.id_usuario,
    u.nome,
    u.email,
    u.senha_hash,
    u.matricula,
    u.curso,
    u.ativo,
    u.criado_em,
    u.id_perfil,
    p.nome AS perfil
  FROM usuario AS u
  INNER JOIN perfil AS p ON p.id_perfil = u.id_perfil`;

export const toUsuarioPublico = (row: UsuarioRow): UsuarioPublico => ({
  id_usuario: row.id_usuario,
  nome: row.nome,
  email: row.email,
  matricula: row.matricula,
  curso: row.curso,
  ativo: Boolean(row.ativo),
  criado_em: row.criado_em,
  id_perfil: row.id_perfil,
  perfil: row.perfil,
});

export const findUsuarioByMatricula = async (matricula: string): Promise<UsuarioRow | null> => {
  const [rows] = await db.execute<UsuarioRow[]>(
    `${SELECT_USUARIO} WHERE u.matricula = ? LIMIT 1`,
    [matricula],
  );
  return rows[0] ?? null;
};

export const findUsuarioById = async (id: number): Promise<UsuarioRow | null> => {
  const [rows] = await db.execute<UsuarioRow[]>(
    `${SELECT_USUARIO} WHERE u.id_usuario = ? LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
};
