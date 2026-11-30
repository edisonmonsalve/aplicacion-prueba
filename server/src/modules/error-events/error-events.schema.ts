import { z } from "zod";
import { idSchema } from "../finance/finance.schema.js";

export const listErrorEventsQuerySchema = z.object({
  limite: z.coerce.number().int().min(1).max(200).default(50),
  // Los query params llegan como texto: "1"/"true" activan el filtro.
  soloPendientes: z.preprocess(
    (value) => {
      if (value === "1" || value === true) return true;
      if (value === "0" || value === false || value === undefined) return false;
      return value;
    },
    z.boolean()
  ),
});

export const errorEventResponseSchema = z.object({
  id: idSchema,
  request_id: z.string().nullable(),
  nivel: z.string(),
  mensaje: z.string(),
  ruta: z.string().nullable(),
  detalle: z.string().nullable(),
  created_at: z.string(),
  reviewed_at: z.string().nullable(),
  reviewed_by: idSchema.nullable(),
});

export const errorEventListResponseSchema = z.object({
  data: z.array(errorEventResponseSchema),
  total: z.number().int().nonnegative(),
  limite: z.number().int().min(1).max(200),
});

export const reviewErrorParamsSchema = z.object({
  id: idSchema,
});

export const reviewErrorResponseSchema = z.object({
  message: z.string(),
});
