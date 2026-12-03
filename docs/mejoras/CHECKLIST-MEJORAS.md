# Checklist de mejoras

> Seguimiento simple por ID. Para una vista resumida, usa el [tablero](README.md).

- **Actualizado:** 2026-11-30
- **Base:** `main` (`ce86240`) · Fase D fusionada en #56 · 5 mejoras condicionadas

**Estado:** ✅ Hecho · ○ Pendiente.

## Principio de mejora continua

- Una mejora funcional se entrega completa: se puede usar desde la aplicación, no solo desde la API.
- Las configuraciones se reconocen como tal y quedan documentadas con su efecto.
- Antes de cerrar una mejora se revisa a qué otras partes afecta y si comparte piezas con otra mejora.
- Si una mejora destapa una parte incompleta, se cierra dentro de la misma fase.
- El [inventario de facturación](FACTURACION.md) lista las ideas por tema; las ideas nuevas esperan a entrar en una fase para recibir ID.

## Resumen

| Fase | Total | Hechas | Pendientes |
| --- | ---: | ---: | ---: |
| Base entregada | 4 | 4 | 0 |
| A · Orden | 7 | 7 | 0 |
| B · Inventario | 4 | 4 | 0 |
| C · Comunicaciones | 7 | 7 | 0 |
| D · Condicionados | 8 | 3 | 5 |
| **Total** | **30** | **25** | **5** |

## Base entregada

| ID | Entregable | Estado | Registro |
| --- | --- | :---: | --- |
| BASE-01 | Sesión y autenticación: refresh tokens, bloqueo, política de contraseñas y auditoría | ✅ Hecho | `16bb22d` |
| BASE-02 | Operación: logs JSON, métricas, health y `migrate:status` | ✅ Hecho | `16bb22d` |
| BASE-03 | CI/CD: cobertura, E2E, gitleaks, dependency-review y smoke de producción | ✅ Hecho | `16bb22d`, `97dea4c` |
| BASE-04 | Documentación y contrato OpenAPI | ✅ Hecho | `16bb22d` |

## Fase A · Orden

> Fase validada el 2026-11-26 y publicada en el PR **#53**. Cerrada el 2026-11-28 con MEJ-001:
> Dependency graph activo y `dependency-review` bloqueante (`DEPENDENCY_GRAPH_ENABLED=true`).

| ID | Mejora | Estado | Siguiente paso | Decisión | Registro |
| --- | --- | :---: | --- | --- | --- |
| MEJ-001 | Dependency graph estricto | ✅ Hecho | — | DEC-10 | PR #53 |
| MEJ-002 | Accesibilidad automatizada | ✅ Hecho | — | — | PR #53 |
| MEJ-004 | Aviso de stock in-app | ✅ Hecho | — | — | PR #53 |
| MEJ-007 | Backups y restauración | ✅ Hecho | — | — | PR #53 |
| MEJ-003 | Control de precios de compra | ✅ Hecho | — | DEC-03 | PR #53 |
| MEJ-005 | Visibilidad de API docs | ✅ Hecho | — | DEC-08 | PR #53 |
| MEJ-006 | Usuario dedicado de MariaDB | ✅ Hecho | — | — | PR #53 |

## Fase B · Inventario

| ID | Mejora | Estado | Siguiente paso | Decisión | Registro |
| --- | --- | :---: | --- | --- | --- |
| MEJ-008 | Promedio ponderado | ✅ Hecho | — | DEC-01, DEC-02 | `feat/fase-b-inventario` |
| MEJ-009 | Importación XML de proveedores | ✅ Hecho | — | DEC-04 | `feat/fase-b-inventario` (API, pantalla y E2E; español, Invoice y UBL 2.1) |
| MEJ-010 | Pruebas de carga con k6 | ✅ Hecho | — | — | `scripts/k6/` |
| MEJ-026 | Exportar factura en XML DIAN | ✅ Hecho | — | MEJ-019 | `feat/fase-b-inventario` (endpoint y descarga en el detalle) |

