import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

interface ProductRow {
  id: number;
  maneja_lote: number | boolean;
}

interface MovementRow {
  lote: string | null;
  fecha_vencimiento: string | null;
}

async function setup() {
  const admin = await userWithToken("admin");
  const category = await request(app)
    .post("/api/categories")
    .set(bearer(admin.token))
    .send({ nombre: "Perecederos" });
  const product = await request(app)
    .post("/api/products")
    .set(bearer(admin.token))
    .send({
      sku: "LOT-1",
      nombre: "Leche entera",
      category_id: category.body.id,
      precio: 3000,
      maneja_lote: true,
    });
  return { admin, productId: product.body.id as number };
}

const move = (token: string, body: object) =>
  request(app).post("/api/movements").set(bearer(token)).send(body);

describe("Lotes y vencimientos (MEJ-020)", () => {
  beforeEach(resetDb);
  afterAll(() => pool.end());

  it("guarda el lote y el vencimiento de una entrada y los devuelve en el historial", async () => {
    const { admin, productId } = await setup();

    const entry = await move(admin.token, {
      product_id: productId,
      tipo: "entrada",
      cantidad: 12,
      lote: "L-2026-11",
      fecha_vencimiento: "2027-06-30",
    });
    expect(entry.status).toBe(201);

    const history = await request(app)
      .get(`/api/movements?product_id=${productId}`)
      .set(bearer(admin.token));
    const row = history.body.data[0] as MovementRow;
    expect(row.lote).toBe("L-2026-11");
    expect(row.fecha_vencimiento).toBe("2027-06-30");

    // El buscador del historial también encuentra por lote.
    const byLot = await request(app)
      .get("/api/movements?q=L-2026-11")
      .set(bearer(admin.token));
    expect(byLot.body.total).toBe(1);
    expect(byLot.body.data[0].lote).toBe("L-2026-11");
  });

  it("marca el producto como perecedero y permite desactivarlo", async () => {
    const { admin, productId } = await setup();

    const list = await request(app).get("/api/products").set(bearer(admin.token));
    const product = (list.body.data as ProductRow[]).find((item) => item.id === productId);
    expect(Number(product?.maneja_lote)).toBe(1);

    const update = await request(app)
      .put(`/api/products/${productId}`)
      .set(bearer(admin.token))
      .send({ maneja_lote: false });
    expect(update.status).toBe(200);

    const after = await request(app).get("/api/products").set(bearer(admin.token));
    const updated = (after.body.data as ProductRow[]).find((item) => item.id === productId);
    expect(Number(updated?.maneja_lote)).toBe(0);
  });

  it("rechaza lote o vencimiento en una salida", async () => {
    const { admin, productId } = await setup();
    await move(admin.token, { product_id: productId, tipo: "entrada", cantidad: 5 });

    const exit = await move(admin.token, {
      product_id: productId,
      tipo: "salida",
      cantidad: 1,
      lote: "L-2026-11",
    });
    expect(exit.status).toBe(400);
    expect(exit.body.message).toBe("Solo las entradas registran lote y fecha de vencimiento");
  });
});
