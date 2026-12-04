# Funcionalidad, lógica, roles y automatización

## Principio

La UI debe reflejar permisos reales; nada debe enlazarse a una acción que el backend rechazará. Si un rol no puede operar algo, no se muestra o se explica sin disparar una llamada que devolverá `403`. Las acciones útiles deben ser **asistidas**: desde una alerta o un dato, prellenar el siguiente paso. Todo lo sistematizable se documenta y se automatiza con validaciones reproducibles.

## Roles y reglas actuales

- `admin`: todo; administra usuarios, finanzas y cotizaciones.
- `contador`: finanzas y lectura amplia; no opera inventario ni modifica cotizaciones.
- `operador`: inventario, movimientos, facturas/cotizaciones propias; **no** módulo financiero; **no** cuentas `/api/finance/accounts`.
- `consulta`: solo lectura, con costos/márgenes.

### Frontend

- `canOperate`: `admin` o `operador`.
- `canSeeCosts`: no `operador`.
- `canAccessFinance`: `admin`, `contador`, `consulta`.
- `canWriteFinance`: `admin`, `contador`.
- Home only muestra **Finanzas del mes** si `canAccessFinance`, no solo `data.finanzas`.
- Home **Valor del inventario / al costo** respeta `canSeeCosts`.
- `.ui-bento--kpi` restaurado: `grid-template-areas`, `pulse`, `active`, `low`, `value`, `cost`, `@media`, `repeat(6,minmax(0,1fr))`, móvil `grid-area:auto/grid-column:auto/grid-row:auto`.
- `ui-bento--kpi-no-cost` si `kpiCost` (`canSeeCosts` + `valorInventarioCosto` + `Inventario al costo`) no incluye `Inventario al costo`: no reserva `cost`, `value` ocupa espacio. Admin con `kpiCost` queda como al inicio.
- Skeleton de carga por rol: `showCosts`, `canFinance`, `canOperate`; no mostrar huecos financieros antes de `data`.
- Navegación `AppLayout` no ofrece `/finanzas` a `operador`.
- Acciones de cotización `canAct`: `canOperate` + `admin` o `created_by`.
- Productos **Movimiento** y **Reabastecer** solo `canOperate`.
- Facturación no muestra acciones que backend negaría.

### Notificaciones

`notifications.service` filtra por rol, no solo por preferencia:

- `stock`: todos; enlace `/products?bajoStock=1&activo=1&q=<SKU>`.
- `aprobacion`: no mostrar acciones de aprobar a roles que no pueden; `href` `/facturas/{id}`.
- `cobro`: solo `admin`, `contador`, `consulta`; **`operador` no**; `href` `/facturas/{id}`.
- `cotizacion`: `admin`, `contador`, `consulta`; **`operador` solo si `created_by = user.id`**; `href` `/cotizaciones/{id}`.
- `RN-P13` servidor `getQuote` rechaza `operador` si `created_by !== actor.id`.
- `notifications.routes` pasa `req.user.rol`.
- `sincronizarNotificaciones` elimina notificaciones que ya no son visibles para el rol (`resueltas`).

**`operador` no recibe notificaciones de cotización de otro usuario; no debe salir una notificación que al abrir diga no tienes permiso.**

## `operador` y cuentas

Problema: `InvoiceFormPage` pedía `GET /api/finance/accounts`, bloqueado por `financeRouter` `requireRole(admin,contador,consulta)`, mostrando **No se pudieron cargar las cuentas**.

Solución:

- `GET /api/invoices/accounts`, `requireRole(admin,contador,operador,consulta)`.
- `listInvoiceAccounts()` devuelve `id`, `nombre`, `tipo`, `activo`, `saldo_inicial=0`, `ingresos=0`, `egresos=0`, `saldo_actual=0`; `activo=1`.
- `getInvoiceAccounts()`.
- `InvoiceFormPage` usa `getInvoiceAccounts`.
- `InvoiceDetailPage` usa `getInvoiceAccounts`.
- `operador` puede elegir cuenta para facturar sin abrir finanzas ni ver saldos.
- `GET /api/finance/accounts` sigue restringido.

