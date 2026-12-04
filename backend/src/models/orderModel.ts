import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "../lib/db.js";
import { AppError } from "../lib/http.js";
import {
  ACTIVE_STATUSES,
  CODE_PREFIX,
  MAX_ACTIVE_ORDERS,
  MAX_DAILY_SEQUENCE,
  canStaffCancel,
  canStudentCancel,
  canTransition,
  centsToDecimal,
  computeTotalCents,
  formatOrderCode,
  type OrderStatus,
} from "./orderRules.js";
import { isWithinAdvance, toLocalDate } from "./slotRules.js";

export type NewOnlineOrder = {
  idUsuario: number;
  idJanela: number;
  itens: Array<{ id_produto: number; quantidade: number }>;
  /** Sem valor: o aluno decide no balcão ("NO_BALCAO"). */
  formaPagamento?: string;
};

type CountRow = RowDataPacket & { total: number };
type SlotLockRow = RowDataPacket & {
  id_janela: number;
  hora_inicio: string;
  hora_fim: string;
  limite_pedidos: number;
};
type ProductLockRow = RowDataPacket & {
  id_produto: number;
  nome: string;
  preco: string;
  estoque: number;
  controla_estoque: number;
  esgotado_manual: number;
  vendavel: number;
};
type LastCodeRow = RowDataPacket & { ultimo: number };

const isRetryable = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error.code === "ER_DUP_ENTRY" || error.code === "ER_LOCK_DEADLOCK");

// Cria o pedido online inteiro numa transação: vaga na janela, estoque, código, itens e histórico.
// Duas pessoas pedindo ao mesmo tempo não pegam a última vaga nem a última unidade:
// as linhas do aluno, da janela e dos produtos ficam travadas (FOR UPDATE) até o COMMIT.
const attemptCreate = async (conn: PoolConnection, input: NewOnlineOrder, now: Date): Promise<number> => {
  const today = toLocalDate(now);
  await conn.beginTransaction();

  // 1) Trava o aluno: impede dois pedidos simultâneos furarem o limite de pedidos ativos.
  await conn.execute("SELECT id_usuario FROM usuario WHERE id_usuario = ? FOR UPDATE", [input.idUsuario]);

  // 2) Trava a janela e confere antecedência e vagas.
  const [slots] = await conn.execute<SlotLockRow[]>(
    `SELECT id_janela,
            TIME_FORMAT(hora_inicio, '%H:%i:%s') AS hora_inicio,
            TIME_FORMAT(hora_fim, '%H:%i:%s') AS hora_fim,
            limite_pedidos
       FROM janela_retirada WHERE id_janela = ? AND ativa = TRUE FOR UPDATE`,
    [input.idJanela],
  );
  const slot = slots[0];
  if (!slot) throw new AppError(404, "Janela de retirada não encontrada.", undefined, "JANELA_NAO_ENCONTRADA");

  if (!isWithinAdvance(today, slot.hora_inicio, now)) {
    throw new AppError(409, "Esse horário não aceita mais pedidos. Escolha outro.", undefined, "FORA_DA_ANTECEDENCIA");
  }

  const [occupied] = await conn.execute<CountRow[]>(
    "SELECT COUNT(*) AS total FROM pedido WHERE id_janela = ? AND data = ? AND status <> 'CANCELADO'",
    [slot.id_janela, today],
  );
  if (occupied[0].total >= slot.limite_pedidos) {
    throw new AppError(409, "Esse horário lotou. Escolha outro.", undefined, "JANELA_LOTADA");
  }

  // 3) Limite de pedidos ativos por aluno.
  const statusList = ACTIVE_STATUSES.map(() => "?").join(",");
  const [active] = await conn.execute<CountRow[]>(
    `SELECT COUNT(*) AS total FROM pedido WHERE id_usuario = ? AND data = ? AND status IN (${statusList})`,
    [input.idUsuario, today, ...ACTIVE_STATUSES],
  );
  if (active[0].total >= MAX_ACTIVE_ORDERS) {
    throw new AppError(
      409,
      `Você já tem ${MAX_ACTIVE_ORDERS} pedidos ativos. Retire um para fazer outro.`,
      undefined,
      "LIMITE_PEDIDOS_ATIVOS",
    );
  }

  // 4) Trava os produtos e valida venda e estoque; o preço vem do banco.
  const { priced, totalCents } = await lockAndPriceItems(conn, input.itens);

  // 5) Código do dia, com a letra dos pedidos online.
  const codigo = await nextOrderCode(conn, today, CODE_PREFIX.ONLINE);

  // 6) Grava pedido, itens, baixa de estoque, movimentação e histórico.
  const [inserted] = await conn.execute<ResultSetHeader>(
    `INSERT INTO pedido (id_usuario, id_janela, codigo, data, origem, status, total, forma_pagamento)
     VALUES (?, ?, ?, ?, 'ONLINE', 'RECEBIDO', ?, ?)`,
    [input.idUsuario, slot.id_janela, codigo, today, centsToDecimal(totalCents), input.formaPagamento ?? "NO_BALCAO"],
  );
  const idPedido = inserted.insertId;

  await saveItemsAndHistory(conn, { idPedido, idUsuario: input.idUsuario, codigo, priced });

  await conn.commit();
  return idPedido;
};

