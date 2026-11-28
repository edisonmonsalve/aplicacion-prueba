import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../../config/Db.js";
import { env } from "../../config/env.js";
import { HttpError } from "../../utils/http-error.js";
import { logger } from "../../utils/logger.js";

// Mismo criterio que el logger: ningún dato sensible llega a la base. Se añaden
// las formas en español porque los mensajes de error suelen estar escritos así.
const SENSITIVE = /password|passwd|clave|contrase[nñ]a|token|authorization|secret|cookie|set-cookie/i;
const BEARER = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const INLINE_SECRET =
  /\b(password|passwd|clave|contrase[nñ]a|token|authorization|secret|cookie|set-cookie)\b(\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;&]+)/gi;

const MAX_MENSAJE = 500;
const MAX_DETALLE = 8_000;
const MAX_RUTA = 300;
const MAX_REQUEST_ID = 64;
const MAX_NIVEL = 16;

export interface RegistrarErrorEventoInput {
  requestId?: string | null;
  nivel?: string;
  mensaje: string;
  ruta?: string | null;
  detalle?: unknown;
}

export interface ListarErrorEventsInput {
  limite?: number;
  soloPendientes?: boolean;
}

interface ErrorEventRow extends RowDataPacket {
  id: number;
  request_id: string | null;
  nivel: string;
  mensaje: string;
  ruta: string | null;
  detalle: string | null;
  created_at: Date | string;
  reviewed_at: Date | string | null;
  reviewed_by: number | null;
}

/** Recorta dejando una marca, sin superar nunca el límite de la columna. */
function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  const marker = "...[truncado]";
  return `${value.slice(0, Math.max(0, max - marker.length))}${marker}`.slice(0, max);
}

/** Sanitiza claves y valores como el logger, con profundidad acotada. */
function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[truncado]";
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(item, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        SENSITIVE.test(key) ? "[oculto]" : sanitizeValue(item, depth + 1),
      ])
    );
  }
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "function") return "[funcion]";
  return value;
}

/** Cubre también los secretos que llegan pegados en un texto o en una URL. */
function sanitizeText(value: string): string {
  return value
    .replace(BEARER, "Bearer [oculto]")
    .replace(JWT, "[oculto]")
    .replace(INLINE_SECRET, (_match, key: string, separator: string) => `${key}${separator}[oculto]`);
}

function sanitizeString(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  const clean = sanitizeValue(value);
  let text: string;
  try {
    text = typeof clean === "string" ? clean : (JSON.stringify(clean) ?? "[no serializable]");
  } catch {
    text = "[no serializable]";
  }
  return sanitizeText(text);
}

function timestamp(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function toResponse(row: ErrorEventRow) {
  return {
    id: Number(row.id),
    request_id: row.request_id === null ? null : String(row.request_id),
    nivel: String(row.nivel),
    mensaje: String(row.mensaje),
    ruta: row.ruta === null ? null : String(row.ruta),
    detalle: row.detalle === null ? null : String(row.detalle),
    created_at: timestamp(row.created_at)!,
    reviewed_at: timestamp(row.reviewed_at),
    reviewed_by: row.reviewed_by === null ? null : Number(row.reviewed_by),
  };
}

/**
 * Depura los eventos retenidos más allá de `ERROR_RETENTION_DAYS`.
 * Se exporta para poder invocarla de forma explícita desde mantenimiento o pruebas.
 */
export async function purgeOldErrorEvents(): Promise<number> {
  // `query` (no `execute`) interpola el número: MySQL no admite marcadores
  // dentro de `INTERVAL ? DAY` en sentencias preparadas.
  const [result] = await pool.query<ResultSetHeader>(
    "DELETE FROM error_events WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)",
    [env.ERROR_RETENTION_DAYS]
  );
  return result.affectedRows;
}

let purgedThisProcess = false;

/** Limpieza oportunista: una sola vez por proceso, sin bloquear la petición. */
function purgeOnce() {
  if (purgedThisProcess) return;
  purgedThisProcess = true;
  void purgeOldErrorEvents().catch((err) => logger.error("error_event_purge_failed", { error: err }));
}

/** Guarda un evento de error ya sanitizado y recortado. Devuelve su id. */
export async function registrarErrorEvento(input: RegistrarErrorEventoInput): Promise<number> {
  purgeOnce();

  const mensaje = truncate(sanitizeText(String(input.mensaje ?? "Error")), MAX_MENSAJE) || "Error";
  const detalle = sanitizeString(input.detalle);
  const nivel = truncate(String(input.nivel ?? "error").trim() || "error", MAX_NIVEL);

  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO error_events (request_id, nivel, mensaje, ruta, detalle)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.requestId ? truncate(sanitizeText(String(input.requestId)), MAX_REQUEST_ID) : null,
      nivel,
      mensaje,
      input.ruta ? truncate(sanitizeText(String(input.ruta)), MAX_RUTA) : null,
      detalle ? truncate(detalle, MAX_DETALLE) : null,
    ]
  );

  return Number(result.insertId);
}

/** Lista los eventos más recientes; opcionalmente solo los pendientes de revisar. */
export async function listarErrorEvents({
  limite = 50,
  soloPendientes = false,
}: ListarErrorEventsInput = {}) {
  purgeOnce();
  const where = soloPendientes ? "WHERE reviewed_at IS NULL" : "";

  const [rows] = await pool.execute<ErrorEventRow[]>(
    `SELECT id, request_id, nivel, mensaje, ruta, detalle, created_at, reviewed_at, reviewed_by
     FROM error_events
     ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    [limite]
  );
  const [totales] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM error_events ${where}`
  );

  return {
    data: rows.map(toResponse),
    total: Number(totales[0].total),
    limite,
  };
}

/** Marca un evento como revisado. Si ya lo estaba, la operación es idempotente. */
export async function marcarRevisado(id: number, userId: number) {
  const [existentes] = await pool.execute<RowDataPacket[]>(
    "SELECT id, reviewed_at FROM error_events WHERE id = ?",
    [id]
  );
  if (!existentes.length) throw new HttpError(404, "Evento de error no encontrado");

  if (!existentes[0].reviewed_at) {
    await pool.execute<ResultSetHeader>(
      `UPDATE error_events
       SET reviewed_at = NOW(), reviewed_by = ?
       WHERE id = ? AND reviewed_at IS NULL`,
      [userId, id]
    );
  }

  const [actualizados] = await pool.execute<ErrorEventRow[]>(
    `SELECT id, request_id, nivel, mensaje, ruta, detalle, created_at, reviewed_at, reviewed_by
     FROM error_events WHERE id = ?`,
    [id]
  );
  return toResponse(actualizados[0]);
}

let handlersInstalled = false;

/**
 * Registra manejadores globales para fallos que escapan a una petición.
 * Solo informan: el proceso sigue vivo para seguir atendiendo peticiones.
 */
export function installProcessErrorHandlers(): void {
  if (handlersInstalled) return;
  handlersInstalled = true;

  const registrar = (evento: string, motivo: unknown) => {
    logger.error(evento, { error: motivo });
    void registrarErrorEvento({
      nivel: "error",
      mensaje: motivo instanceof Error ? motivo.message : String(motivo),
      ruta: `proceso:${evento}`,
      detalle: { evento, motivo },
    }).catch((err) => logger.error("error_event_save_failed", { error: err }));
  };

  process.on("unhandledRejection", (reason) => registrar("unhandled_rejection", reason));
  process.on("uncaughtException", (error) => registrar("uncaught_exception", error));
}
