import { describe, expect, it } from "vitest";
import {
  createOrderSchema,
  createProductSchema,
  createStockMovementSchema,
  createUsuarioSchema,
  deliverByCodeSchema,
  listOrdersQuerySchema,
  listSlotsQuerySchema,
  listStockMovementsQuerySchema,
  listUsuariosQuerySchema,
  loginSchema,
  patchProductSchema,
  patchUsuarioSchema,
  updateOrderStatusSchema,
} from "../src/schemas/index.js";

const validProduct = { id_categoria: 1, nome: "  Coxinha ", preco: 5.5 };

describe("createProductSchema", () => {
  it("aplica defaults e faz trim", () => {
    const r = createProductSchema.parse(validProduct);
    expect(r).toMatchObject({ nome: "Coxinha", estoque: 0, ativo: true, horario_inicio: null });
  });
  it("rejeita campos desconhecidos", () => {
    expect(createProductSchema.safeParse({ ...validProduct, id_produto: 9 }).success).toBe(false);
  });
  it("rejeita preço negativo e com 3 casas", () => {
    expect(createProductSchema.safeParse({ ...validProduct, preco: -1 }).success).toBe(false);
    expect(createProductSchema.safeParse({ ...validProduct, preco: 1.234 }).success).toBe(false);
  });
  it("exige os dois horários e fim após início", () => {
    expect(createProductSchema.safeParse({ ...validProduct, horario_inicio: "07:00" }).success).toBe(false);
    expect(
      createProductSchema.safeParse({ ...validProduct, horario_inicio: "09:00", horario_fim: "08:00" }).success,
    ).toBe(false);
    expect(
      createProductSchema.safeParse({ ...validProduct, horario_inicio: "07:00", horario_fim: "09:30" }).success,
    ).toBe(true);
  });
});

describe("patchProductSchema", () => {
  it("não aplica defaults e aceita só os campos enviados", () => {
    expect(patchProductSchema.parse({ preco: 7 })).toEqual({ preco: 7 });
  });
  it("rejeita id_produto, horário solto e limpar só um horário", () => {
    expect(patchProductSchema.safeParse({ id_produto: 3 }).success).toBe(false);
    expect(patchProductSchema.safeParse({ horario_inicio: "07:00" }).success).toBe(false);
    expect(patchProductSchema.safeParse({ horario_inicio: null, horario_fim: "09:00" }).success).toBe(false);
    expect(patchProductSchema.safeParse({ horario_inicio: null, horario_fim: null }).success).toBe(true);
  });
});

describe("loginSchema", () => {
  it("rejeita senha acima de 72 caracteres", () => {
    expect(loginSchema.safeParse({ matricula: "x", senha: "a".repeat(73) }).success).toBe(false);
  });
});

describe("listSlotsQuerySchema", () => {
  it("rejeita data inexistente", () => {
    expect(listSlotsQuerySchema.safeParse({ data: "2025-02-31" }).success).toBe(false);
    expect(listSlotsQuerySchema.safeParse({ data: "2025-02-28" }).success).toBe(true);
  });
});

describe("createOrderSchema", () => {
  it("não aceita total/preço enviados pelo cliente", () => {
    const r = createOrderSchema.safeParse({ id_janela: 1, total: 0, itens: [{ id_produto: 1, quantidade: 1 }] });
    expect(r.success).toBe(false);
  });
  it("rejeita itens vazios e produto repetido", () => {
    expect(createOrderSchema.safeParse({ id_janela: 1, itens: [] }).success).toBe(false);
    const dup = [{ id_produto: 1, quantidade: 1 }, { id_produto: 1, quantidade: 2 }];
    expect(createOrderSchema.safeParse({ id_janela: 1, itens: dup }).success).toBe(false);
  });
});

describe("updateOrderStatusSchema", () => {
  it("exige motivo ao cancelar", () => {
    expect(updateOrderStatusSchema.safeParse({ status: "CANCELADO" }).success).toBe(false);
    expect(updateOrderStatusSchema.safeParse({ status: "CANCELADO", motivo: "Sem estoque" }).success).toBe(true);
    expect(updateOrderStatusSchema.safeParse({ status: "EM_PREPARO" }).success).toBe(true);
  });
});

describe("createStockMovementSchema", () => {
  it("exige motivo na perda e bloqueia tipo VENDA", () => {
    const base = { id_produto: 1, quantidade: 2 };
    expect(createStockMovementSchema.safeParse({ ...base, tipo: "PERDA" }).success).toBe(false);
    expect(createStockMovementSchema.safeParse({ ...base, tipo: "VENDA" }).success).toBe(false);
    expect(createStockMovementSchema.safeParse({ ...base, tipo: "ENTRADA" }).success).toBe(true);
  });
});

describe("listOrdersQuerySchema", () => {
  it("aceita data e status válidos e rejeita status desconhecido", () => {
    expect(listOrdersQuerySchema.safeParse({ data: "2026-12-03", status: "PRONTO" }).success).toBe(true);
    expect(listOrdersQuerySchema.safeParse({ data: "2026-02-31" }).success).toBe(false);
    expect(listOrdersQuerySchema.safeParse({ status: "PENDENTE" }).success).toBe(false);
  });
});

describe("deliverByCodeSchema", () => {
  it("normaliza o código e exige o formato A-000", () => {
    expect(deliverByCodeSchema.parse({ codigo: " a-042 " }).codigo).toBe("A-042");
    expect(deliverByCodeSchema.safeParse({ codigo: "A42" }).success).toBe(false);
    expect(deliverByCodeSchema.safeParse({ codigo: "A-42" }).success).toBe(false);
  });
});

describe("listStockMovementsQuerySchema", () => {
  it("converte o limite e respeita o intervalo de 1 a 100", () => {
    expect(listStockMovementsQuerySchema.parse({ limite: "15" }).limite).toBe(15);
    expect(listStockMovementsQuerySchema.safeParse({ limite: "0" }).success).toBe(false);
    expect(listStockMovementsQuerySchema.safeParse({ limite: "101" }).success).toBe(false);
  });
});

describe("createUsuarioSchema", () => {
  it("aceita cadastro com matrícula e perfil", () => {
    const r = createUsuarioSchema.safeParse({
      nome: "Maria",
      matricula: "2025001",
      senha: "123456",
      id_perfil: 1,
    });
    expect(r.success).toBe(true);
  });

  it("rejeita sem matrícula nem e-mail", () => {
    const r = createUsuarioSchema.safeParse({ nome: "Maria", senha: "123456", id_perfil: 1 });
    expect(r.success).toBe(false);
  });
});

describe("patchUsuarioSchema", () => {
  it("aceita atualização parcial e rejeita vazio", () => {
    expect(patchUsuarioSchema.safeParse({ ativo: false }).success).toBe(true);
    expect(patchUsuarioSchema.safeParse({}).success).toBe(false);
  });
});

describe("listUsuariosQuerySchema", () => {
  it("converte ativo string para boolean", () => {
    expect(listUsuariosQuerySchema.parse({ ativo: "false" }).ativo).toBe(false);
    expect(listUsuariosQuerySchema.parse({ ativo: "true" }).ativo).toBe(true);
  });
});
