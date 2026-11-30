import { z } from "zod";
import { bodyId, positiveId } from "./common.js";

const nome = z.string().trim().min(1).max(150);
const email = z.string().trim().toLowerCase().email().max(255);
const matricula = z.string().trim().min(1).max(30);
const curso = z.string().trim().min(1).max(100);
// bcrypt só considera os primeiros 72 bytes.
const senha = z.string().min(6, "A senha precisa ter ao menos 6 caracteres.").max(72);

// Cadastro de usuário (feito pela gestão). A senha vira hash no controller; o hash nunca vem do cliente.
export const createUsuarioSchema = z
  .object({
    nome,
    email: email.nullable().optional().default(null),
    matricula: matricula.nullable().optional().default(null),
    curso: curso.nullable().optional().default(null),
    senha,
    id_perfil: bodyId,
    ativo: z.boolean().optional().default(true),
  })
  .strict()
  .refine((u) => u.email !== null || u.matricula !== null, {
    path: ["matricula"],
    message: "Informe a matrícula ou o e-mail.",
  });

// Edição parcial por gestão. Trocar a senha também passa por aqui.
export const patchUsuarioSchema = z
  .object({
    nome: nome.optional(),
    email: email.nullable().optional(),
    matricula: matricula.nullable().optional(),
    curso: curso.nullable().optional(),
    senha: senha.optional(),
    id_perfil: bodyId.optional(),
    ativo: z.boolean().optional(),
  })
  .strict()
  .refine((u) => Object.keys(u).length > 0, { message: "Informe ao menos um campo para atualizar." });

// O próprio usuário altera só a própria senha (nunca perfil ou status).
export const changePasswordSchema = z
  .object({
    senha_atual: z.string().min(1).max(72),
    senha_nova: senha,
  })
  .strict()
  .refine((p) => p.senha_atual !== p.senha_nova, {
    path: ["senha_nova"],
    message: "A nova senha precisa ser diferente da atual.",
  });

// Query string: "ativo=false" precisa virar false (z.coerce.boolean() trataria "false" como true).
export const listUsuariosQuerySchema = z.object({
  id_perfil: positiveId.optional(),
  ativo: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
  busca: z.string().trim().min(1).max(100).optional(),
});

export type CreateUsuarioInput = z.infer<typeof createUsuarioSchema>;
export type PatchUsuarioInput = z.infer<typeof patchUsuarioSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ListUsuariosQuery = z.infer<typeof listUsuariosQuerySchema>;
