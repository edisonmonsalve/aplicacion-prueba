import { randomBytes } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import { metricsPrometheus, recordRequest } from "../src/utils/metrics.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

describe("Métricas para Prometheus (MEJ-021)", () => {
  beforeEach(resetDb);
  afterAll(() => pool.end());

  it("expone el formato de texto con las familias de métricas", async () => {
    recordRequest("/api/prueba", 200, 12);
    const text = metricsPrometheus();

    expect(text).toContain("# TYPE signal_requests_total counter");
    expect(text).toContain("# TYPE signal_route_requests_total counter");
    expect(text).toContain('signal_route_requests_total{route="/api/prueba"}');
    expect(text.endsWith("\n")).toBe(true);
  });

  it("requiere autenticación y devuelve texto plano al administrador", async () => {
    const anonymous = await request(app).get("/api/metrics/prometheus");
    expect(anonymous.status).toBe(401);

    const admin = await userWithToken("admin");
    const res = await request(app)
      .get("/api/metrics/prometheus")
      .set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/plain/);
    expect(res.text).toContain("signal_requests_total");
  });

  it("acepta METRICS_TOKEN como bearer para el recolector", async () => {
    // Se genera en cada ejecución para que ningún valor fijo parezca un secreto real.
    const token = `recoleccion-${randomBytes(16).toString("hex")}`;
    process.env.METRICS_TOKEN = token;
    vi.resetModules();
    const { app: tokenApp } = await import("../src/app.js");
    const { pool: tokenPool } = await import("../src/config/Db.js");

    try {
      const ok = await request(tokenApp)
        .get("/api/metrics/prometheus")
        .set("Authorization", `Bearer ${token}`);
      expect(ok.status).toBe(200);

      const wrong = await request(tokenApp)
        .get("/api/metrics/prometheus")
        .set("Authorization", "Bearer token-equivocado-1234567890");
      expect(wrong.status).toBe(401);
    } finally {
      await tokenPool.end().catch(() => undefined);
      delete process.env.METRICS_TOKEN;
      vi.resetModules();
    }
  });
});
