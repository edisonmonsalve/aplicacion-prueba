# Inventario de mejoras de facturación

> Vista completa de la factura, organizada por tema. El detalle con IDs y fases está en el [checklist](CHECKLIST-MEJORAS.md) y el resumen en el [tablero](README.md).

- **Actualizado:** 2026-11-28
- **Estado:** ✅ Hecho · ◐ Parcial · ○ Pendiente · 💡 Idea nueva.

## Cómo usar este inventario

Facturación no se cierra en un solo bloque de futuro. Varias de sus mejoras comparten piezas con correo, OCR, IA y el PAC; por eso se listan aquí y se ejecutan en la fase que les corresponda.

Las ideas nuevas **no tienen ID todavía**. Reciben un ID `MEJ-…` cuando entran a una fase, de modo que el contador actual (**15 de 30 cerradas**) no cambia solo por listarlas. Las mejoras ya registradas conservan su ID.

**Ejemplo real de referencia (MEJ-013).** Las facturas electrónicas emitidas desde Siigo llegan al correo con el XML oficial ante la DIAN y su representación gráfica en PDF, a veces dentro de un ZIP. Para la aplicación el XML manda: de ahí se leen los datos para registrar la compra o el gasto; el PDF es solo apoyo visual. El ZIP se abre y se importa el XML con el importador de MEJ-009. No se validan firma digital, CUFE ni Anexo Técnico (DEC-04).

## 1. Funcionalidad

| Idea | Estado | Comentario |
| --- | --- | --- |
| Factura desde cotización | ✅ Hecho | Con control de entrega de stock |
| Importar XML de proveedores | ✅ Hecho | MEJ-009: español, `Invoice` y UBL 2.1 |
| Exportar XML DIAN | ✅ Hecho | MEJ-026: borrador para revisión |
| Correo entrante de facturas | ○ Pendiente | MEJ-013; XML suelto o ZIP con XML y PDF, reutiliza MEJ-009 |
| Envío por correo al confirmar | ○ Pendiente | MEJ-011; bandeja local y SMTP opcional (DEC-05) |
| OCR de PDF y facturas físicas | ○ Pendiente | MEJ-018 |
| Facturación electrónica con PAC | ○ Pendiente | MEJ-019; es la transmisión real |
| Plantillas de líneas repetitivas | 💡 Idea nueva | Útil para servicios fijos |
| Facturas recurrentes por periodo | 💡 Idea nueva | Mensuales o por hitos |
| Anticipos aplicados a factura | 💡 Idea nueva | Hoy no hay anticipos de clientes |
| Descarga masiva de PDF/XML | 💡 Idea nueva | Por clienta, periodo o estado |
| Múltiples monedas | 💡 Idea nueva | Hoy se asume COP |
| Notas crédito/débito desde XML | 💡 Idea nueva | Extendería MEJ-009 |

## 2. Innovación

| Idea | Estado | Comentario |
| --- | --- | --- |
| Revisión de facturas con asistente IA | 💡 Idea nueva | Relacionada con MEJ-024 y DEC-12 |
| Detección de anomalías de precio o duplicado | 💡 Idea nueva | Apoya a MEJ-003 |
| Validación de NIT/RUT con fuente externa | 💡 Idea nueva | Útil en alta de terceros y exportador |
| Extracción inteligente de adjuntos | ○ Pendiente | MEJ-018 con OCR |
| Predicción de morosidad | 💡 Idea nueva | Se apoya en cartera y aging |
| Firma digital y autorización de numeración | ○ Pendiente | MEJ-019 |
| Sugerencia automática de nota crédito | 💡 Idea nueva | A partir de devoluciones |

## 3. Automatización

| Idea | Estado | Comentario |
| --- | --- | --- |
| Cotización aprobada → borrador de factura | 💡 Idea nueva | Hoy el paso es manual |
| Envío automático al confirmar | ○ Pendiente | MEJ-011 |
| Recordatorios de vencimiento y cobro | 💡 Idea nueva | Se conecta con MEJ-023 y DEC-11 |
| Importación desde correo | ○ Pendiente | MEJ-013; abrir ZIP y elegir el XML fiscal |
| Conciliación automática de pagos | 💡 Idea nueva | Aprovecha el módulo de conciliación |
| Reglas de aprobación por monto/tipo | ◐ Parcial | MEJ-003 ya cubre variación de precios |
| Asientos contables al confirmar | ✅ Hecho | IVA, ingreso, cartera e inventario |
| Cierres de periodo | ✅ Hecho | Snapshot y cierre de ejercicio |
| Sincronización con PAC | ○ Pendiente | MEJ-019 |

## 4. Sistematización

