# Mejoras — tablero

> Vista de una página. El detalle está en el [checklist](CHECKLIST-MEJORAS.md).

- **Actualizado:** 2026-11-28
- **Base:** `main` (`aff2c96`) · funcionalidad en merge #34 (`b64d260`)

## Progreso

**15 de 30 cerradas (50 %).** Quedan 15 pendientes.

| Fase | Hechas / total | Avance |
| --- | :---: | :---: |
| Base entregada | 4 / 4 | 100 % |
| A · Orden y quick wins | 7 / 7 | 100 % |
| B · Inventario y automatización | 4 / 4 | 100 % |
| C · Comunicaciones y estabilidad | 0 / 7 | 0 % |
| D · Condicionados | 0 / 8 | 0 % |
| **Total** | **15 / 30** | **50 %** |

> Estado: ✅ Hecho · ○ Pendiente. Criterio de mejora continua: una funcionalidad se entrega completa y
> se revisa qué otras partes afecta; las configuraciones se documentan como tal.

## Próximo foco

| ID | Tarea | Próximo paso | Bloqueo |
| --- | --- | --- | --- |
| MEJ-014 | Cookie `HttpOnly` + CSRF | Migrar refresco a cookie y exigir CSRF | — |
| MEJ-011 | Envío por correo (no fiscal) | Bandeja local y plantilla | — |
| MEJ-015 | Monitorización de errores | Eventos en base y panel de administración | — |

> Fase A cerrada: 7 mejoras hechas; DEC-03, DEC-08 y DEC-10 ratificados. PR **#53** desde
> `feat/fase-a-orden`, no desde `main`. Fase B cerrada: 4 mejoras hechas; PR **#54** desde
> `feat/fase-b-inventario`. El aviso de stock ya no estorba en el menú lateral: queda en el header.
> El detalle de facturación por tema está en el [inventario](FACTURACION.md). Fase C se ejecuta en
> `feat/fase-c-comunicaciones` con DEC-05, DEC-09 y DEC-11 ratificadas.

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
| 12 | MEJ-011 | Envío por correo (no fiscal) | C | ○ Pendiente | DEC-05 |
| 13 | MEJ-012 | Regresión visual | C | ○ Pendiente | — |
| 14 | MEJ-014 | Cookie `HttpOnly` + CSRF | C | ○ Pendiente | — |
| 15 | MEJ-015 | Monitorización de errores | C | ○ Pendiente | DEC-09 |
| 16 | MEJ-016 | Rate limiting compartido | C | ○ Pendiente | — |
| 17 | MEJ-013 | Correo entrante de facturas | C | ○ Pendiente | DEC-04 |
| 18 | MEJ-023 | Centro de notificaciones y acciones | C | ○ Pendiente | DEC-11 |
| 19 | MEJ-017 | API `/v1` | D | ○ Pendiente | DEC-06 |
| 20 | MEJ-020 | Vencimientos de producto/lotes | D | ○ Pendiente | DEC-07 |
| 21 | MEJ-021 | Prometheus y trazas | D | ○ Pendiente | — |
| 22 | MEJ-022 | Preview público por PR | D | ○ Pendiente | — |
| 23 | MEJ-018 | OCR para PDF/físicas | D | ○ Pendiente | — |
| 24 | MEJ-019 | Facturación electrónica DIAN vía PAC | D | ○ Pendiente | — |
| 25 | MEJ-024 | Asistente IA en la aplicación | D | ○ Pendiente | DEC-12 |
| 26 | MEJ-025 | Onboarding/welcome con chat IA | D | ○ Pendiente | DEC-13 |

## Decisiones que bloquean

| Prioridad | ID | Decisión | Bloquea |
| --- | --- | --- | --- |
| Media | DEC-06 | ¿Hay clientes externos para `/api/v1`? | MEJ-017 |
| Media | DEC-07 | ¿Existen productos perecederos? | MEJ-020 |
| Media | DEC-12 | ¿Proveedor y privacidad para el asistente IA? | MEJ-024 |
| Baja | DEC-13 | ¿Alcance del chat en el onboarding? | MEJ-025 |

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
