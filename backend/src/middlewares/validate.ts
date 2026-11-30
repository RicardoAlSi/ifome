import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";

type Schemas = { body?: ZodTypeAny; params?: ZodTypeAny; query?: ZodTypeAny };

// Valida body, params e query com Zod antes do controller.
// Em caso de sucesso, substitui os dados pelos valores já tratados (trim, defaults, números).
// Em caso de erro, responde 400 e o controller nem chega a rodar.
export const validate =
  (schemas: Schemas) =>
  (req: Request, res: Response, next: NextFunction): void => {
    for (const part of ["params", "query", "body"] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        res.status(400).json({
          erro: "Dados inválidos.",
          detalhes: result.error.issues.map((issue) => ({
            campo: [part, ...issue.path].join("."),
            mensagem: issue.message,
          })),
        });
        return;
      }
      (req as unknown as Record<string, unknown>)[part] = result.data;
    }
    next();
  };
