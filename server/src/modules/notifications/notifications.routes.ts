import { Router, type Request, type Response } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { logger } from "../../utils/logger.js";
import {
  listNotificationsQuerySchema,
  markAllReadResponseSchema,
  markReadResponseSchema,
  notificationListResponseSchema,
  notificationParamsSchema,
  preferencesResponseSchema,
  preferencesSchema,
  streamQuerySchema,
} from "./notifications.schema.js";
import {
  actualizarPreferencias,
  contarNoLeidas,
  listarNotificaciones,
  marcarLeido,
  marcarTodasLeidas,
  obtenerPreferencias,
  sincronizarNotificaciones,
  type NotificacionesSnapshot,
} from "./notifications.service.js";

/** Se monta en `/api/notificaciones`. Las rutas específicas van antes de `/:id`. */
export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

/** Huella de lo que ya recibió el navegador; evita eventos vacíos cada 5 s. */
function huella(snapshot: NotificacionesSnapshot) {
  return JSON.stringify(
    snapshot.items.map((item) => [item.id, item.leido_at, item.updated_at, item.titulo])
  );
}

function enviarEvento(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function stream(req: Request, res: Response, tipo?: "stock" | "aprobacion" | "cobro" | "cotizacion") {
  const userId = req.user!.id;
  const rol = req.user!.rol;

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();

  await sincronizarNotificaciones(userId, rol);
  const anterior = await listarNotificaciones(userId, { tipo, limite: 100 });
  enviarEvento(res, "snapshot", anterior);

  let anteriorHuella = huella(anterior);
  let enCurso = false;
  const intervalo = setInterval(() => {
    if (enCurso) return;
    enCurso = true;
    void (async () => {
      try {
        await sincronizarNotificaciones(userId, rol);
        const actual = await listarNotificaciones(userId, { tipo, limite: 100 });
        const nuevaHuella = huella(actual);
        if (nuevaHuella === anteriorHuella) {
          res.write(": keep-alive\n\n"); // comento: no cuenta como evento para el cliente
          return;
        }
        anteriorHuella = nuevaHuella;
        enviarEvento(res, "cambios", actual);
      } catch (err) {
        logger.error("notifications_stream_sync_failed", { error: err, userId });
        res.write(": error\n\n");
      } finally {
        enCurso = false;
      }
    })();
  }, 5_000);

  // El token viaja por cabecera: nunca se pone en la URL del stream.
  req.on("close", () => clearInterval(intervalo));
}

notificationsRouter.get("/", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const query = listNotificationsQuerySchema.parse(req.query);
    await sincronizarNotificaciones(userId, req.user!.rol);
    res.json(
      notificationListResponseSchema.parse(
        await listarNotificaciones(userId, {
          tipo: query.tipo,
          soloNoLeidas: query.soloNoLeidas,
          limite: query.limite,
        })
      )
    );
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get("/stream", (req, res, next) => {
  let tipo: "stock" | "aprobacion" | "cobro" | "cotizacion" | undefined;
  try {
    tipo = streamQuerySchema.parse(req.query).tipo;
  } catch (err) {
    next(err);
    return;
  }
  // Un SSE ya inició la respuesta: no se puede delegar en el middleware de
  // errores (escribiría JSON sobre la cabecera text/event-stream).
  void stream(req, res, tipo).catch((err) => {
    logger.error("notifications_stream_failed", { error: err, userId: req.user?.id });
    if (!res.writableEnded) {
      res.write('event: error\ndata: {"message":"No se pudo iniciar el flujo"}\n\n');
      res.end();
    }
  });
});

notificationsRouter.get("/preferencias", async (req, res, next) => {
  try {
    res.json(preferencesResponseSchema.parse(await obtenerPreferencias(req.user!.id)));
  } catch (err) {
    next(err);
  }
});

notificationsRouter.put("/preferencias", async (req, res, next) => {
  try {
    res.json(
      preferencesResponseSchema.parse(
        await actualizarPreferencias(req.user!.id, preferencesSchema.parse(req.body ?? {}))
      )
    );
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post("/leer-todas", async (req, res, next) => {
  try {
    res.json(markAllReadResponseSchema.parse(await marcarTodasLeidas(req.user!.id)));
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post("/:id/leido", async (req, res, next) => {
  try {
    const { id } = notificationParamsSchema.parse(req.params);
    res.json(markReadResponseSchema.parse(await marcarLeido(req.user!.id, id)));
  } catch (err) {
    next(err);
  }
});

/** Conteo ligero para quien no necesita el listado completo. */
export async function contarNotificacionesNoLeidas(userId: number) {
  return contarNoLeidas(userId);
}
