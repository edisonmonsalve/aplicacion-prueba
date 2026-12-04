# MEJ-023 · Centro de notificaciones

## Objetivo

Centro único de notificaciones en la campana del `header`, con información persistente, estado de lectura, filtros por tipo, acciones concretas, preferencias, tiempo real con respaldo y accesibilidad. El diseño es **Signal**: teal + ivory, sin reintroducir rojo Paddock; lenguaje empresarial/profesional.

## Alcance entregado

### Backend

- `server/src/modules/notifications/notifications.service.ts`
  - Tipos: `stock`, `aprobacion`, `cobro`, `cotizacion`.
  - `notificaciones` persistente + `no_leidas`.
  - Dedupe, reapertura como no leída al cambiar contenido, resolución de alerta.
  - `listar({ tipo, soloNoLeidas, limite })`.
  - `marcarLeido`, `marcarTodas`, preferencias por tipo.
  - SSE + sondeo respaldo cada 30 s en `client/src/context/NotificationsContext.tsx`.
- `server/migrations/V037__notificaciones_cotizacion.sql` para recordatorios de cotización.
- Cotizaciones `enviado`, `fecha_validez <= hoy + 3`, no expone montos; título `#id`.
- Roles respetan visibilidad y permisos existentes.

### Enlaces específicos (no lista general)

Todos los tipos navegan al registro concreto mediante `item.href`; el cliente hace `navigate(item.href)`.

| Tipo | `href` |
| --- | --- |
| Stock/producto | `/products?bajoStock=1&activo=1&q=<SKU>` |
| Aprobación | `/facturas/{invoice_id}` |
| Cobro | `/facturas/{invoice_id}` |
| Cotización | `/cotizaciones/{id}` |

No se añade filtro individual dentro del panel. El filtro del panel es por pestaña/tipo.

### UI/UX

`client/src/components/AppLayout.tsx` + `client/src/index.css`:

- `Popover` en escritorio; `Drawer` móvil `.ui-noti-drawer`.
- **Panel fijo:** `.ui-notificaciones { display:flex; flex-direction:column; height:min(480px, calc(100vh - 96px)); width:min(400px, calc(100vw - 32px)); box-sizing:border-box; }`.
- **Solo la lista scrollea:** `.ui-noti__panel { flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; scrollbar-gutter:stable; }`.
- **Footer fijo abajo en todas las pestañas:** `.ui-noti__prefs { flex:0 0 auto; margin-top:auto; border-top:1px solid var(--ui-line); }`; “Avisarme de” está fuera del `role="tabpanel"`.
- **Nav uniforme:** `.ui-noti__filtros` `flex`, `align-items:stretch`, `gap`, `padding`, `height`, `box-sizing`. `.ui-noti__filtro` `flex:1 1 0%`, `min-width:0`, `align-self:stretch`, `justify-content:center`, `padding`, `gap`, `height/min-height/max-height`, `overflow`. `flex-wrap:nowrap`.
- `gap` es separación, no `padding`; `min-width:0` evita textos largos (`Cotizaciones`, `Aprobaciones`, contadores) que rompan Flex.
- **Glass reusable:** `.ui-glass-panel`. `.ant-popover.ui-noti-popover` usa superficie real, no hijo que impida `backdrop-filter`. `filter:none`, `transform:none`, `animation-duration:0s`, `transition-duration:0s`, no `animation:none`, para no romper `animationend` de `rc-motion`. `backdrop-filter:blur(22px) saturate(1.45)`, `-webkit-backdrop-filter`, `color-mix`, borde suave, `box-shadow`, `overflow:hidden`, modo claro/oscuro. `@media (prefers-reduced-transparency:reduce)` fallback opaco. **Preparado para futuro chat/MEJ-024, sin implementar proveedor.**
- Estado no leído + punto; `Leída`; contador por pestaña; `Marcar como leída`, `Marcar todas como leídas`, `Actualizar`.
- `RelativeTime` + fecha exacta tooltip.
- Vacío por pestaña + acción útil.
- `aria-busy`, `role=status`, `role=alert`, `role=tablist`, `aria-orientation=horizontal`, `role=tab`, `aria-selected`, `aria-controls`, `aria-labelledby`, `role=tabpanel`, `tabIndex`, navegación `←/→/Home/End`, focus visible, `aria-label`, `aria-pressed`, `scrollbar-gutter`.
- `prefers-reduced-motion`, `prefers-reduced-transparency`, contraste AA, modo claro/oscuro.

### Pruebas

- `server/tests/notifications.test.ts`: stock, aprobación, cobro, dedupe, no repetir, preferencias, reabrir no leída, `href` específico, cotización por vencer/vencida, preferencias.
- `client/e2e/notifications.spec.ts`: campana + pestaña + marcar leída + drawer móvil + preferencias.
- `npm run verify:fast`, `npm run verify`, `npm test --prefix server`, `npm run test:e2e --prefix client`.
- Flujo `verify:fast` en cada cambio; `verify` antes de push; `.githooks/pre-push`; `docs/PRUEBAS.md`. CI sigue como red final.

## Decisiones

- **DEC-11:** SSE + sondeo respaldo cada 30 s; agrupación por tipo; acciones concretas.
- No exponer montos en texto de notificaciones.
- `V037` migración de `notificaciones` para cotizaciones.
- No se implementa **MEJ-024 / OpenAI** en este cambio; solo `.ui-glass-panel` reusable para diseñar futuro asistente. Proveedor/privacidad siguen **DEC-12**.

## Transiciones del panel

- **Apertura y cierre del Popover:** fundido de opacidad (200 ms entrada, 140 ms salida) con `animation-name` propio en `.ant-zoom-big-fast-enter/appear/leave`. Se conserva `transform:none` para no romper `backdrop-filter` y `rc-motion` sigue recibiendo `animationend`.
- **Cambio de pestaña:** la lista se remonta con `key={tab}` y cada tarjeta entra con `ui-noti-item-in` (220 ms) y cascada de 20 ms hasta la sexta. El filtro activo mantiene su transición de fondo, color y sombra.
- **Accesibilidad:** `prefers-reduced-motion` reduce las duraciones a 0.01 ms; no se añaden animaciones que bloqueen la lectura ni el foco.