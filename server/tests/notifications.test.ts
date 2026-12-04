import express from "express";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import { errorHandler } from "../src/middlewares/error-handler.js";
import { notificationsRouter } from "../src/modules/notifications/notifications.routes.js";
import { notificationListResponseSchema } from "../src/modules/notifications/notifications.schema.js";
import { listarNotificaciones } from "../src/modules/notifications/notifications.service.js";
import { addDays, today } from "../src/utils/dates.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

// Las rutas aún no están montadas en `app.ts` (otro agente registra apiMounts),
// así que el montamos aquí sobre un Express mínimo con el mismo middleware de
// errores. Al registrar el router en `/api/notificaciones`, estas pruebas siguen
// siendo válidas contra la aplicación real.
const notificacionesApp = express();
notificacionesApp.use(express.json());
notificacionesApp.use("/api/notificaciones", notificationsRouter);
notificacionesApp.use(errorHandler);

async function preparar() {
  const admin = await userWithToken("admin");
  const categoria = await request(app)
    .post("/api/categories")
    .set(bearer(admin.token))
    .send({ nombre: "General" });

  const producto = await request(app)
    .post("/api/products")
    .set(bearer(admin.token))
    .send({
      sku: "NOTI-STOCK",
      nombre: "Producto con stock bajo",
      category_id: categoria.body.id,
      precio: 100,
      stock_minimo: 5,
    });
  const productoId = producto.body.id as number;

  const party = await request(app)
    .post("/api/third-parties")
    .set(bearer(admin.token))
    .send({
      tipo: "ambos",
      tipo_documento: "NIT",
      documento: "900999111",
      nombre: "Cliente Notificaciones SAS",
      condicion_pago: "credito",
      dias_credito: 30,
    });

  const venta = await request(app)
    .post("/api/invoices")
    .set(bearer(admin.token))
    .send({
      tipo: "venta",
      fecha: addDays(today(), -45),
      contraparte: "Cliente Notificaciones SAS",
      party_id: party.body.id,
      items: [{ product_id: productoId, cantidad: 1, precio_unitario: 100, impuesto_pct: 0 }],
    });
  const ventaId = venta.body.id as number;
  await pool.query("UPDATE products SET stock_actual = 100 WHERE id = ?", [productoId]);
  await request(app)
    .post(`/api/invoices/${ventaId}/confirmar`)
    .set(bearer(admin.token));
  // La venta consumió una unidad: se fuerza el stock bajo para la notificación.
  await pool.query("UPDATE products SET stock_actual = 0 WHERE id = ?", [productoId]);

  const compra = await request(app)
    .post("/api/invoices")
    .set(bearer(admin.token))
    .send({
      tipo: "compra",
      fecha: today(),
      contraparte: "Proveedor Notificaciones SAS",
      items: [{ product_id: productoId, cantidad: 1, precio_unitario: 100, impuesto_pct: 0 }],
    });
  const compraId = compra.body.id as number;
  await pool.query(
    `INSERT INTO purchase_price_approvals (invoice_id, estado, solicitada_por)
     VALUES (?, 'pendiente', ?)`,
    [compraId, admin.id]
  );

  const cotizacion = await request(app)
    .post("/api/quotes")
    .set(bearer(admin.token))
    .send({
      customer_nombre: "Cliente Cotización",
      fecha_validez: addDays(today(), 2),
      items: [{ product_id: productoId, cantidad: 1, impuesto_pct: 0 }],
    });
  const cotizacionId = cotizacion.body.id as number;
  await request(app).post(`/api/quotes/${cotizacionId}/send`).set(bearer(admin.token));

  return { admin, productoId, compraId, ventaId, cotizacionId };
}

const listar = (token: string, query = "") =>
  request(notificacionesApp).get(`/api/notificaciones/${query ? `?${query}` : ""}`).set(bearer(token));

