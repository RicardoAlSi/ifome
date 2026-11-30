import { z } from "zod";

// Blocos reutilizados por todos os schemas. Mantê-los aqui evita regras duplicadas e divergentes.

// ID vindo da URL ou da query string (chega como texto, por isso coerce).
export const positiveId = z.coerce.number().int().positive();

// ID vindo do corpo JSON: precisa já ser número (sem coerção silenciosa de texto).
export const bodyId = z.number().int().positive();

// Horário HH:MM ou HH:MM:SS.
export const timeValue = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/, "Use o formato HH:MM ou HH:MM:SS.");

// Data AAAA-MM-DD, validada de verdade (rejeita 2025-02-31).
export const dateValue = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, "Data inválida.");

// Valor em reais com no máximo 2 casas, compatível com DECIMAL(10,2).
export const money = z
  .number()
  .finite()
  .nonnegative()
  .max(99_999_999.99)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
    message: "Use no máximo 2 casas decimais.",
  });

export const toSeconds = (time: string): number => {
  const [hours, minutes, seconds = "0"] = time.split(":");
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
};

// Os dois horários vêm juntos (ou nenhum) e o fim é posterior ao início (CHECK do banco).
export const checkTimeRange = (
  data: { horario_inicio?: string | null; horario_fim?: string | null },
  context: z.RefinementCtx,
): void => {
  const start = data.horario_inicio ?? null;
  const end = data.horario_fim ?? null;

  if ((start === null) !== (end === null)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: [start === null ? "horario_inicio" : "horario_fim"],
      message: "Informe os dois horários de venda ou deixe ambos vazios.",
    });
    return;
  }

  if (start !== null && end !== null && toSeconds(end) <= toSeconds(start)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["horario_fim"],
      message: "O horário final precisa ser posterior ao inicial.",
    });
  }
};

export const idParams = z.object({ id: positiveId });
