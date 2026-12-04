import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { db } from "../lib/db.js";
import { AppError } from "../lib/http.js";
import { getProductAvailability } from "./productAvailability.js";

export type StockMovementType = "ENTRADA" | "SAIDA" | "PERDA" | "VENDA";
export type ManualStockMovementType = Exclude<StockMovementType, "VENDA">;

export type StockMovement = {
  id_movimentacao: number;
  id_produto: number;
  produto: string;
  tipo: StockMovementType;
  quantidade: number;
  motivo: string | null;
  ocorrido_em: Date;
  id_pedido: number | null;
  usuario: string;
};

type MovementRow = RowDataPacket & {
  id_movimentacao: number;
  id_produto: number;
  produto: string;
  tipo: StockMovementType;
  quantidade: number;
  motivo: string | null;
  ocorrido_em: Date;
  id_pedido: number | null;
  usuario: string;
};

export type NewStockMovement = {
  idProduto: number;
  idUsuario: number;
  tipo: ManualStockMovementType;
  quantidade: number;
  motivo: string | null;
};

export type StockMovementResult = {
  id_produto: number;
  nome: string;
  estoque: number;
  estoque_minimo: number | null;
  disponibilidade_estoque: "DISPONIVEL" | "ULTIMAS_UNIDADES" | "ESGOTADO";
};

type ProductLockRow = RowDataPacket & {
  id_produto: number;
  nome: string;
  estoque: number;
  estoque_minimo: number | null;
  controla_estoque: number;
};

// Marca um produto sem contagem como esgotado (ou volta a vendê-lo).
export const setSoldOut = async (idProduto: number, soldOut: boolean): Promise<void> => {
  const [rows] = await db.execute<ProductLockRow[]>(
    "SELECT id_produto, nome, controla_estoque FROM produto WHERE id_produto = ?",
    [idProduto],
  );
  const product = rows[0];
  if (!product) throw new AppError(404, "Produto não encontrado.", undefined, "PRODUTO_NAO_ENCONTRADO");
  if (product.controla_estoque) {
    throw new AppError(
      409,
      `${product.nome} é contado por unidade: registre entrada, saída ou perda.`,
      undefined,
      "PRODUTO_COM_QUANTIDADE",
    );
  }
  await db.execute("UPDATE produto SET esgotado_manual = ? WHERE id_produto = ?", [soldOut, idProduto]);
};

export const listStockMovements = async (limit = 30): Promise<StockMovement[]> => {
  // O LIMIT vem de um inteiro já preso entre 1 e 100; a consulta continua parametrizada.
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
  const [rows] = await db.execute<MovementRow[]>(
    `SELECT m.id_movimentacao, m.id_produto, pr.nome AS produto, m.tipo, m.quantidade,
            m.motivo, m.ocorrido_em, m.id_pedido, u.nome AS usuario
       FROM movimentacao_estoque AS m
       INNER JOIN produto AS pr ON pr.id_produto = m.id_produto
       INNER JOIN usuario AS u ON u.id_usuario = m.id_usuario
      ORDER BY m.ocorrido_em DESC, m.id_movimentacao DESC
      LIMIT ${safeLimit}`,
  );
  return rows.map((row) => ({
    id_movimentacao: row.id_movimentacao,
    id_produto: row.id_produto,
    produto: row.produto,
    tipo: row.tipo,
    quantidade: row.quantidade,
    motivo: row.motivo,
    ocorrido_em: row.ocorrido_em,
    id_pedido: row.id_pedido,
    usuario: row.usuario,
  }));
};

// Movimentação manual (entrada, saída ou perda) em transação: trava o produto, confere o saldo
// e atualiza estoque + histórico juntos. Sem isso, duas saídas simultâneas deixariam saldo negativo.
const attemptMovement = async (conn: PoolConnection, input: NewStockMovement): Promise<StockMovementResult> => {
  await conn.beginTransaction();

  const [rows] = await conn.execute<ProductLockRow[]>(
    "SELECT id_produto, nome, estoque, estoque_minimo, controla_estoque FROM produto WHERE id_produto = ? FOR UPDATE",
    [input.idProduto],
  );
  const product = rows[0];
  if (!product) {
    throw new AppError(404, "Produto não encontrado.", undefined, "PRODUTO_NAO_ENCONTRADO");
  }

  if (!product.controla_estoque) {
    throw new AppError(
      409,
      `${product.nome} não é contado por unidade: apenas marque se esgotou.`,
      undefined,
      "PRODUTO_SEM_QUANTIDADE",
    );
  }

  const remove = input.tipo === "SAIDA" || input.tipo === "PERDA";
  if (remove && product.estoque < input.quantidade) {
    throw new AppError(
      409,
      product.estoque === 0
        ? `${product.nome} está sem estoque.`
        : `Restam ${product.estoque} unidades de ${product.nome}.`,
      { disponivel: product.estoque, id_produto: product.id_produto },
      "ESTOQUE_INSUFICIENTE",
    );
  }

  const delta = remove ? -input.quantidade : input.quantidade;
  await conn.execute("UPDATE produto SET estoque = estoque + ? WHERE id_produto = ?", [delta, input.idProduto]);
  await conn.execute(
    `INSERT INTO movimentacao_estoque (id_produto, id_usuario, tipo, quantidade, motivo)
     VALUES (?, ?, ?, ?, ?)`,
    [input.idProduto, input.idUsuario, input.tipo, input.quantidade, input.motivo],
  );

  await conn.commit();
  const estoque = product.estoque + delta;
  return {
    id_produto: product.id_produto,
    nome: product.nome,
    estoque,
    estoque_minimo: product.estoque_minimo,
    disponibilidade_estoque: getProductAvailability(estoque, product.estoque_minimo),
  };
};

export const createStockMovement = async (input: NewStockMovement): Promise<StockMovementResult> => {
  const conn = await db.getConnection();
  try {
    return await attemptMovement(conn, input);
  } catch (error) {
    await conn.rollback().catch(() => undefined);
    throw error;
  } finally {
    conn.release();
  }
};

export const countMovementsToday = async (today: string): Promise<number> => {
  const [rows] = await db.execute<Array<RowDataPacket & { total: number }>>(
    "SELECT COUNT(*) AS total FROM movimentacao_estoque WHERE DATE(ocorrido_em) = ?",
    [today],
  );
  return Number(rows[0]?.total ?? 0);
};