## Funcionalidad asistida / sugerida

- **Producto bajo stock + canOperate → Reabastecer**.
- `ProductsPage` `Reabastecer` `/facturas/nuevo?tipo=compra&product={id}`.
- `HomePage` no duplica `Reabastecer {SKU}` ni `Hay x productos...` en alerta; **Con stock bajo** + `Productos con stock bajo`.
- `InvoiceFormPage` ya soporta `?tipo=compra&product=id` `urlProductId`: `fetchProductsByIds`, prellena `product_id`, `descripcion`, `UND`, `cantidad=1`, `precio_unitario=p.costo ?? p.precio`, `impuesto_pct=IMPUESTO_DEFAULT.compra`, `inc_pct=0`, `otro_impuesto_pct=0`.
- `GET /api/finance/availability` para sugerencias de stock.
- `server/src/modules/finance/suggestions.service.ts` `getSuggestions`.
- `GET /api/finance/suggestions`.
- `Movimiento` sigue `MovementModal`.
- Notificaciones `href` específicas `producto`, `factura`, `cotización`.
- `HomePage` **Con stock bajo** `/products?bajoStock=1&activo=1`.
- `ACCION_VACIA` de notificaciones `Ver productos con stock bajo`, `Ver facturas de venta`, `Ver cotizaciones`; solo mostrar si rol puede.

### Sugerencias futuras a sistematizar

- Comprar `cantidad = max(stock_minimo - stock_actual, 1)`, proveedor preferido, costo sugerido, IVA, cuenta sugerida.
- Crear borrador factura compra, no autoconfirmar.
- Crear cotización/factura venta desde producto, cliente, cotización aprobada/entregada.
- Registrar `Movimiento` tipo `entrada/salida/ajuste`, documento origen, cantidad sugerida, `stock_minimo`, `no fabricado` no descontar.
- Conciliación bancaria `listSuggestions`, `match`, `unmatch`, `ignore`, no auto-conciliar sin evidencia.
- `MEJ-024` asistente IA reutiliza `.ui-glass-panel`; no implementado; DEC-12 proveedor/privacidad.

## Sistematización y automatización

- `npm run verify:fast`, `npm run verify`.
- `npm test`, `npm run test:db`, `npm run test:related`, `npm run test:e2e`, `npm run test:e2e:changed`, axe.
- `npm run openapi:export`, contrato `docs/api/openapi.json`, `client/src/services/api-contract.generated.ts`, OpenAPI test.
- `.githooks/pre-push`, `npm run hooks:install`, CI `.github/workflows/ci.yml`, `SKIP_VERIFY`.
- `docs/PRUEBAS.md`.
- Roles servidor + UI: `requireRole`, `operateOnly`, `canOperate`, `canSeeCosts`, `canAccessFinance`, `canWriteFinance`.
- Auditoría DB, dedupe notificaciones, SSE + sondeo 30s, `V037`, migraciones, `schema_migrations`.
- No auto aprobar/auto confirmar sin rol; revisión humana.

## Pendiente explícito

- `MEJ-018`, `MEJ-019`, `MEJ-022`, `MEJ-024`, `MEJ-025` bloqueados proveedor/DEC-12/DEC-13.
- Añadir E2E `Reabastecer` con `operador` y no `getFinanceAccounts`.

## Esqueleto del Inicio por rol

- El esqueleto de carga replica el mismo bento que el panel real: `pulse`, `active`, `low`, `value` y `cost` cuando el rol puede ver costos.
- Usa `ui-bento--kpi` con `ui-bento--kpi-cost` o `ui-bento--kpi-no-cost`, así la rejilla no cambia de forma al llegar los datos.
- Si el rol accede a Finanzas, añade el bento de cuatro KPIs financieros y el bento de gráficos (`flow`, `states`, `top`, `stock`, `activity`), sin `Row`/`Col` distintos al layout final.
- El contenedor conserva `aria-live="polite"` y `aria-busy="true"` durante la carga.