| Idea | Estado | Comentario |
| --- | --- | --- |
| Numeración por resolución y rangos | 💡 Idea nueva | Existen campos de resolución; falta control de rango y huecos |
| Historial de estados de la factura | 💡 Idea nueva | La auditoría existe; falta verla en pantalla |
| Parámetros de impuestos y retenciones | 💡 Idea nueva | Hoy hay porcentajes por línea; faltan reglas centralizadas |
| Validación de compra centralizada | ✅ Hecho | MEJ-003 y MEJ-009 comparten servicio |
| Series y prefijos por tipo de documento | 💡 Idea nueva | Orden y trazabilidad |
| Contrato OpenAPI y documentación | ✅ Hecho | Se regenera con cada cambio |

## 5. UI

| Idea | Estado | Comentario |
| --- | --- | --- |
| Panel de validación de compra | ✅ Hecho | En el detalle de factura |
| Impresión dedicada | ✅ Hecho | Ruta propia |
| Lista con filtros guardados y columnas configurables | 💡 Idea nueva | Ahorra trabajo en cartera larga |
| Asistente de creación por pasos | 💡 Idea nueva | Especialmente para compras importadas |
| Acciones masivas: confirmar, anular, exportar | 💡 Idea nueva | Con confirmación explícita |
| Visor de adjuntos XML/PDF en el detalle | 💡 Idea nueva | El XML se guarda; conviene poder verlo |
| Accesibilidad automatizada | ✅ Hecho | MEJ-002 |
| Regresión visual | ○ Pendiente | MEJ-012 |

## 6. UX

| Idea | Estado | Comentario |
| --- | --- | --- |
| Mensajes claros en español | ◐ Parcial | Ya se usa español; falta uniformidad |
| Autoguardado del borrador | 💡 Idea nueva | Evita perder líneas capturadas |
| Atajos de teclado | 💡 Idea nueva | Confirmar, guardar, buscar |
| Confirmación antes de anular | ✅ Hecho | Contrapartida y confirmación |
| Estados vacíos y de carga | 💡 Idea nueva | Mensajes accionables, no pantallas mudas |
| Avisos de aprobación pendiente | ◐ Parcial | MEJ-004 y MEJ-023 |
| Guía breve en el exportador XML | 💡 Idea nueva | Explicar que es borrador, no transmitido |

## 7. Lógica

| Idea | Estado | Comentario |
| --- | --- | --- |
| Factura confirmada no se edita ni se borra | ✅ Hecho | Se anula con contrapartida |
| Anular exige revertir pagos | ✅ Hecho | Regla de cartera |
| Límites de notas crédito/débito | ✅ Hecho | No superar total ni cantidad |
| Retenciones por regla parametrizada | 💡 Idea nueva | Hoy se capturan; faltan reglas automáticas |
| Redondeo único de monetarios | ✅ Hecho | `roundMoney` |
| Validación de total declarado en XML | ✅ Hecho | Importador MEJ-009 |
| Reglas de stock y costo por tipo | ✅ Hecho | Con promedio ponderado |
| Duplicados por proveedor y documento | ◐ Parcial | Cubierto en importación; falta en captura manual |

## 8. Legal

| Idea | Estado | Comentario |
| --- | --- | --- |
| Facturación electrónica DIAN | ○ Pendiente | MEJ-019, con PAC y ambiente de habilitación |
| CUFE, firma y Anexo Técnico | ○ Pendiente | MEJ-019; MEJ-026 solo prepara el XML; la importación (MEJ-009/013) no valida estos datos |
| Resolución, rango y autorización | 💡 Idea nueva | Se conecta con sistematización |
| Conservación y auditoría documental | ◐ Parcial | Existe auditoría; falta política de retención |
| Validación de RUT/NIT | 💡 Idea nueva | Apoya al emisor y al adquiriente |
| Retenciones y declaración | 💡 Idea nueva | Reglas para retefuente, reteIVA y reteICA |
| Datos de empresa y terceros | ✅ Hecho | Configuración de empresa y terceros |
| Documentos equivalentes | 💡 Idea nueva | Recibo o tiquete, según el caso |

## Orden sugerido

| Momento | Mejoras |
| --- | --- |
| Próximo (Fase C) | Correo entrante, envío por correo, OCR, resolución y rangos, acciones masivas, mensajes uniformes |
| Después (Fase D) | PAC, asistente IA, reglas de retención, plantillas y anticipos |
| Futuro (Fase E · Facturación avanzada) | Recurrentes, multi-moneda, predicción de morosidad, documentos equivalentes |

## Enlaces

- [Checklist de mejoras](CHECKLIST-MEJORAS.md)
- [Tablero](README.md)
- [Apuntes contables y financieros](../APUNTES-CONTABILIDAD-FINANZAS.md)
- [Contrato OpenAPI](../api/openapi.json)
