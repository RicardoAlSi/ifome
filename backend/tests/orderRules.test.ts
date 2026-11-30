import { describe, expect, it } from "vitest";
import { canStaffCancel, canStudentCancel, canTransition } from "../src/models/orderRules.js";
import { cancelOrderSchema, listMyOrdersQuerySchema } from "../src/schemas/index.js";

describe("cancelamento por perfil", () => {
  it("aluno só cancela pedido Recebido", () => {
    expect(canStudentCancel("RECEBIDO")).toBe(true);
    for (const s of ["EM_PREPARO", "PRONTO", "ENTREGUE", "CANCELADO", "NAO_RETIRADO"] as const) {
      expect(canStudentCancel(s)).toBe(false);
    }
  });
  it("cantina cancela enquanto o pedido está ativo, nunca depois", () => {
    for (const s of ["RECEBIDO", "EM_PREPARO", "PRONTO"] as const) expect(canStaffCancel(s)).toBe(true);
    for (const s of ["ENTREGUE", "CANCELADO", "NAO_RETIRADO"] as const) expect(canStaffCancel(s)).toBe(false);
  });
});

describe("canTransition (fila da cantina)", () => {
  it("avança uma etapa por vez", () => {
    expect(canTransition("RECEBIDO", "EM_PREPARO")).toBe(true);
    expect(canTransition("EM_PREPARO", "PRONTO")).toBe(true);
    expect(canTransition("PRONTO", "ENTREGUE")).toBe(true);
    expect(canTransition("PRONTO", "NAO_RETIRADO")).toBe(true);
  });
  it("não pula etapa nem volta atrás", () => {
    expect(canTransition("RECEBIDO", "PRONTO")).toBe(false);
    expect(canTransition("RECEBIDO", "ENTREGUE")).toBe(false);
    expect(canTransition("PRONTO", "EM_PREPARO")).toBe(false);
  });
  it("estados finais não mudam", () => {
    for (const s of ["ENTREGUE", "CANCELADO", "NAO_RETIRADO"] as const) {
      expect(canTransition(s, "EM_PREPARO")).toBe(false);
      expect(canTransition(s, "ENTREGUE")).toBe(false);
    }
  });
});

describe("schemas de pedido (fase 3)", () => {
  it("cancelamento aceita corpo vazio e rejeita campos extras", () => {
    expect(cancelOrderSchema.safeParse({}).success).toBe(true);
    expect(cancelOrderSchema.safeParse({ motivo: " sem estoque " }).data?.motivo).toBe("sem estoque");
    expect(cancelOrderSchema.safeParse({ status: "ENTREGUE" }).success).toBe(false);
  });
  it("ativo=false vira false e valor estranho é recusado", () => {
    expect(listMyOrdersQuerySchema.parse({ ativo: "false" }).ativo).toBe(false);
    expect(listMyOrdersQuerySchema.parse({}).ativo).toBeUndefined();
    expect(listMyOrdersQuerySchema.safeParse({ ativo: "x" }).success).toBe(false);
  });
});
