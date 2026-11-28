import { Router } from "express";
import { authenticate, requireRole } from "../../middlewares/auth.js";
import {
  outboxParamsSchema,
  outboxListResponseSchema,
  outboxResponseSchema,
  retryEmailResponseSchema,
} from "./mail.schema.js";
import { listarBandeja, obtenerMensaje, reenviarMensaje } from "./mail.service.js";

export const mailRouter = Router();
mailRouter.use(authenticate);

mailRouter.get("/bandeja", requireRole("admin", "contador"), async (_req, res, next) => {
  try {
    const data = await listarBandeja();
    res.json(outboxListResponseSchema.parse(data));
  } catch (err) {
    next(err);
  }
});

mailRouter.get("/:id", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const { id } = outboxParamsSchema.parse(req.params);
    const data = await obtenerMensaje(id);
    res.json(outboxResponseSchema.parse(data));
  } catch (err) {
    next(err);
  }
});

mailRouter.post("/:id/reenviar", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const { id } = outboxParamsSchema.parse(req.params);
    const data = await reenviarMensaje(id);
    res.json(retryEmailResponseSchema.parse(data));
  } catch (err) {
    next(err);
  }
});
