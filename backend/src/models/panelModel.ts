import type { RowDataPacket } from "mysql2";
import { db } from "../lib/db.js";
import { groupPanelCodes, type PanelCodes } from "./panelRules.js";

type PanelRow = RowDataPacket & { codigo: string; status: string };

// O painel é público: a consulta lê SOMENTE código e status, nunca nome, matrícula, itens ou valores.
export const findPanelCodes = async (today: string): Promise<PanelCodes> => {
  const [rows] = await db.execute<PanelRow[]>(
    `SELECT codigo, status FROM pedido
      WHERE data = ? AND status IN ('EM_PREPARO', 'PRONTO')
      ORDER BY atualizado_em ASC, id_pedido ASC`,
    [today],
  );
  return groupPanelCodes(rows);
};
