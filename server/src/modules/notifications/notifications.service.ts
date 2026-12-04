import type { RowDataPacket } from "mysql2";
import type { z } from "zod";
import { pool } from "../../config/Db.js";
import type { Rol } from "../../types/roles.js";
import { HttpError } from "../../utils/http-error.js";
import { carteraAlertas, type AlertRegla } from "../invoices/invoice-alerts.service.js";
import { getApproval } from "../purchase-prices/purchase-prices.service.js";
import {
  notificationListResponseSchema,
  preferencesResponseSchema,
  type NotificationTipo,
} from "./notifications.schema.js";

type Preferencias = Record<NotificationTipo, boolean>;

type NotificationRow = RowDataPacket & {
  id: number;
  dedupe_key: string;
  tipo: NotificationTipo;
  titulo: string;
  cuerpo: string | null;
  href: string | null;
  leido_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

type AlertaDeseada = {
  tipo: NotificationTipo;
  dedupe_key: string;
  titulo: string;
  cuerpo: string | null;
  href: string | null;
};

export type Notificacion = z.infer<typeof notificationListResponseSchema.shape.items.element>;
export type NotificacionesSnapshot = z.infer<typeof notificationListResponseSchema>;
export type ListarNotificacionesOpciones = {
  tipo?: NotificationTipo;
  soloNoLeidas?: boolean;
  limite?: number;
};

const TIPOS: NotificationTipo[] = ["stock", "aprobacion", "cobro", "cotizacion"];

/** Texto sin importes: la información sensible vive en las pantallas de origen. */
const TITULO_COBRO: Record<AlertRegla, string> = {
  mora_90: "Cobro en mora crítica",
  mora_31_90: "Cobro en mora alta",
  mora_1_30: "Cobro en mora inicial",
  por_vencer_7d: "Factura próxima a vencer",
  sin_vencimiento: "Factura sin fecha de vencimiento",
};

function iso(value: Date | string): string {
  return new Date(value).toISOString();
}

/** Productos activos bajo el mínimo: la misma regla del dashboard y del filtro. */
async function alertasStock(): Promise<AlertaDeseada[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, sku, nombre, stock_actual, stock_minimo
       FROM products
      WHERE activo = 1 AND stock_actual < stock_minimo
      ORDER BY (stock_minimo - stock_actual) DESC, id ASC
      LIMIT 100`
  );
  return rows.map((row) => ({
    tipo: "stock",
    dedupe_key: `stock:${row.id}`,
    titulo: `Stock bajo: ${row.sku}`,
    cuerpo: `${row.nombre} tiene ${row.stock_actual} unidad(es) disponible(s); el mínimo es ${row.stock_minimo}.`,
    // El enlace abre el listado filtrado por el producto concreto, no el stock bajo general.
    href: `/products?bajoStock=1&activo=1&q=${encodeURIComponent(String(row.sku))}`,
  }));
}

/** Aprobaciones pendientes de precios de compra, sin exponer precios ni montos. */
async function alertasAprobacion(): Promise<AlertaDeseada[]> {
  const [pendientes] = await pool.query<RowDataPacket[]>(
    `SELECT pa.invoice_id
       FROM purchase_price_approvals pa
       JOIN invoices i ON i.id = pa.invoice_id
      WHERE pa.estado = 'pendiente' AND i.estado = 'borrador'
      ORDER BY pa.id DESC
      LIMIT 100`
  );
  const items: (AlertaDeseada | null)[] = await Promise.all(
    pendientes.map(async (row) => {
      const aprobacion = await getApproval(Number(row.invoice_id));
      if (!aprobacion || aprobacion.estado !== "pendiente") return null;
      return {
        tipo: "aprobacion" as const,
        dedupe_key: `aprobacion:${row.invoice_id}`,
        titulo: "Aprobación de precios pendiente",
        cuerpo: "Hay una factura de compra en borrador esperando aprobación de precios.",
        href: `/facturas/${row.invoice_id}`,
      };
    })
  );
  return items.filter((item): item is AlertaDeseada => item !== null);
}

/** Reutiliza el reporte de cartera para no duplicar las reglas de mora. */
async function alertasCobro(rol: Rol): Promise<AlertaDeseada[]> {
  if (rol === "operador") return []; // sin acceso al módulo financiero
  const reporte = await carteraAlertas({ tipo: "venta", incluir_resueltos: false });
  const vistas = new Set<string>();
  const items: AlertaDeseada[] = [];
  for (const alerta of reporte.alertas) {
    const dedupeKey = `cobro:${alerta.invoice_id}:${alerta.regla}`;
    if (vistas.has(dedupeKey)) continue;
    vistas.add(dedupeKey);
    items.push({
      tipo: "cobro",
      dedupe_key: dedupeKey,
      titulo: TITULO_COBRO[alerta.regla],
      cuerpo: "Hay una factura de venta pendiente de cobro. Revisa la cartera para gestionarla.",
      // Enlace directo a la factura concreta, no al listado general de ventas.
      href: `/facturas/${alerta.invoice_id}`,
    });
    if (items.length >= 100) break;
  }
  return items;
}

/** Cotizaciones enviadas que vencen pronto o ya vencieron; no expone montos. */
async function alertasCotizacion(userId: number, rol: Rol): Promise<AlertaDeseada[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, customer_nombre, fecha_validez,
            DATEDIFF(fecha_validez, CURDATE()) AS dias_restantes
       FROM quotes
      WHERE estado = 'enviado'
        AND fecha_validez <= DATE_ADD(CURDATE(), INTERVAL 3 DAY)
        AND (? <> 'operador' OR created_by = ?)
      ORDER BY fecha_validez ASC, id ASC
      LIMIT 100`,
    [rol, userId]
  );
  return rows.map((row) => {
    const dias = Number(row.dias_restantes);
    const vencida = dias < 0;
    const regla = vencida ? "vencida" : "por_vencer";
    const titulo = vencida
      ? `Cotización vencida: #${row.id}`
      : dias === 0
        ? `Cotización vence hoy: #${row.id}`
        : `Cotización por vencer: #${row.id}`;
    const cuerpo = vencida
      ? `La cotización de ${row.customer_nombre} venció el ${row.fecha_validez}. Revisa si requiere seguimiento.`
      : dias === 0
        ? `La cotización de ${row.customer_nombre} vence hoy.`
        : `La cotización de ${row.customer_nombre} vence en ${dias} día(s).`;
    return {
      tipo: "cotizacion" as const,
      dedupe_key: `cotizacion:${row.id}:${regla}`,
      titulo,
      cuerpo,
      // Enlace directo a la cotización concreta, no a la lista general.
      href: `/cotizaciones/${row.id}`,
    };
  });
}

