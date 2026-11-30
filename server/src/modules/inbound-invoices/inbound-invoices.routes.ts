import { Router } from "express";
import { authenticate, requireRole } from "../../middlewares/auth.js";
import { inboundImportSchema, inboundImportResponseSchema } from "./inbound-invoices.schema.js";
import { importarDesdeCorreo } from "./inbound-invoices.service.js";

export const inboundInvoicesRouter = Router();
inboundInvoicesRouter.use(authenticate);

inboundInvoicesRouter.post(
  "/importar",
  requireRole("admin", "contador", "operador"),
  async (req, res, next) => {
    try {
      const input = inboundImportSchema.parse(req.body);
      const data = await importarDesdeCorreo(
        {
          remitente: input.remitente,
          asunto: input.asunto,
          nombreArchivo: input.nombre_archivo,
          contenidoBase64: input.contenido_base64,
          usuarioId: req.user!.id,
        },
        req.user!
      );
      res.status(201).json(inboundImportResponseSchema.parse(data));
    } catch (err) {
      next(err);
    }
  }
);
