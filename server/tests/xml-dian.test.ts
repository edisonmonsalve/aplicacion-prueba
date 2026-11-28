import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

describe("MEJ-026 · Exportar factura en XML UBL 2.1 de la DIAN", () => {
  let admin: Awaited<ReturnType<typeof userWithToken>>;
  let consulta: Awaited<ReturnType<typeof userWithToken>>;
  let productId: number;

  beforeEach(async () => {
    await resetDb();
    admin = await userWithToken("admin");
    consulta = await userWithToken("consulta");
    const categoria = await request(app)
      .post("/api/categories")
      .set(bearer(admin.token))
      .send({ nombre: "General" });
    const producto = await request(app)
      .post("/api/products")
      .set(bearer(admin.token))
      .send({
        sku: "XML-DIAN",
        nombre: "Servicio & <consultoría>",
        category_id: categoria.body.id,
        precio: 1000,
        costo: 400,
        stock_minimo: 0,
      });
    productId = producto.body.id;
  });

  const crearFactura = async (tipo: "venta" | "compra") =>
    request(app)
      .post("/api/invoices")
      .set(bearer(admin.token))
      .send({
        tipo,
        fecha: "2026-11-28",
        contraparte: tipo === "venta" ? "Cliente & <Prueba>" : "Proveedor & <Prueba>",
        documento: "1020304050",
        email: "prueba@ejemplo.com",
        items: [{ product_id: productId, cantidad: 2, precio_unitario: 100 }],
      });

  it("genera el XML de una venta con emisor, impuestos y totales", async () => {
    const creada = await crearFactura("venta");
    expect(creada.status).toBe(201);

    const res = await request(app)
      .get(`/api/invoices/${creada.body.id}/xml-dian`)
      .set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/xml/);
    expect(res.headers["content-disposition"]).toContain("factura-FAC-");
    expect(res.text).toContain("<cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>");
    expect(res.text).toContain("<cbc:ProfileExecutionID>2</cbc:ProfileExecutionID>");
    expect(res.text).toContain("<cbc:RegistrationName>Cliente &amp; &lt;Prueba&gt;</cbc:RegistrationName>");
    expect(res.text).toContain("<cbc:Description>Servicio &amp; &lt;consultoría&gt;</cbc:Description>");
    expect(res.text).toContain("<cbc:CompanyID>1020304050</cbc:CompanyID>");
    expect(res.text).toContain("<cbc:ElectronicMail>prueba@ejemplo.com</cbc:ElectronicMail>");
    expect(res.text).not.toContain("CUFE");
    expect(res.text).toContain("<cbc:TaxableAmount currencyID=\"COP\">200.00</cbc:TaxableAmount>");
    expect(res.text).toContain("<cbc:Percent>19.00</cbc:Percent>");
    expect(res.text).toContain("<cbc:TaxAmount currencyID=\"COP\">38.00</cbc:TaxAmount>");
    expect(res.text).toContain("<cbc:PayableAmount currencyID=\"COP\">238.00</cbc:PayableAmount>");
    expect(res.text).toContain("<cbc:InvoicedQuantity unitCode=\"94\">2</cbc:InvoicedQuantity>");
  });

  it("en una compra el proveedor es el emisor y la empresa el adquiriente", async () => {
    const creada = await crearFactura("compra");
    expect(creada.status).toBe(201);

    const res = await request(app)
      .get(`/api/invoices/${creada.body.id}/xml-dian`)
      .set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.text).toContain("<cbc:RegistrationName>Proveedor &amp; &lt;Prueba&gt;</cbc:RegistrationName>");
    expect(res.text).toContain("<cbc:RegistrationName>INVENTARIO S.A.S.</cbc:RegistrationName>");
    expect(res.text).toContain("<cbc:CompanyID>901555010-2</cbc:CompanyID>");
  });

  it("permite la consulta, pero no a usuarios sin sesión", async () => {
    const creada = await crearFactura("venta");
    const url = `/api/invoices/${creada.body.id}/xml-dian`;

    expect((await request(app).get(url).set(bearer(consulta.token))).status).toBe(200);
    expect((await request(app).get(url)).status).toBe(401);
  });

  it("devuelve 404 si la factura no existe", async () => {
    const res = await request(app).get("/api/invoices/999999/xml-dian").set(bearer(admin.token));
    expect(res.status).toBe(404);
  });
});
