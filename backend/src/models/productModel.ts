import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "../lib/db.js";
import { getProductAvailability } from "./productAvailability.js";

export type ProductAvailability = ReturnType<typeof getProductAvailability>;

export type ProductData = {
  id_categoria: number;
  nome: string;
  descricao: string | null;
  preco: number;
  foto: string | null;
  horario_inicio: string | null;
  horario_fim: string | null;
  estoque: number;
  estoque_minimo: number | null;
  ativo: boolean;
  /** false = sem contagem de unidades; a cantina marca "esgotado" manualmente. */
  controla_estoque?: boolean;
};

type ProductRow = RowDataPacket & {
  id_produto: number;
  id_categoria: number;
  categoria: string;
  nome: string;
  descricao: string | null;
  preco: string;
  foto: string | null;
  horario_inicio: string | null;
  horario_fim: string | null;
  estoque: number;
  estoque_minimo: number | null;
  ativo: boolean | number;
  controla_estoque: boolean | number;
  esgotado_manual: boolean | number;
};

export type Product = {
  id_produto: number;
  id_categoria: number;
  categoria: string;
  nome: string;
  descricao: string | null;
  preco: string;
  foto: string | null;
  horario_inicio: string | null;
  horario_fim: string | null;
  estoque: number;
  estoque_minimo: number | null;
  ativo: boolean;
  controla_estoque: boolean;
  disponibilidade: ProductAvailability;
};

// Consulta base compartilhada pelos métodos de leitura para sempre devolver a categoria junto do produto.
const SELECT_PRODUCT = `
  SELECT
    p.id_produto,
    p.id_categoria,
    c.nome AS categoria,
    p.nome,
    p.descricao,
    p.preco,
    p.foto,
    TIME_FORMAT(p.horario_inicio, '%H:%i:%s') AS horario_inicio,
    TIME_FORMAT(p.horario_fim, '%H:%i:%s') AS horario_fim,
    p.estoque,
    p.estoque_minimo,
    p.ativo,
    p.controla_estoque,
    p.esgotado_manual
  FROM produto AS p
  INNER JOIN categoria AS c ON c.id_categoria = p.id_categoria`;

// Converte o tipo booleano do MySQL e calcula o rótulo de estoque enviado pela API.
const toProduct = (row: ProductRow): Product => ({
  id_produto: row.id_produto,
  id_categoria: row.id_categoria,
  categoria: row.categoria,
  nome: row.nome,
  descricao: row.descricao,
  preco: row.preco,
  foto: row.foto,
  horario_inicio: row.horario_inicio,
  horario_fim: row.horario_fim,
  estoque: row.estoque,
  estoque_minimo: row.estoque_minimo,
  ativo: Boolean(row.ativo),
  controla_estoque: Boolean(row.controla_estoque),
  disponibilidade: getProductAvailability(row.estoque, row.estoque_minimo, {
    tracked: Boolean(row.controla_estoque),
    soldOut: Boolean(row.esgotado_manual),
  }),
});

export const listProducts = async (categoryId?: number): Promise<Product[]> => {
  // O filtro opcional é parametrizado; nenhum dado recebido do usuário é concatenado no SQL.
  const categoryFilter = categoryId === undefined ? "" : " WHERE p.id_categoria = ?";
  const values = categoryId === undefined ? [] : [categoryId];
  const [rows] = await db.execute<ProductRow[]>(
    `${SELECT_PRODUCT}${categoryFilter} ORDER BY c.nome, p.nome`,
    values,
  );
  return rows.map(toProduct);
};

export const findProductById = async (id: number): Promise<Product | null> => {
  // Retorna null quando o ID não existe, permitindo ao Controller responder com 404.
  const [rows] = await db.execute<ProductRow[]>(
    `${SELECT_PRODUCT} WHERE p.id_produto = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? toProduct(rows[0]) : null;
};

export const listMenuProducts = async (categoryId?: number): Promise<Product[]> => {
  // Leitura do cardápio: considera apenas produto/categoria ativos e respeita o horário atual.
  const categoryFilter = categoryId === undefined ? "" : " AND p.id_categoria = ?";
  const values = categoryId === undefined ? [] : [categoryId];
  const [rows] = await db.execute<ProductRow[]>(
    `${SELECT_PRODUCT}
     WHERE p.ativo = TRUE
       AND c.ativa = TRUE
       AND (
         (p.horario_inicio IS NULL AND p.horario_fim IS NULL)
         OR (
           p.horario_inicio IS NOT NULL
           AND p.horario_fim IS NOT NULL
           AND CURTIME() >= p.horario_inicio
           AND CURTIME() < p.horario_fim
         )
       )${categoryFilter}
     ORDER BY c.nome, p.nome`,
    values,
  );
  return rows.map(toProduct);
};

export const createProduct = async (product: ProductData): Promise<number> => {
  // Usa placeholders para evitar concatenar valores no SQL; devolve o ID gerado pelo MySQL.
  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO produto (
      id_categoria, nome, descricao, preco, foto,
      horario_inicio, horario_fim, estoque, estoque_minimo, ativo, controla_estoque
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      product.id_categoria,
      product.nome,
      product.descricao,
      product.preco,
      product.foto,
      product.horario_inicio,
      product.horario_fim,
      product.estoque,
      product.estoque_minimo,
      product.ativo,
      product.controla_estoque ?? true,
    ],
  );
  return result.insertId;
};

// Colunas que o UPDATE pode alterar; a lista é fixa para nenhum nome vir da requisição.
const UPDATABLE_COLUMNS = [
  "id_categoria",
  "nome",
  "descricao",
  "preco",
  "foto",
  "horario_inicio",
  "horario_fim",
  "estoque",
  "estoque_minimo",
  "ativo",
  "controla_estoque",
] as const;

// Indica se os dados trazem ao menos uma coluna que o UPDATE pode alterar.
export const hasUpdatableFields = (data: Partial<ProductData>): boolean =>
  UPDATABLE_COLUMNS.some((column) => data[column] !== undefined);

export const updateProduct = async (id: number, data: Partial<ProductData>): Promise<boolean> => {
  // O SET recebe apenas nomes fixos de coluna; os valores vão sempre como parâmetros.
  const assignments: string[] = [];
  const values: (string | number | boolean | null)[] = [];

  for (const column of UPDATABLE_COLUMNS) {
    const value = data[column];
    if (value !== undefined) {
      assignments.push(`${column} = ?`);
      values.push(value);
    }
  }

  if (assignments.length === 0) return false;

  const [result] = await db.execute<ResultSetHeader>(
    `UPDATE produto SET ${assignments.join(", ")} WHERE id_produto = ?`,
    [...values, id],
  );
  // false quando nenhuma linha foi encontrada, permitindo ao Controller responder com 404.
  return result.affectedRows > 0;
};

export const deactivateProduct = async (id: number): Promise<boolean> => {
  // Soft delete: itens de pedidos e movimentações referenciam o produto,
  // então a linha é preservada e apenas sai do cardápio (ativo = FALSE).
  const [result] = await db.execute<ResultSetHeader>(
    "UPDATE produto SET ativo = FALSE WHERE id_produto = ?",
    [id],
  );
  return result.affectedRows > 0;
};
