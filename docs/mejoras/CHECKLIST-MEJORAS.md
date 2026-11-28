# Checklist de mejoras

> Seguimiento simple por ID. Para una vista resumida, usa el [tablero](README.md).

- **Actualizado:** 2026-11-28
- **Base:** `main` (`aff2c96`) · funcionalidad en merge #34 (`b64d260`)

**Estado:** ✅ Hecho · ○ Pendiente.

## Resumen

| Fase | Total | Hechas | Pendientes |
| --- | ---: | ---: | ---: |
| Base entregada | 4 | 4 | 0 |
| A · Orden | 7 | 7 | 0 |
| B · Inventario | 3 | 1 | 2 |
| C · Comunicaciones | 7 | 0 | 7 |
| D · Condicionados | 8 | 0 | 8 |
| **Total** | **29** | **12** | **17** |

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
| MEJ-009 | Importación XML de proveedores | ✅ Hecho | — | DEC-04 | `feat/fase-b-inventario` |
| MEJ-010 | Pruebas de carga con k6 | ✅ Hecho | — | — | `scripts/k6/` |

## Fase C · Comunicaciones

| ID | Mejora | Estado | Siguiente paso | Decisión | Registro |
| --- | --- | :---: | --- | --- | --- |
| MEJ-011 | Envío por correo (no fiscal) | ○ Pendiente | Elegir proveedor | DEC-05 | — |
| MEJ-012 | Regresión visual | ○ Pendiente | Elegir pantallas estables | — | — |
| MEJ-014 | Cookie `HttpOnly` + CSRF | ○ Pendiente | Diseñar compatibilidad | — | — |
| MEJ-015 | Monitorización de errores | ○ Pendiente | Elegir proveedor | DEC-09 | — |
| MEJ-016 | Rate limiting compartido | ○ Pendiente | Confirmar réplicas | — | — |
| MEJ-013 | Correo entrante de facturas | ○ Pendiente | Crear buzón dedicado | DEC-04 | — |
| MEJ-023 | Centro de notificaciones y acciones | ○ Pendiente | Decidir tiempo real y agrupación | DEC-11 | — |

## Fase D · Condicionados

| ID | Mejora | Estado | Siguiente paso | Decisión | Registro |
| --- | --- | :---: | --- | --- | --- |
| MEJ-017 | API `/v1` | ○ Pendiente | Confirmar clientes externos | DEC-06 | — |
| MEJ-020 | Vencimientos de producto/lotes | ○ Pendiente | Revisar catálogo | DEC-07 | — |
| MEJ-021 | Prometheus y trazas | ○ Pendiente | Confirmar necesidad | — | — |
| MEJ-022 | Preview público por PR | ○ Pendiente | Elegir hosting | — | — |
| MEJ-018 | OCR para PDF/físicas | ○ Pendiente | Medir volumen sin XML | — | — |
| MEJ-019 | Facturación electrónica vía PAC | ○ Pendiente | Seleccionar PAC | — | — |
| MEJ-024 | Asistente IA en la aplicación | ○ Pendiente | Definir caso de uso, proveedor y privacidad | DEC-12 | — |
| MEJ-025 | Onboarding/welcome con chat IA | ○ Pendiente | Definir guion y alcance del chat | DEC-13 | — |

## Decisiones

| ID | Decisión | Bloquea | Siguiente paso |
| --- | --- | --- | --- |
| DEC-01 | ¿Promedio reemplaza o convive con `products.costo`? | — | Ratificada el 2026-11-28: convive como `costo_promedio` |
| DEC-02 | ¿Se recalcula el histórico o se aplica desde la migración? | — | Ratificada el 2026-11-28: desde la migración |
| DEC-03 | Umbral de variación y quién aprueba | MEJ-003 | Ratificada el 2026-11-26: 10 %, admin/contador |
| DEC-04 | Volumen de compras y porcentaje en XML | MEJ-013 | Ratificada el 2026-11-28: piloto con XML de ejemplo |
| DEC-05 | SMTP propio o proveedor transaccional | MEJ-011 | Comparar costos y límites |
| DEC-06 | ¿Hay clientes externos para `/api/v1`? | MEJ-017 | Confirmar consumidores |
| DEC-07 | ¿Existen productos perecederos? | MEJ-020 | Revisar catálogo |
| DEC-08 | ¿La documentación de API sigue pública? | MEJ-005 | Ratificado el 2026-11-26: `404` en producción |
| DEC-09 | Proveedor de errores y retención | MEJ-015 | Comparar opciones |
| DEC-10 | ¿Se habilita Dependency graph? | MEJ-001 | Ratificada el 2026-11-28: grafo y variable activos |
| DEC-11 | ¿Notificaciones en tiempo real y con acciones? | MEJ-023 | Elegir SSE/WebSocket o polling |
| DEC-12 | ¿Proveedor y límites de privacidad para IA? | MEJ-024 | Definir caso de uso y datos permitidos |
| DEC-13 | ¿Alcance del chat en el onboarding? | MEJ-025 | Definir guion y escalado a MEJ-024 |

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

## Enlaces

- [Tablero](README.md)
- [Operación](../OPERACION.md)
- [Política de seguridad](../../SECURITY.md)
- [Contrato OpenAPI](../api/openapi.json)
- [CI](../../.github/workflows/ci.yml)