### Formatos admitidos por el importador

| Formato | Identificación del proveedor | Impuesto |
| --- | --- | --- |
| Etiquetas en español (`factura`, `proveedor`, `item`) | `razon_social` o `proveedor` | `impuesto_pct` por línea, opcional |
| `Invoice` / `LineItems` | `Supplier/Name` y `TaxId` | `TaxRate` por línea, opcional |
| UBL 2.1 de la DIAN | `AccountingSupplierParty/RegistrationName` y `CompanyID` | `TaxTotal/Percent`, global |

- El producto se resuelve por SKU o por descripción exacta; si hay ambigüedad, el XML debe usar el SKU.
- Las cantidades deben ser enteras positivas porque alimentan movimientos de stock.
- La factura toma el consecutivo de la aplicación; el número del XML se guarda en las notas.
- El piloto no emite ni valida firma digital, CUFE ni el Anexo Técnico; eso corresponde a MEJ-019.

### Alcance del exportador XML DIAN

- `GET /api/invoices/{id}/xml-dian` devuelve UBL 2.1 con emisor, adquiriente, impuestos por tasa y totales.
- En ventas emite la empresa configurada; en compras emite el proveedor y la empresa aparece como adquiriente.
- Usa el consecutivo de la aplicación, `ProfileExecutionID=2` (pruebas) y el total neto como `PayableAmount`.
- No incluye CUFE, firma, rango de autorización ni validación del Anexo Técnico: para transmitir se necesita un PAC (MEJ-019).
- Botón «Exportar XML DIAN» en el detalle, disponible para los cuatro roles.

## Fase C · Comunicaciones

> Registrada el 2026-11-28. Se ejecuta en un PR desde `main`, en la rama `feat/fase-c-comunicaciones`.
> Sin dependencias nuevas de ejecución ni servicios externos.

| ID | Mejora | Estado | Siguiente paso | Decisión | Registro |
| --- | --- | :---: | --- | --- | --- |
| MEJ-011 | Envío por correo (no fiscal) | ✅ Hecho | Bandeja local, vista previa, reintento y SMTP opcional | DEC-05 | PR #55 |
| MEJ-012 | Regresión visual | ✅ Hecho | Tres capturas estables en Playwright | — | PR #55 |
| MEJ-014 | Cookie `HttpOnly` + CSRF | ✅ Hecho | Refresco en cookie y cabecera en mutaciones | — | PR #55 |
| MEJ-015 | Monitorización de errores | ✅ Hecho | Eventos en base, sin secretos y solo para administrador | DEC-09 | PR #55 |
| MEJ-016 | Límite compartido de peticiones | ✅ Hecho | Contador en MariaDB; mismas cabeceras y respuestas | — | PR #55 |
| MEJ-013 | Correo entrante de facturas | ✅ Hecho | XML suelto, ZIP con XML y PDF, y archivos .eml | DEC-04, DEC-05 | PR #55 |
| MEJ-023 | Centro de notificaciones | ✅ Hecho | SSE, sondeo de respaldo y preferencias por tipo; incluye recordatorios de cotizaciones, contadores, drawer móvil, enlaces específicos, panel fijo y footer “Avisarme de”; ver [MEJ-023-NOTIFICACIONES.md](MEJ-023-NOTIFICACIONES.md) | DEC-11 | PR #55 + actual |

> **Fase C cerrada:** 7 de 7 mejoras. MEJ-012 cubre login, importación desde correo y bandeja con
> capturas estables; las imágenes se renuevan con `npx playwright test e2e/visual.spec.ts --update-snapshots`.

### Criterio de aceptación y orden

