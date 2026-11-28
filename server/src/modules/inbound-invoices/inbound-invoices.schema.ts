import { z } from "zod";

export const inboundImportSchema = z.object({
  remitente: z.string().trim().min(3, "El remitente es obligatorio").max(200),
  asunto: z.string().trim().max(300).optional().default(""),
  nombre_archivo: z.string().trim().min(1, "El nombre de archivo es obligatorio").max(255),
  contenido_base64: z.string().min(1, "El contenido es obligatorio"),
});

export const inboundImportResponseSchema = z.object({
  invoice_id: z.number(),
  numero: z.string(),
  mensaje: z.string(),
  adjuntos: z.array(z.object({
    id: z.number(),
    nombre: z.string(),
    mime: z.string(),
    tamano_bytes: z.number(),
  })),
});

export type InboundImportInput = z.infer<typeof inboundImportSchema>;
