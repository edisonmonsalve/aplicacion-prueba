import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import type { RowDataPacket } from "mysql2";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

async function crearFactura(adminToken: string) {
  const cat = await request(app).post("/api/categories").set(bearer(adminToken)).send({ nombre: "General" });
  const prod = await request(app)
    .post("/api/products")
    .set(bearer(adminToken))
    .send({ sku: "P-MAIL", nombre: "Producto Mail", category_id: cat.body.id, precio: 1000, costo: 400, stock_minimo: 0 });
  await pool.query("UPDATE products SET stock_actual = 10 WHERE id = ?", [prod.body.id]);

  const inv = await request(app)
    .post("/api/invoices")
    .set(bearer(adminToken))
    .send({
      tipo: "venta",
      fecha: "2026-11-28",
      contraparte: "Cliente Correo",
      items: [{ product_id: prod.body.id, cantidad: 1, precio_unitario: 1000, impuesto_pct: 0 }],
    });
  return inv.body as { id: number; numero: string };
}

describe("MEJ-011 correo de factura", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("sin SMTP_HOST guarda el correo en bandeja local con error controlado", async () => {
    const admin = await userWithToken("admin");
    const factura = await crearFactura(admin.token);

    const res = await request(app)
      .post(`/api/invoices/${factura.id}/enviar-correo`)
      .set(bearer(admin.token))
      .send({ destinatario: "cliente@correo.test" });

    expect(res.status).toBe(201);
    expect(res.body.estado).toBe("error");
    expect(res.body.destinatario).toBe("cliente@correo.test");
    expect(res.body.asunto).toContain(factura.numero);
    expect(res.body.cuerpo).toContain("Documento no fiscal");
    expect(res.body.ultimo_error).toMatch(/SMTP no configurado/i);

    // La bandeja se consulta por el servicio/router de correo si está montado;
    // validamos persistencia directa para no depender del registro de rutas externas.
    const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM email_outbox WHERE invoice_id = ?", [factura.id]);
    expect(rows).toHaveLength(1);
    expect(rows[0].estado).toBe("error");
  });

  it("rechaza destinatario inválido", async () => {
    const admin = await userWithToken("admin");
    const factura = await crearFactura(admin.token);

    const res = await request(app)
      .post(`/api/invoices/${factura.id}/enviar-correo`)
      .set(bearer(admin.token))
      .send({ destinatario: "no-es-correo" });

    expect(res.status).toBe(400);
  });
});