describe("Centro de notificaciones", () => {
  beforeEach(resetDb);
  afterAll(() => pool.end());

  it("crea notificaciones de stock, aprobación y cobro sin repetirlas", async () => {
    const { admin } = await preparar();

    const primera = await listar(admin.token);
    expect(primera.status).toBe(200);
    const tipos = primera.body.items.map((item: { tipo: string }) => item.tipo);
    expect(tipos).toContain("stock");
    expect(tipos).toContain("aprobacion");
    expect(tipos).toContain("cobro");

    const stock = primera.body.items.find((item: { tipo: string }) => item.tipo === "stock");
    expect(stock).toMatchObject({
      titulo: "Stock bajo: NOTI-STOCK",
      href: "/products?bajoStock=1&activo=1&q=NOTI-STOCK",
      leido: false,
    });

    const segunda = await listar(admin.token);
    expect(segunda.body.items).toHaveLength(primera.body.items.length);
  });

  it("respeta las preferencias y reabre una alerta resuelta como no leída", async () => {
    const { admin, productoId } = await preparar();
    await listar(admin.token);

    const desactivar = await request(notificacionesApp)
      .put("/api/notificaciones/preferencias")
      .set(bearer(admin.token))
      .send({ stock: false });
    expect(desactivar.status).toBe(200);
    expect(desactivar.body.stock).toBe(false);

    const sinStock = await listar(admin.token);
    expect(sinStock.body.items.some((item: { tipo: string }) => item.tipo === "stock")).toBe(false);

    const reactivar = await request(notificacionesApp)
      .put("/api/notificaciones/preferencias")
      .set(bearer(admin.token))
      .send({ stock: true });
    expect(reactivar.status).toBe(200);
    const conStock = await listar(admin.token);
    const reabierta = conStock.body.items.find((item: { tipo: string }) => item.tipo === "stock");
    expect(reabierta).toMatchObject({ leido: false, leido_at: null });
    expect(reabierta.titulo).toBe("Stock bajo: NOTI-STOCK");

    // La alerta desaparece al reponer el stock y vuelve a estar no leída.
    await pool.query("UPDATE products SET stock_actual = 10 WHERE id = ?", [productoId]);
    await listar(admin.token);
    await pool.query("UPDATE products SET stock_actual = 0 WHERE id = ?", [productoId]);
    const devuelta = await listar(admin.token);
    expect(devuelta.body.items.filter((item: { tipo: string }) => item.tipo === "stock")).toHaveLength(1);
    expect(devuelta.body.items.find((item: { tipo: string }) => item.tipo === "stock").leido).toBe(false);
  });

  it("alerta cotizaciones enviadas por vencer o vencidas", async () => {
    const { admin, cotizacionId } = await preparar();

    const porVencer = (await listar(admin.token)).body.items.find(
      (item: { tipo: string }) => item.tipo === "cotizacion"
    );
    expect(porVencer).toMatchObject({
      titulo: `Cotización por vencer: #${cotizacionId}`,
      href: `/cotizaciones/${cotizacionId}`,
      leido: false,
    });

    await pool.query("UPDATE quotes SET fecha_validez = ? WHERE id = ?", [
      addDays(today(), -1),
      cotizacionId,
    ]);
    const vencida = (await listar(admin.token)).body.items.find(
      (item: { tipo: string }) => item.tipo === "cotizacion"
    );
    expect(vencida.titulo).toBe(`Cotización vencida: #${cotizacionId}`);
  });

  it("marca una notificación como leída y luego todas", async () => {
    const { admin } = await preparar();
    const inicial = await listar(admin.token);
    const objetivo = inicial.body.items[0] as { id: number };

    const leida = await request(notificacionesApp)
      .post(`/api/notificaciones/${objetivo.id}/leido`)
      .set(bearer(admin.token));
    expect(leida.status).toBe(200);
    expect(leida.body.leido_at).toBeTruthy();

    const todas = await request(notificacionesApp)
      .post("/api/notificaciones/leer-todas")
      .set(bearer(admin.token));
    expect(todas.status).toBe(200);
    expect(todas.body.marcadas).toBeGreaterThan(0);

    const final = await listar(admin.token);
    expect(final.body.no_leidas).toBe(0);
  });

  it("expone el snapshot del SSE con el contrato compartido", async () => {
    const { admin } = await preparar();
    await listar(admin.token);
    // El primer evento del stream y GET / usan exactamente este snapshot.
    // No se prueba el HTTP del SSE con supertest: la petición nunca termina
    // (stream abierto) y supertest espera al `end`, por lo que el test sería
    // frágil; se valida el payload y el contrato Zod que consume el cliente.
    const snapshot = await listarNotificaciones(admin.id, { limite: 100 });
    expect(notificationListResponseSchema.safeParse(snapshot).success).toBe(true);
    expect(snapshot).toHaveProperty("no_leidas");
    expect(snapshot.items.length).toBeGreaterThan(0);
  });

  it("requiere sesión", async () => {
    const res = await listar("");
    expect(res.status).toBe(401);
  });

  it("operador no recibe cotizaciones ajenas ni cobros, sí sus cotizaciones propias", async () => {
    const { productoId, cotizacionId } = await preparar();
    const operador = await userWithToken("operador");

    // Cotización de administración: no debe generar notificación para operador.
    const ajena = await listar(operador.token);
    expect(ajena.body.items.some((item: { tipo: string; id?: number }) => item.tipo === "cobro")).toBe(false);
    expect(
      ajena.body.items.some(
        (item: { tipo: string; href?: string | null }) =>
          item.tipo === "cotizacion" && item.href === `/cotizaciones/${cotizacionId}`
      )
    ).toBe(false);

    // Operador sí puede crear/enviar su propia cotización y recibirla.
    const propia = await request(app)
      .post("/api/quotes")
      .set(bearer(operador.token))
      .send({
        customer_nombre: "Cliente propio",
        fecha_validez: addDays(today(), 2),
        items: [{ product_id: productoId, cantidad: 1, impuesto_pct: 0 }],
      });
    expect(propia.status).toBe(201);
    const enviada = await request(app)
      .post(`/api/quotes/${propia.body.id}/send`)
      .set(bearer(operador.token));
    expect(enviada.status).toBe(200);

    const snapshot = await listar(operador.token);
    expect(
      snapshot.body.items.some(
        (item: { tipo: string; href?: string | null }) =>
          item.tipo === "cotizacion" && item.href === `/cotizaciones/${propia.body.id}`
      )
    ).toBe(true);
    expect(
      snapshot.body.items.some(
        (item: { tipo: string; href?: string | null }) =>
          item.tipo === "cotizacion" && item.href === `/cotizaciones/${cotizacionId}`
      )
    ).toBe(false);
  });
});
