import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "../lib/db.js";
import { AppError } from "../lib/http.js";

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

export type CreateUsuarioInput = {
  nome: string;
  email: string | null;
  matricula: string | null;
  curso: string | null;
  senha_hash: string;
  id_perfil: number;
  ativo: boolean;
};

export type UpdateUsuarioInput = Partial<CreateUsuarioInput>;

const isDuplicate = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY";

const isForeignKey = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "code" in error && error.code === "ER_NO_REFERENCED_ROW_2";

export type PerfilRow = RowDataPacket & { id_perfil: number; nome: string };

export const listPerfis = async (): Promise<Array<{ id_perfil: number; nome: string }>> => {
  const [rows] = await db.execute<PerfilRow[]>("SELECT id_perfil, nome FROM perfil ORDER BY id_perfil");
  return rows.map(({ id_perfil, nome }) => ({ id_perfil, nome }));
};

export const listUsuarios = async (filters: {
  id_perfil?: number;
  ativo?: boolean;
  busca?: string;
}): Promise<UsuarioPublico[]> => {
  const where: string[] = [];
  const params: Array<string | number | boolean> = [];

  if (filters.id_perfil !== undefined) {
    where.push("u.id_perfil = ?");
    params.push(filters.id_perfil);
  }
  if (filters.ativo !== undefined) {
    where.push("u.ativo = ?");
    params.push(filters.ativo);
  }
  if (filters.busca) {
    const like = `%${filters.busca}%`;
    where.push("(u.nome LIKE ? OR u.matricula LIKE ? OR u.email LIKE ?)");
    params.push(like, like, like);
  }

  const clause = where.length ? ` WHERE ${where.join(" AND ")}` : "";
  const [rows] = await db.execute<UsuarioRow[]>(
    `${SELECT_USUARIO}${clause} ORDER BY u.nome, u.id_usuario LIMIT 100`,
    params,
  );
  return rows.map(toUsuarioPublico);
};

export const createUsuario = async (input: CreateUsuarioInput): Promise<UsuarioPublico> => {
  try {
    const [result] = await db.execute<ResultSetHeader>(
      `INSERT INTO usuario (nome, email, senha_hash, matricula, curso, id_perfil, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.nome,
        input.email,
        input.senha_hash,
        input.matricula,
        input.curso,
        input.id_perfil,
        input.ativo,
      ],
    );
    const created = await findUsuarioById(result.insertId);
    if (!created) throw new AppError(500, "Não foi possível carregar o usuário criado.");
    return toUsuarioPublico(created);
  } catch (error) {
    if (isDuplicate(error)) {
      throw new AppError(409, "Já existe um usuário com essa matrícula ou e-mail.", undefined, "USUARIO_DUPLICADO");
    }
    if (isForeignKey(error)) {
      throw new AppError(400, "Perfil informado não existe.", undefined, "PERFIL_INVALIDO");
    }
    throw error;
  }
};

const UPDATABLE: Array<keyof CreateUsuarioInput> = [
  "nome",
  "email",
  "matricula",
  "curso",
  "senha_hash",
  "id_perfil",
  "ativo",
];

export const updateUsuario = async (id: number, input: UpdateUsuarioInput): Promise<UsuarioPublico> => {
  const assignments: string[] = [];
  const values: Array<string | number | boolean | null> = [];
  for (const key of UPDATABLE) {
    const value = input[key];
    if (value !== undefined) {
      assignments.push(`${key} = ?`);
      values.push(value as string | number | boolean | null);
    }
  }
  if (assignments.length === 0) throw new AppError(400, "Informe ao menos um campo para atualizar.");

  try {
    const [result] = await db.execute<ResultSetHeader>(
      `UPDATE usuario SET ${assignments.join(", ")} WHERE id_usuario = ?`,
      [...values, id],
    );
    if (result.affectedRows === 0) throw new AppError(404, "Usuário não encontrado.");
    const updated = await findUsuarioById(id);
    if (!updated) throw new AppError(404, "Usuário não encontrado.");
    return toUsuarioPublico(updated);
  } catch (error) {
    if (isDuplicate(error)) {
      throw new AppError(409, "Já existe um usuário com essa matrícula ou e-mail.", undefined, "USUARIO_DUPLICADO");
    }
    if (isForeignKey(error)) {
      throw new AppError(400, "Perfil informado não existe.", undefined, "PERFIL_INVALIDO");
    }
    throw error;
  }
};
