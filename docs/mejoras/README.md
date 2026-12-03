# Mejoras — tablero

> Vista de una página. El detalle está en el [checklist](CHECKLIST-MEJORAS.md).

- **Actualizado:** 2026-12-03
- **Base:** `main` (`15c5440`) · Fase D fusionada en #56

## Progreso

**25 de 30 cerradas (83 %).** Quedan 5 pendientes.

| Fase | Hechas / total | Avance |
| --- | :---: | :---: |
| Base entregada | 4 / 4 | 100 % |
| A · Orden y quick wins | 7 / 7 | 100 % |
| B · Inventario y automatización | 4 / 4 | 100 % |
| C · Comunicaciones y estabilidad | 7 / 7 | 100 % |
| D · Condicionados | 3 / 8 | 38 % |
| **Total** | **25 / 30** | **83 %** |

> Estado: ✅ Hecho · ○ Pendiente. Criterio de mejora continua: una funcionalidad se entrega completa y
> se revisa qué otras partes afecta; las configuraciones se documentan como tal.

## Próximo foco

| ID | Tarea | Próximo paso | Bloqueo |
| --- | --- | --- | --- |
| MEJ-018 | OCR para PDF/físicas | Falta medir volumen y elegir motor | Proveedor externo |
| MEJ-019 | Facturación electrónica vía PAC | Falta seleccionar PAC y ambiente DIAN | Proveedor externo |
| MEJ-022 | Preview público por PR | Crear proyecto Vercel y API staging | API staging |
| MEJ-024 | Asistente IA | Falta proveedor, caso de uso y privacidad (DEC-12) | Proveedor externo |
| MEJ-025 | Onboarding con chat IA | Depende de MEJ-024 (DEC-13) | MEJ-024 |

> Fase A cerrada: 7 mejoras hechas; PR **#53**. Fase B cerrada: 4 mejoras hechas; PR **#54**.
> Fase C cerrada: 7 mejoras hechas; PR **#55**, fusionada en `2a79e9c`. El aviso de stock vive en el
> header y el detalle de facturación está en el [inventario](FACTURACION.md). Fase D cerrada en su
> parte desbloqueada: PR **#56**, fusionada en `ce86240`, con MEJ-017 (alias `/api/v1`), MEJ-020
> (modelo y UI de captura/historial de lotes) y MEJ-021 (Prometheus + OpenTelemetry opt-in); las
> otras cinco esperan proveedor u hosting. El preview tiene propuesta Vercel en
> [`PREVIEW.md`](../PREVIEW.md).

## Todas las mejoras

Orden sugerido por fase y dependencias. El ID es el identificador estable.

| # | ID | Mejora | Fase | Estado | Decisión |
| ---: | --- | --- | :---: | :---: | --- |
| 1 | MEJ-001 | Dependency graph estricto | A | ✅ Hecho | DEC-10 |
| 2 | MEJ-002 | Accesibilidad automatizada | A | ✅ Hecho | — |
| 3 | MEJ-004 | Notificaciones de stock in-app | A | ✅ Hecho | — |
| 4 | MEJ-007 | Backups automáticos y restauración | A | ✅ Hecho | — |
| 5 | MEJ-003 | Control de precios de compra | A | ✅ Hecho | DEC-03 |
| 6 | MEJ-005 | Visibilidad de API docs en producción | A | ✅ Hecho | DEC-08 |
| 7 | MEJ-006 | Usuario dedicado de MariaDB | A | ✅ Hecho | — |
| 8 | MEJ-008 | Promedio ponderado de inventario | B | ✅ Hecho | DEC-01, DEC-02 |
| 9 | MEJ-009 | Importación XML de proveedores | B | ✅ Hecho | DEC-04 |
| 10 | MEJ-010 | Pruebas de carga con k6 | B | ✅ Hecho | — |
| 11 | MEJ-026 | Exportar factura en XML DIAN | B | ✅ Hecho | MEJ-019 |
| 12 | MEJ-011 | Envío por correo (no fiscal) | C | ✅ Hecho | DEC-05 |
| 13 | MEJ-012 | Regresión visual | C | ✅ Hecho | — |
| 14 | MEJ-014 | Cookie `HttpOnly` + CSRF | C | ✅ Hecho | — |
| 15 | MEJ-015 | Monitorización de errores | C | ✅ Hecho | DEC-09 |
| 16 | MEJ-016 | Rate limiting compartido | C | ✅ Hecho | — |
| 17 | MEJ-013 | Correo entrante de facturas | C | ✅ Hecho | DEC-04 |
| 18 | MEJ-023 | Centro de notificaciones y acciones | C | ✅ Hecho | DEC-11 |
| 19 | MEJ-017 | API `/v1` | D | ✅ Hecho | DEC-06 |
| 20 | MEJ-020 | Vencimientos de producto/lotes | D | ✅ Hecho | DEC-07 |
| 21 | MEJ-021 | Prometheus y trazas | D | ✅ Hecho | — |
| 22 | MEJ-022 | Preview público por PR | D | ○ Pendiente | API staging |
| 23 | MEJ-018 | OCR para PDF/físicas | D | ○ Pendiente | — |
| 24 | MEJ-019 | Facturación electrónica DIAN vía PAC | D | ○ Pendiente | — |
| 25 | MEJ-024 | Asistente IA en la aplicación | D | ○ Pendiente | DEC-12 |
| 26 | MEJ-025 | Onboarding/welcome con chat IA | D | ○ Pendiente | DEC-13 |

## Decisiones que bloquean

| Prioridad | ID | Decisión | Bloquea |
| --- | --- | --- | --- |
| Media | DEC-12 | ¿Proveedor y privacidad para el asistente IA? | MEJ-024 |
| Baja | DEC-13 | ¿Alcance del chat en el onboarding? | MEJ-025 |

> DEC-06, DEC-07 y DEC-14 quedaron ratificadas el 2026-11-30: `/api/v1` como alias versionado,
> modelo y UI de captura/historial de lotes, y Vercel como hosting del preview. MEJ-022 solo espera
> la API de staging y la creación del proyecto.

## Riesgos

| Riesgo | Afecta | Mitigación |
| --- | --- | --- |
| Cambio de cifras contables | MEJ-008 | DEC-02 aplica desde V034; comparación cubierta por pruebas, revisión del contador pendiente |
| XML/PDF no confiables | MEJ-009, MEJ-013, MEJ-018 | Validación estricta y revisión humana |
| Regulación DIAN | MEJ-019 | PAC y ambiente de habilitación |
| Migración de tokens | MEJ-014 | Compatibilidad y E2E de login/logout/refresh |
| Correo sin proveedor | MEJ-011, MEJ-013 | Bandeja local con vista previa y reintento; SMTP opcional |
| Datos sensibles en errores | MEJ-015 | Sanitización antes de guardar y acceso solo de administrador |
| Ruido de notificaciones | MEJ-023 | Agrupación, preferencias y acciones concretas |
| Datos sensibles en IA | MEJ-024, MEJ-025 | Sin datos reales, consentimiento y proveedor evaluado |

## Enlaces

- [Checklist](CHECKLIST-MEJORAS.md)
- [Inventario de facturación](FACTURACION.md)
- [Operación](../OPERACION.md)
- [Política de seguridad](../../SECURITY.md)
- [Contrato OpenAPI](../api/openapi.json)
- [CI](../../.github/workflows/ci.yml)
