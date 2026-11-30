import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

interface SdkHandle {
  start: () => void;
  shutdown: () => Promise<void>;
}

let sdk: SdkHandle | undefined;

/**
 * MEJ-021: activa el exportador de trazas OTLP solo cuando `OTEL_ENABLED=1`.
 * Sin la variable no se carga ningún módulo de OpenTelemetry, así que el
 * arranque, las pruebas y el consumo de memoria quedan igual que antes.
 */
export async function startTelemetry() {
  if (env.OTEL_ENABLED !== "1") return;

  const [{ NodeSDK }, { OTLPTraceExporter }] = await Promise.all([
    import("@opentelemetry/sdk-node"),
    import("@opentelemetry/exporter-trace-otlp-http"),
  ]);

  const endpoint = env.OTEL_EXPORTER_OTLP_ENDPOINT?.replace(/\/+$/, "");
  const traceExporter = new OTLPTraceExporter(
    endpoint ? { url: `${endpoint}/v1/traces` } : undefined
  );

  sdk = new NodeSDK({
    serviceName: env.OTEL_SERVICE_NAME,
    traceExporter,
  });
  sdk.start();
  logger.info("telemetry_started", {
    service: env.OTEL_SERVICE_NAME,
    endpoint: endpoint ?? "http://localhost:4318",
  });
}

/** Vuelca las trazas pendientes y libera el exportador durante el apagado. */
export async function stopTelemetry() {
  if (!sdk) return;
  const current = sdk;
  sdk = undefined;
  await current
    .shutdown()
    .catch((err) => logger.error("telemetry_shutdown_error", { error: err }));
}
