import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import type { RowDataPacket } from "mysql2";
import zlib from "node:zlib";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

function b64(buf: Buffer | string) {
  return Buffer.isBuffer(buf) ? buf.toString("base64") : Buffer.from(buf, "utf8").toString("base64");
}

function makeStoredZip(files: Array<{ name: string; content: Buffer }>) {
  // ZIP mínimo con compresión store (method 0), suficiente para el lector.
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, "utf8");
    const data = f.content;
    const crc = zlib.crc32(data) >>> 0;
    const local = Buffer.alloc(30 + name.length + data.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8); // store
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    name.copy(local, 30);
    data.copy(local, 30 + name.length);
    localParts.push(local);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);
    centralParts.push(central);
    offset += local.length;
  }
  const cdOffset = offset;
  const cd = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(cdOffset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, cd, eocd]);
}

const xmlFactura = (sku = "P-CORREO") => `<?xml version="1.0" encoding="UTF-8"?>
<factura>
  <proveedor>Proveedor Correo</proveedor>
  <documento>900111222</documento>
  <fecha>2026-11-28</fecha>
  <numero>FE-CORREO-1</numero>
  <items>
    <item><sku>${sku}</sku><cantidad>1</cantidad><precio_unitario>100000.00</precio_unitario><impuesto_pct>0</impuesto_pct></item>
  </items>
  <total>100000.00</total>
</factura>`;

async function crearProducto(adminToken: string, sku = "P-CORREO") {
  const cat = await request(app).post("/api/categories").set(bearer(adminToken)).send({ nombre: `Cat ${sku}` });
  await request(app)
    .post("/api/products")
    .set(bearer(adminToken))
    .send({ sku, nombre: `Producto ${sku}`, category_id: cat.body.id, precio: 150000, costo: 80000, stock_minimo: 0 });
}

describe("MEJ-013 correo entrante", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("importa XML suelto y registra remitente en notas", async () => {
    const admin = await userWithToken("admin");
    await crearProducto(admin.token);

    const res = await request(app)
      .post("/api/correo-entrante/importar")
      .set(bearer(admin.token))
      .send({
        remitente: "proveedor@correo.test",
        asunto: "Factura",
        nombre_archivo: "factura.xml",
        contenido_base64: b64(xmlFactura()),
      });

    expect(res.status).toBe(201);
    expect(res.body.invoice_id).toBeTruthy();
    expect(res.body.numero).toMatch(/^COM-/);

    const [inv] = await pool.query<RowDataPacket[]>("SELECT notas FROM invoices WHERE id = ?", [res.body.invoice_id]);
    expect(String(inv[0].notas)).toContain("Correo de: proveedor@correo.test");
    expect(String(inv[0].notas)).toContain("Archivo: factura.xml");

    const [inbound] = await pool.query<RowDataPacket[]>("SELECT * FROM email_inbound WHERE invoice_id = ?", [res.body.invoice_id]);
    expect(inbound[0].estado).toBe("procesado");
    expect(inbound[0].tipo).toBe("xml");
  });

  it("importa ZIP con XML y PDF y guarda PDF como adjunto de apoyo", async () => {
    const admin = await userWithToken("admin");
    await crearProducto(admin.token, "P-ZIP");
    const zip = makeStoredZip([
      { name: "factura.xml", content: Buffer.from(xmlFactura("P-ZIP"), "utf8") },
      { name: "representacion.pdf", content: Buffer.from("%PDF-1.4\n%test", "utf8") },
    ]);

    const res = await request(app)
      .post("/api/correo-entrante/importar")
      .set(bearer(admin.token))
      .send({
        remitente: "zip@correo.test",
        asunto: "ZIP",
        nombre_archivo: "factura.zip",
        contenido_base64: b64(zip),
      });

    expect(res.status).toBe(201);
    expect(
      res.body.adjuntos.some((a: { mime: string }) => a.mime === "application/xml")
    ).toBe(true);
    expect(
      res.body.adjuntos.some((a: { mime: string }) => a.mime === "application/pdf")
    ).toBe(true);
  });

  it("rechaza PDF suelto con mensaje claro", async () => {
    const admin = await userWithToken("admin");
    const res = await request(app)
      .post("/api/correo-entrante/importar")
      .set(bearer(admin.token))
      .send({
        remitente: "pdf@correo.test",
        asunto: "Solo pdf",
        nombre_archivo: "factura.pdf",
        contenido_base64: b64(Buffer.from("%PDF-1.4\n%solo", "utf8")),
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/PDF/);
    expect(res.body.message).toMatch(/MEJ-018/);

    const [inbound] = await pool.query<RowDataPacket[]>("SELECT * FROM email_inbound ORDER BY id DESC LIMIT 1");
    expect(inbound[0].estado).toBe("rechazado");
  });

  it("importa .eml con adjunto XML", async () => {
    const admin = await userWithToken("admin");
    await crearProducto(admin.token, "P-EML");
    const boundary = "BOUNDARY123";
    const eml = [
      "From: proveedor@correo.test",
      "To: compras@app.test",
      "Subject: Factura",
      "MIME-Version: 1.0",
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      "",
      `--${boundary}`,
      "Content-Type: text/plain; charset=utf-8",
      "",
      "Adjunto factura",
      `--${boundary}`,
      "Content-Type: application/xml; name=\"factura.xml\"",
      "Content-Disposition: attachment; filename=\"factura.xml\"",
      "Content-Transfer-Encoding: base64",
      "",
      b64(xmlFactura("P-EML")),
      `--${boundary}--`,
      "",
    ].join("\r\n");

    const res = await request(app)
      .post("/api/correo-entrante/importar")
      .set(bearer(admin.token))
      .send({
        remitente: "proveedor@correo.test",
        asunto: "EML",
        nombre_archivo: "correo.eml",
        contenido_base64: b64(eml),
      });

    expect(res.status).toBe(201);
    expect(res.body.invoice_id).toBeTruthy();
  });
});
