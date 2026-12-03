import { z } from "zod";

/** DEC-11: orígenes que alimentan el centro de notificaciones. */
export const notificationTipoSchema = z.enum(["stock", "aprobacion", "cobro", "cotizacion"]);
export type NotificationTipo = z.infer<typeof notificationTipoSchema>;

/** Los parámetros de consulta llegan como texto; evita que "false" sea true. */
const boolish = z.preprocess((value) => {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value === "true" || value === "1";
  return value;
}, z.boolean());

export const listNotificationsQuerySchema = z.object({
  tipo: notificationTipoSchema.optional(),
  soloNoLeidas: boolish.optional(),
  limite: z.coerce.number().int().min(1).max(100).default(50),
});

export const streamQuerySchema = z.object({
  tipo: notificationTipoSchema.optional(),
});

export const notificationResponseSchema = z.object({
  id: z.number().int().positive(),
  tipo: notificationTipoSchema,
  titulo: z.string(),
  cuerpo: z.string().nullable(),
  href: z.string().nullable(),
  leido: z.boolean(),
  leido_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

/** Mismo cuerpo para `GET /` y para los eventos `snapshot`/`cambios` del SSE. */
export const notificationListResponseSchema = z.object({
  no_leidas: z.number().int().nonnegative(),
  items: z.array(notificationResponseSchema),
});

export const notificationParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const markReadResponseSchema = z.object({
  id: z.number().int().positive(),
  leido_at: z.string().nullable(),
});

export const markAllReadResponseSchema = z.object({
  marcadas: z.number().int().nonnegative(),
});

/** Preferencias parciales: solo se envían los tipos que el usuario cambió. */
export const preferencesSchema = z.object({
  stock: z.boolean().optional(),
  aprobacion: z.boolean().optional(),
  cobro: z.boolean().optional(),
});

export const preferencesResponseSchema = z.object({
  stock: z.boolean().default(true),
  aprobacion: z.boolean().default(true),
  cobro: z.boolean().default(true),
  cotizacion: z.boolean().default(true),
});
