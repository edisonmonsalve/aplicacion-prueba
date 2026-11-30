import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

interface CategoryRow {
  nombre: string;
}

describe("Versión de la API (MEJ-017)", () => {
  beforeEach(resetDb);
  afterAll(() => pool.end());

  it("expone /api/v1/health sin autenticación", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.db.status).toBe("ok");
  });

  it("mantiene /api y /api/v1 con los mismos datos", async () => {
    const admin = await userWithToken("admin");

    const created = await request(app)
      .post("/api/v1/categories")
      .set(bearer(admin.token))
      .send({ nombre: "Versionada" });
    expect(created.status).toBe(201);

    const [canonical, versioned] = await Promise.all([
      request(app).get("/api/categories").set(bearer(admin.token)),
      request(app).get("/api/v1/categories").set(bearer(admin.token)),
    ]);

    expect(versioned.status).toBe(200);
    expect(versioned.body).toEqual(canonical.body);
    expect(
      versioned.body.some((category: CategoryRow) => category.nombre === "Versionada")
    ).toBe(true);
  });

  it("no publica versiones inexistentes", async () => {
    const res = await request(app).get("/api/v2/health");
    expect(res.status).toBe(404);
  });
});
