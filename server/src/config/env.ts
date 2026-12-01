import "dotenv/config";
import { z } from "zod";

// Valores de ejemplo que nunca deben llegar a un entorno real.
const PLACEHOLDER_SECRET = /cambia|cambiar|secreto-solo-para|demo1234/i;

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DB_HOST: z.string().min(1, "DB_HOST es obligatorio"),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1, "DB_USER es obligatorio"),
  DB_PASSWORD: z.string().default(""),
  DB_NAME: z.string().min(1, "DB_NAME es obligatorio"),
  /** 1 = conexión TLS a MariaDB/MySQL (necesario en Aiven y otros gestionados). */
  DB_SSL: z.enum(["0", "1"]).default("0"),
  /** 0 = no verificar el certificado del servidor (solo staging/desarrollo). */
  DB_SSL_REJECT_UNAUTHORIZED: z.enum(["0", "1"]).default("1"),
  /** Certificado CA en base64 (opcional; si se omite y DB_SSL=1, se usa el del sistema). */
  DB_SSL_CA: z.string().optional(),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET debe tener al menos 32 caracteres")
    .refine((value) => !PLACEHOLDER_SECRET.test(value), {
      message: "JWT_SECRET no puede ser un valor de ejemplo; genera uno aleatorio",
    }),
  /** Orígenes permitidos para CORS, separados por coma. Vacío = sin CORS. */
  CORS_ORIGINS: z
    .string()
    .default("")
    .refine((value) => !value.split(",").map((item) => item.trim()).includes("*"), {
      message: "CORS_ORIGINS no admite '*': enumera los orígenes permitidos",
    }),
  /** 1 = confiar en el proxy de delante para obtener la IP real. */
  TRUST_PROXY: z.enum(["0", "1"]).default("0"),
  /** 1 = desactivar el límite de intentos (solo pruebas locales). */
  RATE_LIMIT_DISABLED: z.enum(["0", "1"]).default("0"),
  /** 1 = exponer /api/docs y /api/openapi.json. Por defecto solo fuera de producción. */
  API_DOCS_ENABLED: z.preprocess(
    (value) => value ?? (process.env.NODE_ENV === "production" ? "0" : "1"),
    z.enum(["0", "1"])
  ),
  /** Minutos que dura un token de acceso. */
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  /** Días que dura un refresh token. */
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  /** Intentos fallidos antes de bloquear temporalmente la cuenta. */
  MAX_LOGIN_ATTEMPTS: z.coerce.number().int().min(3).max(20).default(5),
  /** Minutos de bloqueo tras superar los intentos. */
  LOCKOUT_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  /** Nivel mínimo de log: debug, info, warn, error o silent. */
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "silent"]).optional(),

  // Correo de Fase C. Sin SMTP_HOST los mensajes quedan en la bandeja local.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().min(1).default("no-responder@localhost"),
  SMTP_SECURE: z.enum(["0", "1"]).default("0"),
  /** Días que se conservan los eventos de error antes de depurarlos. */
  ERROR_RETENTION_DAYS: z.coerce.number().int().min(1).max(365).default(30),

  // MEJ-021. Prometheus puede recolectar `/api/metrics/prometheus` con este
  // token en lugar de un JWT de administrador. Debe ser largo y aleatorio.
  METRICS_TOKEN: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().min(16).optional()
  ),
  /** 1 = activa el exportador OTLP de trazas (OpenTelemetry). */
  OTEL_ENABLED: z.enum(["0", "1"]).default("0"),
  OTEL_SERVICE_NAME: z.string().min(1).default("signal-api"),
  /** Endpoint base OTLP HTTP; el exportador añade `/v1/traces`. */
  OTEL_EXPORTER_OTLP_ENDPOINT: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().url().optional()
  ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  console.error(`Configuración de entorno inválida:\n${details}`);
  process.exit(1);
}

export const env = parsed.data;
