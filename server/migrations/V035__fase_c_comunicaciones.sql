-- V035: base compartida de Fase C (MEJ-011, MEJ-013, MEJ-015, MEJ-016 y MEJ-023).
--
-- DEC-05: el correo funciona sin servicios externos. Los mensajes se guardan en
-- `email_outbox` y el transporte SMTP es opcional. El correo entrante se registra
-- en `email_inbound` antes de reutilizar el importador de MEJ-009.
-- DEC-09: los errores se guardan en local, sin secretos, con retención de 30 días.
-- DEC-11: las notificaciones se guardan por usuario y tipo para servir SSE y sondeo.
--
-- Tablas nuevas, sin tocar migraciones aplicadas. No se usan claves foráneas hacia
-- facturas para no impedir su anulación ni limpieza; los identificadores se
-- conservan como referencia auditable.

CREATE TABLE IF NOT EXISTS email_outbox (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id BIGINT UNSIGNED NULL,
  destinatario VARCHAR(255) NOT NULL,
  asunto VARCHAR(300) NOT NULL,
  cuerpo MEDIUMTEXT NOT NULL,
  estado ENUM('pendiente', 'enviado', 'error') NOT NULL DEFAULT 'pendiente',
  intentos INT UNSIGNED NOT NULL DEFAULT 0,
  ultimo_error VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL,
  KEY idx_email_outbox_estado (estado),
  KEY idx_email_outbox_invoice (invoice_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_inbound (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  remitente VARCHAR(255) NOT NULL,
  asunto VARCHAR(300) NULL,
  nombre_archivo VARCHAR(255) NULL,
  tipo ENUM('xml', 'zip', 'pdf', 'correo') NOT NULL,
  estado ENUM('procesado', 'rechazado') NOT NULL,
  invoice_id BIGINT UNSIGNED NULL,
  detalle VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_email_inbound_estado (estado),
  KEY idx_email_inbound_invoice (invoice_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS error_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id VARCHAR(64) NULL,
  nivel VARCHAR(16) NOT NULL,
  mensaje VARCHAR(500) NOT NULL,
  ruta VARCHAR(300) NULL,
  detalle MEDIUMTEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  KEY idx_error_events_created (created_at),
  KEY idx_error_events_review (reviewed_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rate_limit_counters (
  bucket VARCHAR(191) NOT NULL PRIMARY KEY,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  reset_at BIGINT UNSIGNED NOT NULL,
  KEY idx_rate_limit_reset (reset_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('stock', 'aprobacion', 'cobro') NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  cuerpo VARCHAR(500) NULL,
  href VARCHAR(300) NULL,
  dedupe_key VARCHAR(191) NOT NULL,
  leido_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_notifications_dedupe (user_id, dedupe_key),
  KEY idx_notifications_usuario (user_id, leido_at, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('stock', 'aprobacion', 'cobro') NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, tipo)
) ENGINE=InnoDB;
