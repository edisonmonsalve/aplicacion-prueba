import type { RequestHandler } from "express";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/Db.js";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

interface RateLimitOptions {
  /** Ventana en milisegundos. */
  windowMs?: number;
  /** Intentos permitidos por ventana e IP. */
  max?: number;
  message?: string;
  /** Permite desactivarlo en pruebas unitarias o entornos controlados. */
  enabled?: boolean;
}

interface Attempt {
  attempts: number;
  resetAt: number;
}

/** El contador se limpia como mucho una vez por minuto por proceso. */
const CLEANUP_INTERVAL_MS = 60_000;
let lastCleanupAt = 0;

/** Borra los contadores cuya ventana ya terminó. */
export async function purgeExpiredRateLimits(now = Date.now()): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    "DELETE FROM rate_limit_counters WHERE reset_at <= ?",
    [now]
  );
  return result.affectedRows;
}

function cleanupOportunistically(now: number) {
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
  lastCleanupAt = now;
  void purgeExpiredRateLimits(now).catch((err) =>
    logger.error("rate_limit_cleanup_error", { error: err })
  );
}

/**
 * Incrementa el contador de forma atómica `INSERT ... ON DUPLICATE KEY UPDATE`
 * dentro de una transacción corta. La fila queda bloqueada hasta el commit, así
 * que varias réplicas cuentan el mismo valor sin perder intentos.
 */
async function consumeAttempt(bucket: string, now: number, windowMs: number): Promise<Attempt> {
  const resetAt = now + windowMs;
  const connection: PoolConnection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute<ResultSetHeader>(
      `INSERT INTO rate_limit_counters (bucket, attempts, reset_at) VALUES (?, 1, ?)
       ON DUPLICATE KEY UPDATE
         attempts = IF(reset_at <= ?, 1, attempts + 1),
         reset_at = IF(reset_at <= ?, ?, reset_at)`,
      [bucket, resetAt, now, now, resetAt]
    );

    // Leer dentro de la transacción evita publicar el contador de otra réplica.
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT attempts, reset_at FROM rate_limit_counters WHERE bucket = ?",
      [bucket]
    );
    await connection.commit();

    return { attempts: Number(rows[0].attempts), resetAt: Number(rows[0].reset_at) };
  } catch (err) {
    await connection
      .rollback()
      .catch((rollbackError) => logger.error("rate_limit_rollback_error", { error: rollbackError }));
    throw err;
  } finally {
    connection.release();
  }
}

async function consumeAttemptWithRetry(
  bucket: string,
  now: number,
  windowMs: number
): Promise<Attempt> {
  for (let intento = 0; intento < 2; intento += 1) {
    try {
      return await consumeAttempt(bucket, now, windowMs);
    } catch (err) {
      const code = err && typeof err === "object" ? (err as { code?: unknown }).code : undefined;
      const reintentable = code === "ER_LOCK_DEADLOCK" || code === "ER_LOCK_WAIT_TIMEOUT";
      if (!reintentable || intento === 1) throw err;
    }
  }
  throw new Error("No se pudo registrar el intento de la petición");
}

/** Construye el middleware con un nombre de bucket ya resuelto. */
function createRateLimit(
  nombre: string,
  { windowMs, max, message, enabled }: Required<RateLimitOptions>
): RequestHandler {
  return (req, res, next) => {
    if (!enabled) return next();

    const now = Date.now();
    const ip = req.ip ?? req.socket.remoteAddress ?? "desconocido";
    const bucket = `${nombre}:${ip}`.slice(0, 191); // el campo es VARCHAR(191)
    cleanupOportunistically(now);

    void consumeAttemptWithRetry(bucket, now, windowMs)
      .then(({ attempts, resetAt }) => {
        res.setHeader("RateLimit-Limit", String(max));
        res.setHeader("RateLimit-Remaining", String(Math.max(0, max - attempts)));
        res.setHeader("RateLimit-Reset", String(Math.ceil(resetAt / 1000)));

        if (attempts > max) {
          res.setHeader("Retry-After", String(Math.max(1, Math.ceil((resetAt - now) / 1000))));
          return res.status(429).json({ message });
        }

        next();
      })
      .catch((err) => {
        // Si MariaDB falla, el login no puede quedar bloqueado por monitorizar.
        logger.error("rate_limit_db_error", { error: err, bucket });
        next();
      });
  };
}

/**
 * Límite de intentos compartido en MariaDB: el contador sobrevive a reinicios
 * y es el mismo para todas las réplicas.
 */
export function rateLimit({
  windowMs = 15 * 60_000,
  max = 20,
  message = "Demasiados intentos. Inténtalo de nuevo más tarde.",
  enabled = env.RATE_LIMIT_DISABLED !== "1" && env.NODE_ENV !== "test",
}: RateLimitOptions = {}): RequestHandler {
  const nombre = `limite-${max}-${windowMs}`;
  return createRateLimit(nombre, { windowMs, max, message, enabled });
}

/** Protege el login frente a fuerza bruta. */
export const loginRateLimit = createRateLimit("login", {
  windowMs: 15 * 60_000,
  max: 20,
  message: "Demasiados intentos. Inténtalo de nuevo más tarde.",
  enabled: env.RATE_LIMIT_DISABLED !== "1" && env.NODE_ENV !== "test",
});

/** Protege el cambio de contraseña autenticado. */
export const passwordRateLimit = createRateLimit("password", {
  windowMs: 15 * 60_000,
  max: 10,
  message: "Demasiados intentos. Inténtalo de nuevo más tarde.",
  enabled: env.RATE_LIMIT_DISABLED !== "1" && env.NODE_ENV !== "test",
});

/** Limita la rotación de refresh tokens por IP. */
export const refreshRateLimit = createRateLimit("refresh", {
  windowMs: 15 * 60_000,
  max: 60,
  message: "Demasiados intentos. Inténtalo de nuevo más tarde.",
  enabled: env.RATE_LIMIT_DISABLED !== "1" && env.NODE_ENV !== "test",
});
