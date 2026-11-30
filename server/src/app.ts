import express, { type RequestHandler } from "express";
import { env } from "./config/env.js";
import { pool } from "./config/Db.js";
import {
  HEALTH_PATH,
  VERSIONED_HEALTH_PATH,
  apiMounts,
  versionedApiMounts,
} from "./routes.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { csrfProtection } from "./modules/auth/csrf.js";
import { corsMiddleware, securityHeaders } from "./middlewares/security.js";
import { requestLogger } from "./middlewares/request-logger.js";
import { buildOpenApiDocument } from "./docs/openapi.js";
import { swaggerUiHtml } from "./docs/swagger-ui.js";
import { logger } from "./utils/logger.js";

export const app = express();

app.disable("x-powered-by");
if (env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(securityHeaders);
app.use(corsMiddleware);
app.use(requestLogger);
// Los adjuntos de compra viajan en base64 dentro de JSON: 5 MB de archivo
// ocupan ~6,7 MB codificados, por lo que el límite se eleva de 1 MB a 7 MB.
app.use(express.json({ limit: "7mb" }));
// MEJ-014: exige CSRF solo cuando hay cookie de refresco (flujo del navegador).
app.use(csrfProtection);

const healthHandler: RequestHandler = async (_req, res) => {
  const start = process.hrtime.bigint();
  try {
    await pool.query("SELECT 1");
    const latency = Number(process.hrtime.bigint() - start) / 1_000_000;
    res.json({
      status: "ok",
      uptime_seconds: Math.round(process.uptime()),
      db: { status: "ok", latency_ms: Math.round(latency * 10) / 10 },
    });
  } catch (err) {
    logger.error("health_db_error", { error: err });
    res.status(503).json({
      status: "degraded",
      uptime_seconds: Math.round(process.uptime()),
      db: { status: "error" },
    });
  }
};

// MEJ-017: la ruta canónica y su alias versionado comparten handler.
app.get(HEALTH_PATH, healthHandler);
app.get(VERSIONED_HEALTH_PATH, healthHandler);

// Documentación: 404 en producción salvo override explícito. No se registra la
// ruta para no revelar su existencia; la spec se construye solo cuando aplica.
if (env.API_DOCS_ENABLED === "1") {
  const openApiDocument = buildOpenApiDocument();
  app.get("/api/openapi.json", (_req, res) => {
    res.set("Cache-Control", "public, max-age=300").json(openApiDocument);
  });
  app.get("/api/docs", (_req, res) => {
    res.type("html").send(swaggerUiHtml);
  });
}

// MEJ-017: `/api` se mantiene como alias y `/api/v1` es la ruta versionada.
for (const mount of [...apiMounts, ...versionedApiMounts]) app.use(mount.path, mount.router);

app.use(errorHandler); // siempre al final
