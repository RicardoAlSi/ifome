import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { AppError } from "../src/lib/http.js";
import { PERFIS, normalizePerfil, requireRole } from "../src/middlewares/requireRole.js";
import {
  changePasswordSchema,
  createUsuarioSchema,
  listUsuariosQuerySchema,
  patchUsuarioSchema,
} from "../src/schemas/index.js";

const run = (perfil: string | null, ...allowed: Parameters<typeof requireRole>) => {
  const req = { auth: perfil === null ? undefined : { sub: 1, id_perfil: 1, perfil } } as Request;
  const next = vi.fn();
  requireRole(...allowed)(req, {} as Response, next);
  return next.mock.calls[0][0] as AppError | undefined;
};

describe("requireRole", () => {
  it("normaliza acento e caixa", () => {
    expect(normalizePerfil(" Gestão ")).toBe("GESTAO");
  });
  it("401 sem login", () => {
    expect(run(null, PERFIS.CANTINA)?.status).toBe(401);
  });
  it("403 para perfil não permitido", () => {
    expect(run("ALUNO", PERFIS.CANTINA, PERFIS.GESTAO)?.status).toBe(403);
  });
  it("libera perfil permitido, ignorando acento", () => {
    expect(run("Gestão", PERFIS.CANTINA, PERFIS.GESTAO)).toBeUndefined();
    expect(run("cantina", PERFIS.CANTINA)).toBeUndefined();
  });
});

describe("schemas de usuário", () => {
  const base = { nome: " Ana ", matricula: "123", senha: "123456", id_perfil: 1 };

  it("cadastro aplica defaults e faz trim", () => {
    expect(createUsuarioSchema.parse(base)).toMatchObject({ nome: "Ana", email: null, ativo: true });
  });
  it("cadastro exige matrícula ou e-mail e não aceita senha_hash", () => {
    expect(createUsuarioSchema.safeParse({ ...base, matricula: undefined }).success).toBe(false);
    expect(createUsuarioSchema.safeParse({ ...base, senha_hash: "x" }).success).toBe(false);
  });
  it("cadastro rejeita senha curta e e-mail inválido", () => {
    expect(createUsuarioSchema.safeParse({ ...base, senha: "123" }).success).toBe(false);
    expect(createUsuarioSchema.safeParse({ ...base, email: "x" }).success).toBe(false);
  });
  it("patch rejeita corpo vazio", () => {
    expect(patchUsuarioSchema.safeParse({}).success).toBe(false);
    expect(patchUsuarioSchema.safeParse({ ativo: false }).success).toBe(true);
  });
  it("troca de senha exige senha nova diferente", () => {
    expect(changePasswordSchema.safeParse({ senha_atual: "123456", senha_nova: "123456" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ senha_atual: "123456", senha_nova: "654321" }).success).toBe(true);
  });
  it("query ativo=false vira false", () => {
    expect(listUsuariosQuerySchema.parse({ ativo: "false" }).ativo).toBe(false);
    expect(listUsuariosQuerySchema.safeParse({ ativo: "talvez" }).success).toBe(false);
  });
});
