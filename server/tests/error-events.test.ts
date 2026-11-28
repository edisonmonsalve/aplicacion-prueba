import express from "express";
import type { RowDataPacket } from "mysql2/promise";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { pool } from "../src/config/Db.js";
import { errorHandler } from "../src/middlewares/error-handler.js";
import { errorEventsRouter } from "../src/modules/error-events/error-events.routes.js";
import {
  installProcessErrorHandlers,
  purgeOldErrorEvents,
  registrarErrorEvento,
} from "../src/modules/error-events/error-events.service.js";
import { bearer, resetDb, userWithToken } from "./helpers.js";

// El router se monta aquí porque `routes.ts` se integra aparte (archivo compartido).
const monitorApp = express();
monitorApp.use(express.json());
monitorApp.use((req, res, next) => {
  res.setHeader("X-Request-Id", req.header("x-request-id") ?? "req-prueba-0001");
  next();
});
monitorApp.use("/api/error-events", errorEventsRouter);
monitorApp.get("/boom", () => {
  throw new Error("Fallo inesperado de prueba");
});
monitorApp.use(errorHandler);

type UserWithToken = Awaited<ReturnType<typeof userWithToken>>;

async function findEvent(requestId: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, request_id, nivel, mensaje, ruta, detalle, reviewed_at
     FROM error_events WHERE request_id = ?`,
    [requestId]
  );
  return rows[0];
}

async function waitForEvent(requestId: string) {
  for (let intento = 0; intento < 20; intento += 1) {
    const row = await findEvent(requestId);
    if (row) return row;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`No se guardó el evento ${requestId}`);
}

describe("Monitorización local de errores", () => {
  let admin: UserWithToken;
  let operador: UserWithToken;

  beforeEach(async () => {
    await resetDb();
    admin = await userWithToken("admin");
    operador = await userWithToken("operador");
  });

  it("solo permite listar a los administradores", async () => {
    const sinToken = await request(monitorApp).get("/api/error-events");
    expect(sinToken.status).toBe(401);

    const noAdmin = await request(monitorApp)
      .get("/api/error-events")
      .set(bearer(operador.token));
    expect(noAdmin.status).toBe(403);

    const id = await registrarErrorEvento({
      requestId: "req-listado-01",
      nivel: "error",
      mensaje: "Fallo de prueba",
    });
    const lista = await request(monitorApp)
      .get("/api/error-events?limite=10&soloPendientes=1")
      .set(bearer(admin.token));

    expect(lista.status).toBe(200);
    expect(lista.body.total).toBe(1);
    expect(lista.body.limite).toBe(10);
    expect(lista.body.data[0]).toMatchObject({
      id,
      request_id: "req-listado-01",
      nivel: "error",
      mensaje: "Fallo de prueba",
      reviewed_at: null,
    });
  });

  it("marca un evento como revisado y avisa si no existe", async () => {
    const id = await registrarErrorEvento({
      requestId: "req-revision-01",
      nivel: "warn",
      mensaje: "Aviso de prueba",
    });

    const revisado = await request(monitorApp)
      .post(`/api/error-events/${id}/revisar`)
      .set(bearer(admin.token));
    expect(revisado.status).toBe(200);
    expect(revisado.body.message).toBe("Evento marcado como revisado");

    const guardado = await findEvent("req-revision-01");
    expect(guardado.reviewed_at).not.toBeNull();

    const pendientes = await request(monitorApp)
      .get("/api/error-events?soloPendientes=1")
      .set(bearer(admin.token));
    expect(pendientes.body.total).toBe(0);

    // Repetir la revisión no cambia el resultado; un id inexistente da 404.
    const repetido = await request(monitorApp)
      .post(`/api/error-events/${id}/revisar`)
      .set(bearer(admin.token));
    expect(repetido.status).toBe(200);

    const inexistente = await request(monitorApp)
      .post("/api/error-events/999999/revisar")
      .set(bearer(admin.token));
    expect(inexistente.status).toBe(404);
    expect(inexistente.body.message).toBe("Evento de error no encontrado");
  });

  it("no guarda contraseñas, tokens ni cookies", async () => {
    await registrarErrorEvento({
      requestId: "req-secretos-01",
      nivel: "error",
      mensaje: "Fallo con password=ClaveSuperSecreta123 y token=tokenULTRASECRETO",
      ruta: "/api/auth/login?authorization=Bearer eyJhbGciOi.secreto.firma",
      detalle: {
        password: "ClaveSuperSecreta123",
        token: "tokenULTRASECRETO",
        authorization: "Bearer eyJhbGciOi.secreto.firma",
        cookie: "sessionCookieXYZ",
        anidado: { contraseña: "OtraClaveSecreta456" },
      },
    });

    const guardado = await findEvent("req-secretos-01");
    const texto = JSON.stringify(guardado);
    expect(texto).not.toContain("ClaveSuperSecreta123");
    expect(texto).not.toContain("tokenULTRASECRETO");
    expect(texto).not.toContain("sessionCookieXYZ");
    expect(texto).not.toContain("eyJhbGciOi");
    expect(texto).not.toContain("OtraClaveSecreta456");
    expect(texto).toContain("[oculto]");
    expect(String(guardado.mensaje).length).toBeLessThanOrEqual(500);
  });

  it("registra errores 500 inesperados sin alterar la respuesta", async () => {
    const respuesta = await request(monitorApp).get("/boom").set("X-Request-Id", "req-boom-0001");
    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ message: "Error interno del servidor" });

    const guardado = await waitForEvent("req-boom-0001");
    expect(guardado.nivel).toBe("error");
    expect(guardado.mensaje).toBe("Fallo inesperado de prueba");
    expect(guardado.ruta).toBe("GET /boom");
  });

  it("depura los eventos que superan la retención", async () => {
    await pool.execute(
      `INSERT INTO error_events (request_id, nivel, mensaje, created_at)
       VALUES (?, 'error', ?, DATE_SUB(NOW(), INTERVAL 40 DAY))`,
      ["req-antigua-01", "Evento antiguo"]
    );
    await registrarErrorEvento({
      requestId: "req-reciente-01",
      nivel: "error",
      mensaje: "Evento reciente",
    });

    const borrados = await purgeOldErrorEvents();
    expect(borrados).toBe(1);
    expect(await findEvent("req-antigua-01")).toBeUndefined();
    expect(await findEvent("req-reciente-01")).toBeDefined();
  });

  it("instala los manejadores de proceso una sola vez", () => {
    const antesRejection = process.listenerCount("unhandledRejection");
    const antesException = process.listenerCount("uncaughtException");

    installProcessErrorHandlers();
    installProcessErrorHandlers();

    expect(process.listenerCount("unhandledRejection")).toBe(antesRejection + 1);
    expect(process.listenerCount("uncaughtException")).toBe(antesException + 1);
  });
});
