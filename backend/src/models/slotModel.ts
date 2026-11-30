import type { RowDataPacket } from "mysql2";
import { db } from "../lib/db.js";
import { computeSlotState, isWithinAdvance, type SlotState } from "./slotRules.js";

type SlotRow = RowDataPacket & {
  id_janela: number;
  hora_inicio: string;
  hora_fim: string;
  limite_pedidos: number;
  ocupadas: number;
};

export type Slot = {
  id_janela: number;
  hora_inicio: string;
  hora_fim: string;
  limite_pedidos: number;
  ocupadas: number;
  vagas: number;
  estado: SlotState;
  /** true quando dá para escolher a janela agora (tem vaga e está dentro da antecedência). */
  disponivel: boolean;
};

// Vagas de cada janela na data: limite menos os pedidos não cancelados daquela janela e data.
const SQL_SLOTS_BY_DATE = `
  SELECT
    j.id_janela,
    TIME_FORMAT(j.hora_inicio, '%H:%i:%s') AS hora_inicio,
    TIME_FORMAT(j.hora_fim, '%H:%i:%s') AS hora_fim,
    j.limite_pedidos,
    COUNT(p.id_pedido) AS ocupadas
  FROM janela_retirada AS j
  LEFT JOIN pedido AS p
    ON p.id_janela = j.id_janela
   AND p.data = ?
   AND p.status <> 'CANCELADO'
  WHERE j.ativa = TRUE
  GROUP BY j.id_janela
  ORDER BY j.hora_inicio`;

export const listSlots = async (date: string, now: Date = new Date()): Promise<Slot[]> => {
  const [rows] = await db.execute<SlotRow[]>(SQL_SLOTS_BY_DATE, [date]);
  return rows.map((row) => {
    const ocupadas = Number(row.ocupadas);
    const estado = computeSlotState({
      limit: row.limite_pedidos,
      occupied: ocupadas,
      withinAdvance: isWithinAdvance(date, row.hora_inicio, now),
    });
    return {
      id_janela: row.id_janela,
      hora_inicio: row.hora_inicio,
      hora_fim: row.hora_fim,
      limite_pedidos: row.limite_pedidos,
      ocupadas,
      vagas: Math.max(row.limite_pedidos - ocupadas, 0),
      estado,
      disponivel: estado === "DISPONIVEL" || estado === "QUASE_LOTADA",
    };
  });
};
