import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import { PASSWORD, createUser, resetDb, userWithToken, bearer } from "./helpers.js";

/** Las versiones de Supertest tipan `set-cookie` como string o como arreglo. */
function cookiesDe(header: unknown): string[] {
  if (Array.isArray(header)) return header.filter((item): item is string => typeof item === "string");
  return typeof header === "string" ? [header] : [];
}

function valorCookie(cookies: string[], nombre: string): string | undefined {
  const raw = cookies.find((cookie) => cookie.startsWith(`${nombre}=`));
  return raw?.split(";")[0]?.slice(nombre.length + 1);
}

describe("MEJ-014: sesión HttpOnly y CSRF", () => {
  beforeEach(resetDb);
  afterAll(() => pool.end());

  it("el login entrega access token, cookie HttpOnly y token CSRF", async () => {
    const { email } = await createUser("admin");
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password: PASSWORD })
      .expect(200);

    expect(res.body.token).toBeTypeOf("string");
    expect(res.body.csrfToken).toBeTypeOf("string");
    const cookies = cookiesDe(res.headers["set-cookie"]);
    expect(cookies.some((cookie) => cookie.startsWith("signal_refresh="))).toBe(true);
    expect(cookies.find((cookie) => cookie.startsWith("signal_refresh="))).toContain("HttpOnly");
    expect(valorCookie(cookies, "signal_csrf")).toBe(res.body.csrfToken);
  });

  it("rechaza una mutación del navegador sin cabecera CSRF", async () => {
    const { email } = await createUser("operador");
    const agente = request.agent(app);
    const login = await agente
      .post("/api/auth/login")
      .send({ email, password: PASSWORD })
      .expect(200);

    await agente
      .put("/api/auth/password")
      .send({ currentPassword: "incorrecta", newPassword: "NuevaClave123" })
      .expect(403);

    // Con la cabecera CSRF correcta ya pasa la barrera de CSRF y llega al
    // middleware de autenticación; la contraseña actual es incorrecta (400).
    await agente
      .put("/api/auth/password")
      .set("Authorization", `Bearer ${login.body.token}`)
      .set("X-CSRF-Token", login.body.csrfToken)
      .send({ currentPassword: "incorrecta", newPassword: "NuevaClave123" })
      .expect(400);
  });

  it("renueva la sesión usando solo la cookie HttpOnly", async () => {
    const { email } = await createUser("contador");
    const agente = request.agent(app);
    const login = await agente
      .post("/api/auth/login")
      .send({ email, password: PASSWORD })
      .expect(200);

    const renovada = await agente
      .post("/api/auth/refresh")
      .set("X-CSRF-Token", login.body.csrfToken)
      .send({})
      .expect(200);
    expect(renovada.body.token).toBeTypeOf("string");
    expect(renovada.body.csrfToken).not.toBe(login.body.csrfToken);
  });

  it("el logout borra las cookies de sesión", async () => {
    const { email } = await createUser("consulta");
    const agente = request.agent(app);
    const login = await agente
      .post("/api/auth/login")
      .send({ email, password: PASSWORD })
      .expect(200);

    const salida = await agente
      .post("/api/auth/logout")
      .set("X-CSRF-Token", login.body.csrfToken)
      .send({})
      .expect(204);
    const cookies = cookiesDe(salida.headers["set-cookie"]);
    expect(cookies.some((cookie) => cookie.startsWith("signal_refresh=;"))).toBe(true);
  });

  it("mantiene compatibilidad con clientes que solo usan Bearer", async () => {
    const { token } = await userWithToken("admin");
    const res = await request(app).get("/api/users").set(bearer(token)).expect(200);
    expect(res.body).toBeDefined();
  });
});