type RequestedItem = { id_produto: number; quantidade: number };
type PricedItem = RequestedItem & { nome: string; unitPrice: string; tracked: boolean };

// Trava os produtos (em ordem de id, para evitar deadlock), valida venda e estoque e aplica o preço do banco.
const lockAndPriceItems = async (conn: PoolConnection, itens: RequestedItem[]) => {
  const wanted = [...itens].sort((a, b) => a.id_produto - b.id_produto);
  const placeholders = wanted.map(() => "?").join(",");
  const [products] = await conn.execute<ProductLockRow[]>(
    `SELECT p.id_produto, p.nome, p.preco, p.estoque, p.controla_estoque, p.esgotado_manual,
            (p.ativo = TRUE AND c.ativa = TRUE AND (
               p.horario_inicio IS NULL
               OR (CURTIME() >= p.horario_inicio AND CURTIME() < p.horario_fim)
            )) AS vendavel
       FROM produto AS p
       INNER JOIN categoria AS c ON c.id_categoria = p.id_categoria
      WHERE p.id_produto IN (${placeholders})
      ORDER BY p.id_produto
        FOR UPDATE`,
    wanted.map((i) => i.id_produto),
  );
  const byId = new Map(products.map((p) => [p.id_produto, p]));

  const priced = wanted.map((item) => {
    const product = byId.get(item.id_produto);
    if (!product || !product.vendavel) {
      throw new AppError(
        409,
        `${product?.nome ?? "Um item"} não está disponível agora.`,
        { id_produto: item.id_produto, nome: product?.nome ?? null },
        "PRODUTO_INDISPONIVEL",
      );
    }
    const tracked = Boolean(product.controla_estoque);
    // Sem contagem de unidades, só importa se a cantina marcou o item como esgotado.
    if (!tracked && product.esgotado_manual) {
      throw new AppError(
        409,
        `${product.nome} esgotou.`,
        { id_produto: product.id_produto, nome: product.nome, disponivel: 0 },
        "ESTOQUE_INSUFICIENTE",
      );
    }
    if (tracked && product.estoque < item.quantidade) {
      throw new AppError(
        409,
        product.estoque === 0 ? `${product.nome} esgotou.` : `Restam ${product.estoque} de ${product.nome}.`,
        { id_produto: product.id_produto, nome: product.nome, disponivel: product.estoque },
        "ESTOQUE_INSUFICIENTE",
      );
    }
    // O preço SEMPRE vem do banco; o cliente nunca informa preço nem total.
    return { ...item, nome: product.nome, unitPrice: product.preco, tracked };
  });

  const totalCents = computeTotalCents(priced.map((p) => ({ unitPrice: p.unitPrice, quantity: p.quantidade })));

  return { priced: priced as PricedItem[], totalCents };
};

