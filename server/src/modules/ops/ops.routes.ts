import { timingSafeEqual } from "node:crypto";
import { Router, type RequestHandler } from "express";
import { env } from "../../config/env.js";
import { authenticate, requireRole } from "../../middlewares/auth.js";
import { metricsPrometheus, metricsSnapshot } from "../../utils/metrics.js";

export const opsRouter = Router();

/** Comparación en tiempo constante para no filtrar el token por longitud. */
function sameToken(received: string, expected: string) {
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * MEJ-021: el recolector de Prometheus no siempre puede presentar un JWT de
 * usuario. Si `METRICS_TOKEN` está definido se acepta como bearer; en caso
 * contrario se exige un administrador autenticado.
 */
const prometheusAccess: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (
    env.METRICS_TOKEN &&
    header?.startsWith("Bearer ") &&
    sameToken(header.slice(7), env.METRICS_TOKEN)
  ) {
    return next();
  }
  authenticate(req, res, () => requireRole("admin")(req, res, next));
};

/**
 * Métricas operativas en JSON. Se limitan a administradores porque revelan
 * rutas y volúmenes de uso.
 */
opsRouter.get("/metrics", authenticate, requireRole("admin"), (_req, res) => {
  res.set("Cache-Control", "no-store").json(metricsSnapshot());
});

/** Mismas métricas en el formato de texto que Prometheus sabe recolectar. */
opsRouter.get("/metrics/prometheus", prometheusAccess, (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
  res.send(metricsPrometheus());
});
