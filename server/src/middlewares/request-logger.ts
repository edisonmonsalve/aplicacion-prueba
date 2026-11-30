import { randomUUID } from "node:crypto";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import type { RequestHandler } from "express";
import { logger } from "../utils/logger.js";
import { recordRequest } from "../utils/metrics.js";

const requestIdPattern = /^[A-Za-z0-9_-]{8,64}$/;
// Sin un proveedor configurado devuelve un tracer no-op: coste despreciable.
const tracer = trace.getTracer("signal-http");

/**
 * Asigna un identificador por petición, mide su latencia y emite una línea de
 * log al terminar. No registra cuerpos, tokens ni direcciones IP.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const incoming = req.header("x-request-id");
  const requestId = incoming && requestIdPattern.test(incoming) ? incoming : randomUUID();
  res.setHeader("X-Request-Id", requestId);

  const span = tracer.startSpan(`${req.method} ${req.path}`, {
    attributes: {
      "http.method": req.method,
      "http.target": req.originalUrl.split("?")[0],
      "http.request_id": requestId,
    },
  });

  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const route = req.route?.path
      ? `${req.baseUrl}${String(req.route.path)}`.replace(/:\w+/g, ":id")
      : req.path;

    span.setAttribute("http.route", route);
    span.setAttribute("http.status_code", res.statusCode);
    span.setAttribute("http.duration_ms", Math.round(durationMs * 10) / 10);
    if (res.statusCode >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
    span.end();

    recordRequest(route, res.statusCode, durationMs);
    logger.info("request", {
      requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
    });
  });

  next();
};
