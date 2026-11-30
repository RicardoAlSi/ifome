import { z } from "zod";
import { dateValue } from "./common.js";

export const listSlotsQuerySchema = z.object({
  data: dateValue,
});

export type ListSlotsQuery = z.infer<typeof listSlotsQuerySchema>;