- **DEC-05 ratificada:** sin proveedor externo. Modo local con bandeja de salida y vista previa; transporte SMTP opcional por variables de entorno.
- **DEC-09 ratificada:** errores en tabla local, sin secretos, con panel solo para administrador y retención de 30 días.
- **DEC-11 ratificada:** notificaciones con Server-Sent Events y sondeo de respaldo cada 30 segundos, agrupadas por tipo.
- **Orden:** base y migración → MEJ-014 → estabilidad (MEJ-015, MEJ-016, MEJ-012) → comunicaciones (MEJ-011, MEJ-013, MEJ-023) → cierre con OpenAPI, contrato y pruebas.
- **MEJ-014:** el refresco vive en cookie `HttpOnly`; las peticiones que cambian datos exigen CSRF; compatibilidad temporal con `Authorization`.
- **MEJ-011:** envío desde el detalle de factura; sin SMTP el mensaje queda en la bandeja y se puede reintentar.
- **MEJ-013:** el correo puede traer el XML suelto, o un ZIP con XML y PDF. Se toma el **XML como documento fiscal** y el PDF solo como representación gráfica; se abre el ZIP, se elige el XML y se convierte en borrador con el importador de MEJ-009. El remitente y el nombre del archivo quedan en notas. El PDF se guarda como adjunto de apoyo, nunca como fuente de los datos. No se valida firma digital, CUFE ni Anexo Técnico (DEC-04). Referencia real: el flujo de facturas electrónicas enviadas desde Siigo e importadas como compra o gasto desde XML o ZIP.
- **MEJ-023:** campana con aprobaciones, stock, cobros y cotizaciones; se puede marcar como leído y elegir los tipos que se muestran. Las cotizaciones enviadas avisan cuando vencen en los próximos tres días o ya vencieron. Cada pestaña muestra sus pendientes; en móvil el panel se abre como drawer. Panel fijo con lista scrolleable y footer “Avisarme de” fijo abajo en todas las pestañas; pestañas uniformes con Flex/`gap`/`padding`; glass `.ui-glass-panel`. Cada notificación enlaza al registro concreto (`producto`, `factura`, `cotización`). Ver [MEJ-023-NOTIFICACIONES.md](MEJ-023-NOTIFICACIONES.md).

## Fase D · Condicionados

| ID | Mejora | Estado | Siguiente paso | Decisión | Registro |
| --- | --- | :---: | --- | --- | --- |
| MEJ-017 | API `/v1` | ✅ Hecho | Alias `/api/v1` con `/api` como compatibilidad | DEC-06 | PR #56 |
| MEJ-020 | Vencimientos de producto/lotes | ✅ Hecho | Captura en entradas e historial; alertas por lote después | DEC-07 | PR #56 + este PR |
| MEJ-021 | Prometheus y trazas | ✅ Hecho | Texto Prometheus y OTel OTLP opt-in | — | PR #56 |
| MEJ-022 | Preview público por PR | ○ Pendiente | Vercel elegido; falta crear el proyecto y la API staging | DEC-14 | — |
| MEJ-018 | OCR para PDF/físicas | ○ Pendiente | Medir volumen sin XML | — | — |
| MEJ-019 | Facturación electrónica vía PAC | ○ Pendiente | Seleccionar PAC | — | — |
| MEJ-024 | Asistente IA en la aplicación | ○ Pendiente | Definir caso de uso, proveedor y privacidad | DEC-12 | — |
| MEJ-025 | Onboarding/welcome con chat IA | ○ Pendiente | Definir guion y alcance del chat | DEC-13 | — |

### Criterio de aceptación y orden

- **DEC-06 ratificada:** `/api/v1` es la ruta versionada y `/api` se conserva como alias; la spec
  OpenAPI mantiene `/api` como canónica para no duplicar operaciones.
- **DEC-07 ratificada:** el modelo (producto con `maneja_lote`, movimiento con `lote` y
  `fecha_vencimiento`) está listo y la UI de captura e historial se activó el 2026-11-30. Las
  alertas por lote esperan a que exista stock por lote; hoy el vencimiento se muestra en el
  historial y se resalta a 30 días.
- **MEJ-021:** `/api/metrics/prometheus` sirve texto Prometheus; `METRICS_TOKEN` permite que el
  recolector lo lea sin JWT. Las trazas OpenTelemetry son opt-in (`OTEL_ENABLED=1`) y no cargan
  dependencias cuando están apagadas.
