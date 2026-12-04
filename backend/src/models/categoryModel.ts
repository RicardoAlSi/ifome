import type { RowDataPacket } from "mysql2";
import { db } from "../lib/db.js";

export type Category = { id_categoria: number; nome: string };

export const listActiveCategories = async (): Promise<Category[]> => {
  const [rows] = await db.execute<Array<RowDataPacket & Category>>(
    "SELECT id_categoria, nome FROM categoria WHERE ativa = TRUE ORDER BY nome",
  );
  return rows.map(({ id_categoria, nome }) => ({ id_categoria, nome }));
};
