import express from "express";
import type { RowDataPacket } from "mysql2/promise";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../src/config/Db.js";
import { purgeExpiredRateLimits, rateLimit } from "../src/middlewares/rate-limit.js";
import { resetDb } from "./helpers.js";

const WINDOW_MS = 60_000;
const MAX = 2;
const MESSAGE = "Demasiados intentos. Inténtalo de nuevo más tarde.";

// Dos middlewares equivalentes: simulan dos réplicas que comparten MariaDB.
const limitedApp = express();
limitedApp.get(
  "/replica-a",
  rateLimit({ windowMs: WINDOW_MS, max: MAX, message: MESSAGE, enabled: true }),
  (_req, res) => res.json({ ok: true })
);
limitedApp.get(
  "/replica-b",
  rateLimit({ windowMs: WINDOW_MS, max: MAX, message: MESSAGE, enabled: true }),
  (_req, res) => res.json({ ok: true })
);
limitedApp.get("/desactivado", rateLimit(), (_req, res) => res.json({ ok: true }));

async function counter(bucket: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT attempts, reset_at FROM rate_limit_counters WHERE bucket = ?",
    [bucket]
  );
  return rows[0];
}

describe("Límite de peticiones compartido en MariaDB", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("devuelve 429 al superar el máximo y mantiene las cabeceras", async () => {
    const primera = await request(limitedApp).get("/replica-a");
    expect(primera.status).toBe(200);
    expect(primera.headers["ratelimit-limit"]).toBe(String(MAX));
    expect(primera.headers["ratelimit-remaining"]).toBe("1");
    expect(Number(primera.headers["ratelimit-reset"])).toBeGreaterThan(0);

    const segunda = await request(limitedApp).get("/replica-a");
    expect(segunda.status).toBe(200);
    expect(segunda.headers["ratelimit-remaining"]).toBe("0");

    const tercera = await request(limitedApp).get("/replica-a");
    expect(tercera.status).toBe(429);
    expect(tercera.body).toEqual({ message: MESSAGE });
    expect(tercera.headers["ratelimit-remaining"]).toBe("0");
    expect(Number(tercera.headers["retry-after"])).toBeGreaterThanOrEqual(1);
  });

  it("comparte el contador entre dos instancias del middleware", async () => {
    expect((await request(limitedApp).get("/replica-a")).status).toBe(200);
    expect((await request(limitedApp).get("/replica-b")).status).toBe(200);

    const tercera = await request(limitedApp).get("/replica-a");
    expect(tercera.status).toBe(429);

    const buckets = await pool.execute<RowDataPacket[]>(
      "SELECT bucket, attempts FROM rate_limit_counters"
    );
    expect(buckets[0]).toHaveLength(1);
    expect(buckets[0][0].attempts).toBe(3);
    expect(String(buckets[0][0].bucket)).toContain(`:`);
  });

  it("elimina los contadores vencidos", async () => {
    const bucket = "limite-prueba:expirada";
    await pool.execute(
      "INSERT INTO rate_limit_counters (bucket, attempts, reset_at) VALUES (?, 5, ?)",
      [bucket, Date.now() - 1_000]
    );

    expect(await counter(bucket)).toBeDefined();
    expect(await purgeExpiredRateLimits()).toBeGreaterThanOrEqual(1);
    expect(await counter(bucket)).toBeUndefined();
  });

  it("falla abierto si la base no está disponible", async () => {
    const spy = vi
      .spyOn(pool, "getConnection")
      .mockRejectedValueOnce(new Error("MariaDB no disponible"));

    try {
      const respuesta = await request(limitedApp).get("/replica-a");
      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual({ ok: true });
    } finally {
      spy.mockRestore();
    }
  });

  it("sigue desactivado en el entorno de pruebas", async () => {
    const respuesta = await request(limitedApp).get("/desactivado");
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers["ratelimit-limit"]).toBeUndefined();
  });
});