- **Excepción de dependencias:** MEJ-021 añade `@opentelemetry/api`, `@opentelemetry/sdk-node` y
  `@opentelemetry/exporter-trace-otlp-http` como dependencias de ejecución. Solo se importan con
  `OTEL_ENABLED=1`; el resto del proyecto sigue sin dependencias nuevas de runtime.
- **Pendiente de infraestructura:** MEJ-018 (OCR), MEJ-019 (PAC), MEJ-022 (hosting), MEJ-024 y
  MEJ-025 (proveedor de IA y privacidad) requieren una decisión externa antes de implementarse.

## Relaciones entre mejoras

| Origen | Afecta a | Efecto compartido |
| --- | --- | --- |
| MEJ-008 | Balance, rotación, dashboard, COGS y conciliación | Todos valoran con `costo_promedio` desde V034 |
| MEJ-009 | MEJ-003 y MEJ-013 | El XML se convierte en borrador y pasa por la validación de precios; el futuro correo entrante reutilizará el mismo importador |
| MEJ-009 | Detalle de factura | La validación de compra y las aprobaciones ya se pueden ver y gestionar en la pantalla |
| MEJ-010 | Ninguna pantalla | Es una herramienta externa: scripts y documentación, sin cambios en la UI |
| MEJ-026 | MEJ-019, detalle de factura, CompanySettings | Reutiliza los totales y los datos de la empresa; el futuro PAC tomará este XML como punto de partida |

## Decisiones

| ID | Decisión | Bloquea | Siguiente paso |
| --- | --- | --- | --- |
| DEC-01 | ¿Promedio reemplaza o convive con `products.costo`? | — | Ratificada el 2026-11-28: convive como `costo_promedio` |
| DEC-02 | ¿Se recalcula el histórico o se aplica desde la migración? | — | Ratificada el 2026-11-28: desde la migración |
| DEC-03 | Umbral de variación y quién aprueba | MEJ-003 | Ratificada el 2026-11-26: 10 %, admin/contador |
| DEC-04 | Volumen de compras y porcentaje en XML | MEJ-013 | Ratificada el 2026-11-28: piloto con XML de ejemplo |
| DEC-05 | SMTP propio o proveedor transaccional | MEJ-011 | Ratificada el 2026-11-28: bandeja local por defecto y SMTP opcional por entorno |
| DEC-06 | ¿Hay clientes externos para `/api/v1`? | MEJ-017 | Ratificada el 2026-11-30: alias `/api/v1` y `/api` compatible |
| DEC-07 | ¿Existen productos perecederos? | MEJ-020 | Ratificada el 2026-11-30: modelo y UI de captura/historial activos; alertas por lote después |
| DEC-08 | ¿La documentación de API sigue pública? | MEJ-005 | Ratificado el 2026-11-26: `404` en producción |
| DEC-09 | Proveedor de errores y retención | MEJ-015 | Ratificada el 2026-11-28: eventos locales, sin secretos y retención de 30 días |
| DEC-10 | ¿Se habilita Dependency graph? | MEJ-001 | Ratificada el 2026-11-28: grafo y variable activos |
| DEC-11 | ¿Notificaciones en tiempo real y con acciones? | MEJ-023 | Ratificada el 2026-11-28: SSE con sondeo de respaldo cada 30 segundos |
| DEC-12 | ¿Proveedor y límites de privacidad para IA? | MEJ-024 | Definir caso de uso y datos permitidos |
| DEC-13 | ¿Alcance del chat en el onboarding? | MEJ-025 | Definir guion y escalado a MEJ-024 |
| DEC-14 | ¿Vercel o Cloudflare Pages para el preview? | MEJ-022 | Ratificada el 2026-11-30: Vercel para el cliente; falta URL de API staging |

## Riesgos

