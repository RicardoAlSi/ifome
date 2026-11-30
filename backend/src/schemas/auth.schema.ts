import { z } from "zod";

export const loginSchema = z
  .object({
    matricula: z.string().trim().min(1).max(30),
    // bcrypt só considera os primeiros 72 bytes; limitar evita senhas gigantes (DoS).
    senha: z.string().min(1).max(72),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;