function igualContenido(row: NotificationRow, deseada: AlertaDeseada) {
  return (
    row.titulo === deseada.titulo &&
    (row.cuerpo ?? null) === deseada.cuerpo &&
    (row.href ?? null) === deseada.href
  );
}

/**
 * Refresca las notificaciones del usuario a partir de las tres fuentes.
 *
 * Las filas inactivas (alerta resuelta o tipo desactivado) se eliminan: al
 * reaparecer la alerta se inserta de nuevo con `leido_at = NULL`. Las que
 * cambian de contenido también vuelven a no leídas. Las filas sin cambios no
 * se escriben, para que el SSE no emita `cambios` en cada sondeo.
 */
export async function sincronizarNotificaciones(userId: number, rol?: Rol) {
  const preferencias = await obtenerPreferencias(userId);
  let rolUsuario = rol;
  if (!rolUsuario) {
    const [usuario] = await pool.query<RowDataPacket[]>("SELECT rol FROM users WHERE id = ?", [userId]);
    rolUsuario = (usuario[0]?.rol ?? "consulta") as Rol;
  }
  const deseadas: AlertaDeseada[] = [
    ...(preferencias.stock ? await alertasStock() : []),
    ...(preferencias.aprobacion ? await alertasAprobacion() : []),
    ...(preferencias.cobro ? await alertasCobro(rolUsuario) : []),
    ...(preferencias.cotizacion ? await alertasCotizacion(userId, rolUsuario) : []),
  ];

  const [filas] = await pool.query<NotificationRow[]>(
    `SELECT id, dedupe_key, tipo, titulo, cuerpo, href, leido_at
       FROM notifications WHERE user_id = ?`,
    [userId]
  );
  const existentes = new Map(filas.map((fila) => [fila.dedupe_key, fila]));

  const resueltas = filas.filter(
    (fila) => !deseadas.some((d) => d.dedupe_key === fila.dedupe_key) || !preferencias[fila.tipo]
  );
  if (resueltas.length) {
    await pool.query(
      `DELETE FROM notifications
        WHERE user_id = ? AND id IN (${resueltas.map(() => "?").join(", ")})`,
      [userId, ...resueltas.map((fila) => fila.id)]
    );
  }

  let insertadas = 0;
  let actualizadas = 0;
  for (const deseada of deseadas) {
    const actual = existentes.get(deseada.dedupe_key);
    if (actual && preferencias[actual.tipo] && igualContenido(actual, deseada)) continue;
    const resultado = await pool.query(
      `INSERT INTO notifications
         (user_id, tipo, titulo, cuerpo, href, dedupe_key, leido_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL)
       ON DUPLICATE KEY UPDATE
         titulo = VALUES(titulo),
         cuerpo = VALUES(cuerpo),
         href = VALUES(href),
         leido_at = NULL,
         updated_at = NOW()`,
      [
        userId,
        deseada.tipo,
        deseada.titulo,
        deseada.cuerpo,
        deseada.href,
        deseada.dedupe_key,
      ]
    );
    const affected = (resultado[0] as { affectedRows?: number }).affectedRows ?? 0;
    if (affected === 1) insertadas += 1;
    else actualizadas += 1;
  }

  // Mantenimiento oportunista: el histórico se conserva 30 días como máximo.
  await pool.query(
    "DELETE FROM notifications WHERE user_id = ? AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)",
    [userId]
  );

  return { insertadas, actualizadas, resueltas: resueltas.length };
}

