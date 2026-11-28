import { Router } from "express";
import { authenticate, requireRole } from "../../middlewares/auth.js";
import { listErrorEventsQuerySchema, reviewErrorParamsSchema } from "./error-events.schema.js";
import { listarErrorEvents, marcarRevisado } from "./error-events.service.js";

export const errorEventsRouter = Router();

// La monitorización de errores puede contener información interna: solo admin.
errorEventsRouter.use(authenticate, requireRole("admin"));

errorEventsRouter.get("/", async (req, res) => {
  res.json(await listarErrorEvents(listErrorEventsQuerySchema.parse(req.query)));
});

errorEventsRouter.post("/:id/revisar", async (req, res) => {
  const { id } = reviewErrorParamsSchema.parse(req.params);
  await marcarRevisado(id, req.user!.id);
  res.json({ message: "Evento marcado como revisado" });
});
