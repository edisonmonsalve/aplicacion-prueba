-- V037: agrega recordatorios de cotizaciones al centro de notificaciones (MEJ-023).
--
-- Extiende los ENUM de tipo para permitir alertas de cotizaciones vencidas o por vencer.
-- MariaDB/MySQL permite ampliar ENUM con MODIFY COLUMN preservando datos existentes.

ALTER TABLE notifications
  MODIFY COLUMN tipo ENUM('stock', 'aprobacion', 'cobro', 'cotizacion') NOT NULL;

ALTER TABLE notification_preferences
  MODIFY COLUMN tipo ENUM('stock', 'aprobacion', 'cobro', 'cotizacion') NOT NULL;
