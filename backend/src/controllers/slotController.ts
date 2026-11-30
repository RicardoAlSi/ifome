import type { Request, Response } from "express";
import { listSlots } from "../models/slotModel.js";
import type { ListSlotsQuery } from "../schemas/index.js";

// A query `data` já chega validada pelo middleware `validate` (listSlotsQuerySchema).
export const getSlots = async (req: Request, res: Response): Promise<void> => {
  const { data } = req.query as unknown as ListSlotsQuery;
  res.status(200).json(await listSlots(data));
};
