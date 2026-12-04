# Movimientos de stock · ¿aporta? · UX

## Respuesta

Sí. `Movimiento` no es redundante con `Reabastecer`: son dos caminos distintos sobre la misma fuente de verdad de `products.stock_actual`.

| Acción | Qué hace | Cuándo |
| --- | --- | --- |
| **Movimiento** | `POST /api/movements`, tipo `entrada`/`salida`; **+1/+n / -n** stock; `stock_actual`; `stock_movements`; `origen=ajuste` por defecto; `motivo`; auditoría; `MEJ-020` lote/vencimiento si `maneja_lote`; costo/egreso/finanzas en `entrada`; validación presupuesto/periodo; `origen` backend. | `canOperate` (`admin`/`operador`), producto activo. **No** `contador`/`consulta`. |
| **Reabastecer** | `/facturas/nuevo?tipo=compra&product={id}`, factura de compra prellena; `origen=compra`; requiere validar/confirmar factura. | `canOperate`, producto activo, `stock_actual < stock_minimo`. |

`Movimiento` sigue aportando funcionalidad/logica para **ajustes, merma, recepciones manuales, devoluciones simples, conteo físico, corrección de stock, lotes y evidencia operativa**. `Reabastecer` es sugerencia asistida para compra, no reemplaza `Movimiento`.

## `Movimiento` no debe usarse sin permiso

- `canOperate`; `operador`, `admin`.
- `p.activo`.
- `movimiento` `canOperate`.
- `contador`, `consulta` no ven `Movimiento`; `canSeeCosts` no implica `canOperate`.
- Backend `requireRole` no se cambia; servidor sigue autoridad `RN-07`, `RN-02`, `RN-03`, `RN-04`, `RN-09`, presupuesto, periodo cerrado.

## UI/UX `ProductsPage`

- `Acciones` `Space size={8} wrap`, `width=260`, `fixed right`, `Movimiento`, `Reabastecer`, `Historial`, `Más acciones`, `Dropdown`, mobile responsive.
- `Movimiento` `aria-label`, `Tooltip`, `type=primary`, `disabled=!p.activo`, no `403`.
- `Historial` → `/movements?product_id={id}`.
- `ProductsPage` `Tabs`: **Productos / Categorías / Movimientos**; `view=movimientos`; `MovementsPage` integrada. `/movements` sigue. `Movimientos` `historial`, `responsive`, `filtros`.
- `Reabastecer` solo si `canOperate && p.activo && p.stock_actual < p.stock_minimo`.
- `handleMovementSaved`: `setMovementProduct(null)`, `message`, `setReloadKey`, `refreshStockAlerts`; `stock actual` no queda stale.
- `MovementFormModal` `className=ui-form-modal`, `mask.closable=false`, `confirmLoading`, `Registrar entrada`/`Registrar salida`, `cancelText`, `contextHolder`, `role`, `loading`, `Alert`.

## `MovementFormModal`

- `product.sku`, `product.nombre`.
- `stock actual`, `stock_minimo`.
- `tipo` `Entrada`/`Salida`, `Radio.Group block`, `optionType=button`, `buttonStyle=solid`.
- `cantidad` integer `min=1`, `max=stock_actual` en salida, `validateStatus`, `help`, `rules`, `dependencies`, `type=number`.
- **Stock resultante** `stock + cantidad` / `stock - cantidad`, `bajo mínimo`, no negativo visual; backend sigue rechazando salida > `stock_actual`.
- **Cantidad sugerida** si `tipo=entrada`, `stock_actual < stock_minimo`, `cantidadSugerida=max(stock_minimo-stock_actual,1)`, `Usar sugerencia`, `setFieldValue`.
- `motivo` opcional `max=255`.
- `MEJ-020` `maneja_lote`, `tipo=entrada`, `lote`, `fecha_vencimiento`, `DatePicker`.
- `costo_unitario` `canEditCosts` admin + `tipo=entrada`, `currencyInputProps`, `min=0`, `product.costo`; `costoTotal`, egreso automático, `presupuesto`, `periodo cerrado`, admin confirm `Presupuesto excedido`.
- `operador` no `canAccessFinance`, no `listBudgets`, no `getAvailability`, `Alert` `Las validaciones financieras se aplican al guardar`, `Reintentar`, `periodo` no se consulta.
- `origen` backend no UI en este modal.

## Systematización / automatización

- `GET /api/finance/availability`, `listBudgets`, `POST /api/movements`, `GET /api/movements`, `MovementsPage`, `movementService`, `movementSchema`, `refreshStockAlerts`.
- `npm test`, E2E `products.spec`, `roles.spec`, `verify`.
- `docs/mejoras/ROLES-FUNCIONALIDAD-AUTOMATIZACION.md`.

## `view=movimientos` embedded

- `MovementsPage embedded`: dentro de `ProductsPage` no renderiza segundo `PageHeader`/`PageBreadcrumb`, no duplica `Productos + Movimientos`; `Historial`, `ReportExport`, `PeriodRangePicker`, `FilterBar`.
- Standalone `/movements` sigue `PageHeader`, pero no aparece como `navlink`.
- `AppLayout` no tiene `{ key:"/movements"...}`; `/movements` `MODULE_ROUTES` ? `/products`; `route` sigue; `nav` no. `Movimientos` es `role=tab`.

