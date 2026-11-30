// Solo se importan configuración y logger: nada de Express ni MariaDB. Así la
// instrumentación queda registrada antes de cargar la aplicación (MEJ-021).
import { startTelemetry, stopTelemetry } from "./telemetry.js";
import { logger } from "./utils/logger.js";

await startTelemetry();

const { app } = await import("./app.js");
const { pool } = await import("./config/Db.js");
const { env } = await import("./config/env.js");
const { installProcessErrorHandlers } = await import(
  "./modules/error-events/error-events.service.js"
);

// Captura fallos globales antes de abrir el puerto; el proceso no se detiene.
installProcessErrorHandlers();

const server = app.listen(env.PORT, () => {
  logger.info("server_started", { port: env.PORT, env: env.NODE_ENV });
});

/** Cierre ordenado: deja de aceptar peticiones, cierra MariaDB y las trazas. */
function shutdown(signal: string) {
  logger.info("server_stopping", { signal });
  server.close(() => {
    pool
      .end()
      .catch((err) => logger.error("pool_close_error", { error: err }))
      .finally(() =>
        stopTelemetry().finally(() => process.exit(0))
      );
  });
  // Si una conexión se queda abierta, no bloquear el contenedor indefinidamente.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