// Próxima sequência do dia para a letra. A chave única (data, codigo) garante que, se dois
// pedidos chegarem juntos, um deles falha e a transação é refeita (ver withOrderTransaction).
const nextOrderCode = async (conn: PoolConnection, today: string, prefix: string): Promise<string> => {
  const [last] = await conn.execute<LastCodeRow[]>(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(codigo, 3) AS UNSIGNED)), 0) AS ultimo
       FROM pedido WHERE data = ? AND codigo LIKE ?`,
    [today, `${prefix}-%`],
  );
  const sequence = Number(last[0].ultimo) + 1;
  if (sequence > MAX_DAILY_SEQUENCE) {
    throw new AppError(409, "O limite de pedidos de hoje foi atingido.", undefined, "LIMITE_DIARIO");
  }
  return formatOrderCode(prefix, sequence);
};

// Grava os itens, baixa o estoque, registra a movimentação e abre o histórico do pedido.
// `idUsuario` é quem fez a operação (o aluno, ou o operador do balcão).
const saveItemsAndHistory = async (
  conn: PoolConnection,
  { idPedido, idUsuario, codigo, priced }: { idPedido: number; idUsuario: number; codigo: string; priced: PricedItem[] },
): Promise<void> => {
  for (const item of priced) {
    await conn.execute(
      "INSERT INTO item_pedido (id_pedido, id_produto, quantidade, preco_unitario) VALUES (?, ?, ?, ?)",
      [idPedido, item.id_produto, item.quantidade, item.unitPrice],
    );
    // Produto sem contagem não tem saldo para baixar nem movimentação de estoque.
    if (!item.tracked) continue;
    // Estoque baixa ao confirmar o pedido; volta se ele for cancelado.
    await conn.execute("UPDATE produto SET estoque = estoque - ? WHERE id_produto = ?", [
      item.quantidade,
      item.id_produto,
    ]);
    await conn.execute(
      `INSERT INTO movimentacao_estoque (id_produto, id_usuario, id_pedido, tipo, quantidade, motivo)
       VALUES (?, ?, ?, 'VENDA', ?, ?)`,
      [item.id_produto, idUsuario, idPedido, item.quantidade, `Pedido ${codigo}`],
    );
  }

  await conn.execute(
    "INSERT INTO historico_status_pedido (id_pedido, id_usuario, status) VALUES (?, ?, 'RECEBIDO')",
    [idPedido, idUsuario],
  );
};

export type NewCounterOrder = {
  idOperador: number;
  itens: RequestedItem[];
  formaPagamento: string;
};

// Pedido presencial: sem aluno e sem janela, código com a letra B. Entra na mesma fila da cantina.
const attemptCreateCounter = async (conn: PoolConnection, input: NewCounterOrder, now: Date): Promise<number> => {
  const today = toLocalDate(now);
  await conn.beginTransaction();

  const { priced, totalCents } = await lockAndPriceItems(conn, input.itens);
  const codigo = await nextOrderCode(conn, today, CODE_PREFIX.BALCAO);

  const [inserted] = await conn.execute<ResultSetHeader>(
    `INSERT INTO pedido (id_usuario, id_janela, codigo, data, origem, status, total, forma_pagamento)
     VALUES (NULL, NULL, ?, ?, 'BALCAO', 'RECEBIDO', ?, ?)`,
    [codigo, today, centsToDecimal(totalCents), input.formaPagamento],
  );
  const idPedido = inserted.insertId;

  await saveItemsAndHistory(conn, { idPedido, idUsuario: input.idOperador, codigo, priced });

  await conn.commit();
  return idPedido;
};

// Refaz a transação inteira em colisão de código ou deadlock (raros, mas possíveis).
const withOrderTransaction = async (work: (conn: PoolConnection) => Promise<number>): Promise<number> => {
  for (let attempt = 1; ; attempt++) {
    const conn = await db.getConnection();
    try {
      return await work(conn);
    } catch (error) {
      await conn.rollback().catch(() => undefined);
      if (!isRetryable(error) || attempt >= 4) throw error;
    } finally {
      conn.release();
    }
  }
};

export const createOnlineOrder = (input: NewOnlineOrder, now: Date = new Date()): Promise<number> =>
  withOrderTransaction((conn) => attemptCreate(conn, input, now));

export const createCounterOrder = (input: NewCounterOrder, now: Date = new Date()): Promise<number> =>
  withOrderTransaction((conn) => attemptCreateCounter(conn, input, now));

type OrderRow = RowDataPacket & {
  id_pedido: number;
  id_usuario: number | null;
  codigo: string;
  data: string;
  origem: "ONLINE" | "BALCAO";
  status: OrderStatus;
  total: string;
  forma_pagamento: string | null;
  motivo_cancelamento: string | null;
  data_criacao: Date;
  id_janela: number | null;
  hora_inicio: string | null;
  hora_fim: string | null;
};
type OrderItemRow = RowDataPacket & { id_produto: number; nome: string; quantidade: number; preco_unitario: string };
type HistoryRow = RowDataPacket & { status: OrderStatus; ocorrido_em: Date; motivo: string | null };

export type OrderDetail = {
  id_pedido: number;
  id_usuario: number | null;
  codigo: string;
  data: string;
  origem: "ONLINE" | "BALCAO";
  status: OrderStatus;
  total: string;
  forma_pagamento: string | null;
  motivo_cancelamento: string | null;
  criado_em: Date;
  janela: { id_janela: number; hora_inicio: string; hora_fim: string } | null;
  itens: Array<{ id_produto: number; nome: string; quantidade: number; preco_unitario: string }>;
  historico: Array<{ status: OrderStatus; ocorrido_em: Date; motivo: string | null }>;
};

export const findOrderById = async (id: number): Promise<OrderDetail | null> => {
  const [orders] = await db.execute<OrderRow[]>(
    `SELECT p.id_pedido, p.id_usuario, p.codigo,
            DATE_FORMAT(p.data, '%Y-%m-%d') AS data,
            p.origem, p.status, p.total, p.forma_pagamento, p.motivo_cancelamento, p.data_criacao,
            j.id_janela,
            TIME_FORMAT(j.hora_inicio, '%H:%i:%s') AS hora_inicio,
            TIME_FORMAT(j.hora_fim, '%H:%i:%s') AS hora_fim
       FROM pedido AS p
       LEFT JOIN janela_retirada AS j ON j.id_janela = p.id_janela
      WHERE p.id_pedido = ? LIMIT 1`,
    [id],
  );
  const order = orders[0];
  if (!order) return null;

  const [items] = await db.execute<OrderItemRow[]>(
    `SELECT i.id_produto, pr.nome, i.quantidade, i.preco_unitario
       FROM item_pedido AS i
       INNER JOIN produto AS pr ON pr.id_produto = i.id_produto
      WHERE i.id_pedido = ?
      ORDER BY pr.nome`,
    [id],
  );
  const [history] = await db.execute<HistoryRow[]>(
    "SELECT status, ocorrido_em, motivo FROM historico_status_pedido WHERE id_pedido = ? ORDER BY ocorrido_em, id_historico",
    [id],
  );

  return {
    id_pedido: order.id_pedido,
    id_usuario: order.id_usuario,
    codigo: order.codigo,
    data: order.data,
    origem: order.origem,
    status: order.status,
    total: order.total,
    forma_pagamento: order.forma_pagamento,
    motivo_cancelamento: order.motivo_cancelamento,
    criado_em: order.data_criacao,
    janela:
      order.id_janela !== null && order.hora_inicio && order.hora_fim
        ? { id_janela: order.id_janela, hora_inicio: order.hora_inicio, hora_fim: order.hora_fim }
        : null,
    itens: items.map(({ id_produto, nome, quantidade, preco_unitario }) => ({
      id_produto,
      nome,
      quantidade,
      preco_unitario,
    })),
    historico: history.map(({ status, ocorrido_em, motivo }) => ({ status, ocorrido_em, motivo })),
  };
};

type SummaryRow = RowDataPacket & {
  id_pedido: number;
  codigo: string;
  data: string;
  status: OrderStatus;
  total: string;
  data_criacao: Date;
  id_janela: number | null;
  hora_inicio: string | null;
  hora_fim: string | null;
};
type SummaryItemRow = RowDataPacket & { id_pedido: number; id_produto: number; nome: string; quantidade: number };

export type OrderSummary = {
  id_pedido: number;
  codigo: string;
  data: string;
  status: OrderStatus;
  total: string;
  criado_em: Date;
  janela: { id_janela: number; hora_inicio: string; hora_fim: string } | null;
  itens: Array<{ id_produto: number; nome: string; quantidade: number }>;
};

// Histórico do aluno. Com `onlyActive`, devolve só os pedidos de hoje ainda em andamento
// (os mesmos que contam para o limite de 2), do horário de retirada mais próximo ao mais distante.
export const listOrdersByUser = async (
  idUsuario: number,
  options: { onlyActive?: boolean; today: string },
): Promise<OrderSummary[]> => {
  const activeFilter = options.onlyActive
    ? ` AND p.data = ? AND p.status IN (${ACTIVE_STATUSES.map(() => "?").join(",")})`
    : "";
  const params = options.onlyActive ? [idUsuario, options.today, ...ACTIVE_STATUSES] : [idUsuario];
  // ORDER BY e LIMIT são texto fixo (nada vem do cliente).
  const order = options.onlyActive ? "j.hora_inicio ASC, p.id_pedido ASC" : "p.data DESC, p.id_pedido DESC";

  const [orders] = await db.execute<SummaryRow[]>(
    `SELECT p.id_pedido, p.codigo, DATE_FORMAT(p.data, '%Y-%m-%d') AS data, p.status, p.total, p.data_criacao,
            j.id_janela,
            TIME_FORMAT(j.hora_inicio, '%H:%i:%s') AS hora_inicio,
            TIME_FORMAT(j.hora_fim, '%H:%i:%s') AS hora_fim
       FROM pedido AS p
       LEFT JOIN janela_retirada AS j ON j.id_janela = p.id_janela
      WHERE p.id_usuario = ?${activeFilter}
      ORDER BY ${order}
      LIMIT 50`,
    params,
  );
  if (orders.length === 0) return [];

  const ids = orders.map((o) => o.id_pedido);
  const [items] = await db.execute<SummaryItemRow[]>(
    `SELECT i.id_pedido, i.id_produto, pr.nome, i.quantidade
       FROM item_pedido AS i
       INNER JOIN produto AS pr ON pr.id_produto = i.id_produto
      WHERE i.id_pedido IN (${ids.map(() => "?").join(",")})
      ORDER BY pr.nome`,
    ids,
  );
  const byOrder = new Map<number, OrderSummary["itens"]>();
  for (const item of items) {
    const list = byOrder.get(item.id_pedido) ?? [];
    list.push({ id_produto: item.id_produto, nome: item.nome, quantidade: item.quantidade });
    byOrder.set(item.id_pedido, list);
  }

  return orders.map((o) => ({
    id_pedido: o.id_pedido,
    codigo: o.codigo,
    data: o.data,
    status: o.status,
    total: o.total,
    criado_em: o.data_criacao,
    janela:
      o.id_janela !== null && o.hora_inicio && o.hora_fim
        ? { id_janela: o.id_janela, hora_inicio: o.hora_inicio, hora_fim: o.hora_fim }
        : null,
    itens: byOrder.get(o.id_pedido) ?? [],
  }));
};

type StaffOrderRow = RowDataPacket & {
  id_pedido: number;
  codigo: string;
  data: string;
  origem: "ONLINE" | "BALCAO";
  status: OrderStatus;
  total: string;
  forma_pagamento: string | null;
  data_criacao: Date;
  cliente_nome: string | null;
  cliente_matricula: string | null;
  id_janela: number | null;
  hora_inicio: string | null;
  hora_fim: string | null;
};
type StaffItemRow = RowDataPacket & {
  id_pedido: number;
  id_produto: number;
  nome: string;
  quantidade: number;
  preco_unitario: string;
};

export type StaffOrder = {
  id_pedido: number;
  codigo: string;
  data: string;
  origem: "ONLINE" | "BALCAO";
  status: OrderStatus;
  total: string;
  forma_pagamento: string | null;
  criado_em: Date;
  /** Nome/matrícula de quem pediu; nulo no pedido de balcão. */
  cliente_nome: string | null;
  cliente_matricula: string | null;
  janela: { id_janela: number; hora_inicio: string; hora_fim: string } | null;
  itens: Array<{ id_produto: number; nome: string; quantidade: number; preco_unitario: string }>;
};

// Fila da cantina: todos os pedidos do dia, com o cliente e os itens, já na ordem de atendimento
// (Recebido → Em preparo → Pronto → finalizados) e, dentro do status, pela janela mais próxima.
export const listOrdersForStaff = async (options: {
  data: string;
  status?: OrderStatus;
}): Promise<StaffOrder[]> => {
  const statusFilter = options.status ? " AND p.status = ?" : "";
  const params = options.status ? [options.data, options.status] : [options.data];

  const [orders] = await db.execute<StaffOrderRow[]>(
    `SELECT p.id_pedido, p.codigo, DATE_FORMAT(p.data, '%Y-%m-%d') AS data,
            p.origem, p.status, p.total, p.forma_pagamento, p.data_criacao,
            u.nome AS cliente_nome, u.matricula AS cliente_matricula,
            j.id_janela,
            TIME_FORMAT(j.hora_inicio, '%H:%i:%s') AS hora_inicio,
            TIME_FORMAT(j.hora_fim, '%H:%i:%s') AS hora_fim
       FROM pedido AS p
       LEFT JOIN usuario AS u ON u.id_usuario = p.id_usuario
       LEFT JOIN janela_retirada AS j ON j.id_janela = p.id_janela
      WHERE p.data = ?${statusFilter}
      ORDER BY FIELD(p.status, 'RECEBIDO', 'EM_PREPARO', 'PRONTO', 'ENTREGUE', 'NAO_RETIRADO', 'CANCELADO'),
               j.hora_inicio ASC, p.data_criacao ASC
      LIMIT 200`,
    params,
  );
  if (orders.length === 0) return [];

  const ids = orders.map((o) => o.id_pedido);
  const [items] = await db.execute<StaffItemRow[]>(
    `SELECT i.id_pedido, i.id_produto, pr.nome, i.quantidade, i.preco_unitario
       FROM item_pedido AS i
       INNER JOIN produto AS pr ON pr.id_produto = i.id_produto
      WHERE i.id_pedido IN (${ids.map(() => "?").join(",")})
      ORDER BY pr.nome`,
    ids,
  );
  const byOrder = new Map<number, StaffOrder["itens"]>();
  for (const item of items) {
    const list = byOrder.get(item.id_pedido) ?? [];
    list.push({
      id_produto: item.id_produto,
      nome: item.nome,
      quantidade: item.quantidade,
      preco_unitario: item.preco_unitario,
    });
    byOrder.set(item.id_pedido, list);
  }

  return orders.map((o) => ({
    id_pedido: o.id_pedido,
    codigo: o.codigo,
    data: o.data,
    origem: o.origem,
    status: o.status,
    total: o.total,
    forma_pagamento: o.forma_pagamento,
    criado_em: o.data_criacao,
    cliente_nome: o.cliente_nome,
    cliente_matricula: o.cliente_matricula,
    janela:
      o.id_janela !== null && o.hora_inicio && o.hora_fim
        ? { id_janela: o.id_janela, hora_inicio: o.hora_inicio, hora_fim: o.hora_fim }
        : null,
    itens: byOrder.get(o.id_pedido) ?? [],
  }));
};

export type CancelActor = { idUsuario: number; role: "ALUNO" | "CANTINA" };

type CancelRow = RowDataPacket & { id_pedido: number; id_usuario: number | null; codigo: string; status: OrderStatus };
type CancelItemRow = RowDataPacket & { id_produto: number; quantidade: number };

// Cancela o pedido e devolve as unidades ao estoque, tudo na mesma transação.
export const cancelOrder = async (idPedido: number, actor: CancelActor, motivo: string | null): Promise<void> => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Trava o pedido: dois cancelamentos simultâneos não devolvem o estoque duas vezes.
    const [rows] = await conn.execute<CancelRow[]>(
      "SELECT id_pedido, id_usuario, codigo, status FROM pedido WHERE id_pedido = ? FOR UPDATE",
      [idPedido],
    );
    const order = rows[0];
    // O aluno só enxerga e cancela os próprios pedidos; os de outros respondem 404.
    if (!order || (actor.role === "ALUNO" && order.id_usuario !== actor.idUsuario)) {
      throw new AppError(404, "Pedido não encontrado.");
    }

    const allowed = actor.role === "ALUNO" ? canStudentCancel(order.status) : canStaffCancel(order.status);
    if (!allowed) {
      throw new AppError(
        409,
        order.status === "CANCELADO"
          ? "Esse pedido já foi cancelado."
          : actor.role === "ALUNO"
            ? "Seu pedido já começou a ser preparado e não pode mais ser cancelado."
            : "Esse pedido não pode mais ser cancelado.",
        { status: order.status },
        "PEDIDO_NAO_CANCELAVEL",
      );
    }

    await conn.execute("UPDATE pedido SET status = 'CANCELADO', motivo_cancelamento = ? WHERE id_pedido = ?", [
      motivo,
      idPedido,
    ]);
    await conn.execute(
      "INSERT INTO historico_status_pedido (id_pedido, id_usuario, status, motivo) VALUES (?, ?, 'CANCELADO', ?)",
      [idPedido, actor.idUsuario, motivo],
    );

    // Devolve o estoque que foi baixado quando o pedido foi confirmado.
    const [items] = await conn.execute<CancelItemRow[]>(
      `SELECT i.id_produto, i.quantidade
         FROM item_pedido AS i
         INNER JOIN produto AS p ON p.id_produto = i.id_produto
        WHERE i.id_pedido = ? AND p.controla_estoque = TRUE
        ORDER BY i.id_produto`,
      [idPedido],
    );
    for (const item of items) {
      await conn.execute("UPDATE produto SET estoque = estoque + ? WHERE id_produto = ?", [
        item.quantidade,
        item.id_produto,
      ]);
      await conn.execute(
        `INSERT INTO movimentacao_estoque (id_produto, id_usuario, id_pedido, tipo, quantidade, motivo)
         VALUES (?, ?, ?, 'ENTRADA', ?, ?)`,
        [item.id_produto, actor.idUsuario, idPedido, item.quantidade, `Cancelamento do pedido ${order.codigo}`],
      );
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback().catch(() => undefined);
    throw error;
  } finally {
    conn.release();
  }
};

type StatusRow = RowDataPacket & { id_pedido: number; status: OrderStatus };

// A cantina avança o pedido na fila (Em preparo, Pronto, Entregue ou Não retirado).
export const advanceOrderStatus = async (
  idPedido: number,
  idUsuario: number,
  to: OrderStatus,
  motivo: string | null,
): Promise<void> => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Trava o pedido: dois cliques seguidos não pulam etapas nem duplicam o histórico.
    const [rows] = await conn.execute<StatusRow[]>(
      "SELECT id_pedido, status FROM pedido WHERE id_pedido = ? FOR UPDATE",
      [idPedido],
    );
    const order = rows[0];
    if (!order) throw new AppError(404, "Pedido não encontrado.");

    if (!canTransition(order.status, to)) {
      throw new AppError(
        409,
        `Não dá para ir de "${order.status}" para "${to}".`,
        { de: order.status, para: to },
        "TRANSICAO_INVALIDA",
      );
    }

    await conn.execute("UPDATE pedido SET status = ? WHERE id_pedido = ?", [to, idPedido]);
    await conn.execute(
      "INSERT INTO historico_status_pedido (id_pedido, id_usuario, status, motivo) VALUES (?, ?, ?, ?)",
      [idPedido, idUsuario, to, motivo],
    );
    await conn.commit();
  } catch (error) {
    await conn.rollback().catch(() => undefined);
    throw error;
  } finally {
    conn.release();
  }
};

type CodeLookupRow = RowDataPacket & { id_pedido: number; status: OrderStatus };

// Entrega pelo código do dia (ex.: A-042). O código só existe na data, por isso a busca é de hoje.
// A transição real acontece em advanceOrderStatus, que trava a linha e evita entrega dupla.
export const deliverOrderByCode = async (codigo: string, idUsuario: number, today: string): Promise<number> => {
  const [rows] = await db.execute<CodeLookupRow[]>(
    "SELECT id_pedido, status FROM pedido WHERE data = ? AND codigo = ? LIMIT 1",
    [today, codigo],
  );
  const order = rows[0];
  if (!order) {
    throw new AppError(404, `Nenhum pedido ${codigo} encontrado hoje.`, undefined, "PEDIDO_NAO_ENCONTRADO");
  }
  if (order.status === "ENTREGUE") {
    throw new AppError(409, `O pedido ${codigo} já foi entregue.`, undefined, "PEDIDO_JA_ENTREGUE");
  }
  if (order.status !== "PRONTO") {
    throw new AppError(
      409,
      `O pedido ${codigo} ainda não está pronto para retirada.`,
      { status: order.status },
      "PEDIDO_NAO_PRONTO",
    );
  }

  await advanceOrderStatus(order.id_pedido, idUsuario, "ENTREGUE", null);
  return order.id_pedido;
};
