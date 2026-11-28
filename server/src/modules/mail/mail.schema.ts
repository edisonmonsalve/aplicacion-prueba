import { z } from "zod";

export const sendInvoiceEmailSchema = z.object({
  destinatario: z.string().trim().email("El destinatario debe ser un correo válido").max(200),
});

export const outboxParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const outboxItemSchema = z.object({
  id: z.number(),
  invoice_id: z.number().nullable(),
  destinatario: z.string(),
  asunto: z.string(),
  cuerpo: z.string(),
  estado: z.enum(["pendiente", "enviado", "error"]),
  intentos: z.number(),
  ultimo_error: z.string().nullable(),
  created_at: z.string(),
  sent_at: z.string().nullable(),
});

export const outboxListResponseSchema = z.array(outboxItemSchema);
export const outboxResponseSchema = outboxItemSchema;
export const retryEmailResponseSchema = outboxItemSchema;

export type SendInvoiceEmailInput = z.infer<typeof sendInvoiceEmailSchema>;
