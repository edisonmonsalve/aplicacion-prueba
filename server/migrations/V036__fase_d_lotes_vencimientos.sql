-- V036: modelo de lotes y vencimientos (MEJ-020 / DEC-07).
--
-- DEC-07: se prepara el modelo ahora y la pantalla completa se activa después.
-- El catálogo marca qué productos manejan lote y cada entrada puede registrar
-- el lote y su fecha de vencimiento. No se cambia el stock ni el costo: solo se
-- añade la trazabilidad necesaria para cuando existan productos perecederos.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS maneja_lote TINYINT(1) NOT NULL DEFAULT 0 AFTER stock_minimo;

ALTER TABLE stock_movements
  ADD COLUMN IF NOT EXISTS lote VARCHAR(80) NULL AFTER motivo,
  ADD COLUMN IF NOT EXISTS fecha_vencimiento DATE NULL AFTER lote;

-- Consultas de "por vencer" sobre las entradas registradas.
CREATE INDEX IF NOT EXISTS idx_movements_vencimiento
  ON stock_movements (fecha_vencimiento);
