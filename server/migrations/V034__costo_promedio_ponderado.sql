-- V034: costo promedio ponderado (MEJ-008).
--
-- DEC-01: el promedio convive con `products.costo`. Este último sigue siendo el
-- costo de referencia que edita el administrador; el promedio es calculado.
-- DEC-02: se aplica desde esta migración en adelante. El valor inicial es el
-- costo de referencia actual y NO se recalculan cifras históricas: el COGS ya
-- asentado vive en `transaction_allocations` y debe permanecer intacto.
--
-- El promedio se actualiza en `registerMovement` dentro de la misma transacción
-- del movimiento, con la fila del producto bloqueada (`FOR UPDATE`).

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS costo_promedio DECIMAL(18,2) NOT NULL DEFAULT 0 AFTER costo;

-- Referencia inicial: el costo actual del producto.
UPDATE products SET costo_promedio = costo WHERE costo_promedio = 0;

-- Si la referencia está en 0 pero hay entradas con costo conocido, se usa el
-- promedio de esas entradas (mismo criterio que V008 usó para el backfill).
UPDATE products p
SET costo_promedio = (
  SELECT ROUND(SUM(sm.costo_unitario * sm.cantidad) / NULLIF(SUM(sm.cantidad), 0), 2)
  FROM stock_movements sm
  WHERE sm.product_id = p.id AND sm.tipo = 'entrada' AND sm.costo_unitario IS NOT NULL
)
WHERE p.costo_promedio = 0
  AND EXISTS (
    SELECT 1 FROM stock_movements sm
    WHERE sm.product_id = p.id AND sm.tipo = 'entrada' AND sm.costo_unitario IS NOT NULL
  );