export async function contarNoLeidas(userId: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND leido_at IS NULL",
    [userId]
  );
  return Number(rows[0].total);
}

export async function listarNotificaciones(
  userId: number,
  opciones: ListarNotificacionesOpciones = {}
): Promise<NotificacionesSnapshot> {
  const where = ["user_id = ?"];
  const params: (string | number)[] = [userId];
  if (opciones.tipo) {
    where.push("tipo = ?");
    params.push(opciones.tipo);
  }
  if (opciones.soloNoLeidas) where.push("leido_at IS NULL");
  const limite = Math.min(Math.max(opciones.limite ?? 50, 1), 100);
  params.push(limite);

  const [rows] = await pool.query<NotificationRow[]>(
    `SELECT id, tipo, titulo, cuerpo, href, leido_at, created_at, updated_at
       FROM notifications
      WHERE ${where.join(" AND ")}
      ORDER BY (leido_at IS NULL) DESC, created_at DESC, id DESC
      LIMIT ?`,
    params
  );

  return {
    no_leidas: await contarNoLeidas(userId),
    items: rows.map((row) => ({
      id: Number(row.id),
      tipo: row.tipo,
      titulo: row.titulo,
      cuerpo: row.cuerpo ?? null,
      href: row.href ?? null,
      leido: row.leido_at !== null,
      leido_at: row.leido_at ? iso(row.leido_at) : null,
      created_at: iso(row.created_at),
      updated_at: iso(row.updated_at),
    })),
  };
}

export async function marcarLeido(userId: number, notificationId: number) {
  const [resultado] = await pool.query(
    `UPDATE notifications
        SET leido_at = COALESCE(leido_at, NOW())
      WHERE id = ? AND user_id = ?`,
    [notificationId, userId]
  );
  if ((resultado as { affectedRows?: number }).affectedRows === 0) {
    // affectedRows es 0 también cuando ya estaba leída, así que comprobamos.
    const [rows] = await pool.query<NotificationRow[]>(
      "SELECT id, leido_at FROM notifications WHERE id = ? AND user_id = ?",
      [notificationId, userId]
    );
    if (!rows[0]) throw new HttpError(404, "Notificación no encontrada");
    return { id: notificationId, leido_at: rows[0].leido_at ? iso(rows[0].leido_at) : null };
  }
  const [rows] = await pool.query<NotificationRow[]>(
    "SELECT leido_at FROM notifications WHERE id = ? AND user_id = ?",
    [notificationId, userId]
  );
  return {
    id: notificationId,
    leido_at: rows[0]?.leido_at ? iso(rows[0].leido_at) : new Date().toISOString(),
  };
}

export async function marcarTodasLeidas(userId: number) {
  const [resultado] = await pool.query(
    "UPDATE notifications SET leido_at = NOW() WHERE user_id = ? AND leido_at IS NULL",
    [userId]
  );
  return { marcadas: (resultado as { affectedRows?: number }).affectedRows ?? 0 };
}

export async function obtenerPreferencias(userId: number): Promise<Preferencias> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT tipo, activo FROM notification_preferences WHERE user_id = ?",
    [userId]
  );
  const guardadas = new Map(rows.map((row) => [row.tipo as NotificationTipo, Number(row.activo) === 1]));
  return {
    stock: guardadas.get("stock") ?? true,
    aprobacion: guardadas.get("aprobacion") ?? true,
    cobro: guardadas.get("cobro") ?? true,
    cotizacion: guardadas.get("cotizacion") ?? true,
  };
}

/** Actualiza solo los tipos enviados y vuelve a sincronizar para aplicarlos ya. */
export async function actualizarPreferencias(userId: number, tipos: Partial<Preferencias>) {
  for (const tipo of TIPOS) {
    const activo = tipos[tipo];
    if (activo === undefined) continue;
    await pool.query(
      `INSERT INTO notification_preferences (user_id, tipo, activo)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE activo = VALUES(activo)`,
      [userId, tipo, activo ? 1 : 0]
    );
  }
  await sincronizarNotificaciones(userId);
  return preferencesResponseSchema.parse(await obtenerPreferencias(userId));
}