| Riesgo | Afecta | Mitigación |
| --- | --- | --- |
| Cambio de cifras contables | MEJ-008 | DEC-02 aplica desde V034; comparación cubierta por pruebas, revisión del contador pendiente |
| XML/PDF no confiables | MEJ-009, MEJ-013, MEJ-018 | Validación estricta y revisión humana |
| Regulación DIAN | MEJ-019 | PAC y ambiente de habilitación |
| Migración de tokens | MEJ-014 | Compatibilidad y E2E |
| Ruido de notificaciones | MEJ-023 | Agrupación, preferencias y acciones concretas |
| Datos sensibles en IA | MEJ-024, MEJ-025 | Sin datos reales, consentimiento y proveedor evaluado |

## Registro de cambios

| Fecha | Cambio |
| --- | --- |
| 2026-11-26 | Creación del checklist y del tablero |
| 2026-11-26 | Fase A cerrada: 6 mejoras hechas; DEC-03 y DEC-08 ratificados; PR #53 |
| 2026-11-26 | Aviso de stock solo en header; ideas registradas: MEJ-023, MEJ-024 y MEJ-025 |
| 2026-11-28 | Checklist simplificado: sin abreviaturas ni columnas innecesarias |
| 2026-11-28 | MEJ-001 cerrada: Dependency graph activo y `dependency-review` bloqueante |
| 2026-11-28 | DEC-01 y DEC-02 ratificadas: `costo_promedio` convive y aplica desde la migración |
| 2026-11-28 | MEJ-008 implementada: V034, valoración con promedio y contrato OpenAPI actualizado |
| 2026-11-28 | DEC-04 ratificada: piloto de XML de ejemplo; k6 se ejecuta en local con datos sintéticos |
| 2026-11-28 | MEJ-009 y MEJ-010 implementadas: importador piloto y scripts k6 |
| 2026-11-28 | Principio de mejora continua y relaciones entre mejoras registrados; importación y aprobación usables desde la UI |
| 2026-11-28 | Importador ampliado con el formato Invoice/LineItems real: descripción, IVA y PayableAmount |
| 2026-11-28 | Importador ampliado con UBL 2.1 de la DIAN: emisor, impuesto global, líneas y ejemplos en la pantalla |
| 2026-11-28 | MEJ-026: exportación de facturas a XML UBL 2.1 de la DIAN desde el detalle |
| 2026-11-28 | Fase B fusionada en #54; Fase C registrada en el checklist con decisiones, orden y criterio de aceptación |
| 2026-11-30 | Fase C fusionada en #55; Fase D iniciada en `feat/fase-d-condicionados` |
| 2026-11-30 | DEC-06 y DEC-07 ratificadas; MEJ-017, MEJ-020 y MEJ-021 implementadas |
| 2026-11-30 | Fase D fusionada en #56 (`ce86240`); quedan 5 mejoras condicionadas |
| 2026-11-30 | MEJ-020: UI de lotes/vencimientos en productos y movimientos |
| 2026-11-30 | MEJ-022: propuesta Vercel y arquitectura de preview en `docs/PREVIEW.md`; DEC-14 abierta |
| 2026-11-30 | DEC-14 ratificada: Vercel para el preview del cliente |
| 2026-12-03 | MEJ-023: recordatorios de cotizaciones, contadores por pestaña, drawer móvil, panel fijo, footer fijo, pestañas uniformes, glass `.ui-glass-panel`, enlaces específicos por notificación; adjuntos PDF/XML de compras con vista previa, descarga y eliminación; ver MEJ-023-NOTIFICACIONES.md |
| 2026-12-03 | Flujo de pruebas: `verify:fast`/`verify`, `test:related`, `test:e2e:changed`, `.githooks/pre-push`, `docs/PRUEBAS.md` |

## Enlaces

- [Tablero](README.md)
- [Inventario de mejoras de facturación](FACTURACION.md)
- [Operación](../OPERACION.md)
- [Política de seguridad](../../SECURITY.md)
- [Contrato OpenAPI](../api/openapi.json)
- [CI](../../.github/workflows/ci.yml)
