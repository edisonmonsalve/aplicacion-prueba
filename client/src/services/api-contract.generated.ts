// Generado por `npm run openapi:export` en server. No editar a mano.
// Fuente: esquemas Zod del servidor y rutas reales de Express.

/** Generado desde el esquema Zod `IdParam`. */
export type IdParam = number;

/** Generado desde el esquema Zod `AnioParam`. */
export type AnioParam = number;

/** Generado desde el esquema Zod `LoginRequest`. */
export type LoginRequest = {
  email: string;
  password: string;
};

/** Generado desde el esquema Zod `RefreshTokenRequest`. */
export type RefreshTokenRequest = {
  refreshToken?: string;
};

/** Generado desde el esquema Zod `ChangePasswordRequest`. */
export type ChangePasswordRequest = {
  currentPassword: string;
  newPassword: string;
};

/** Generado desde el esquema Zod `CreateUserRequest`. */
export type CreateUserRequest = {
  nombre: string;
  email: string;
  password: string;
  rol: "admin" | "contador" | "operador" | "consulta";
};

/** Generado desde el esquema Zod `UpdateUserRequest`. */
export type UpdateUserRequest = {
  nombre?: string;
  email?: string;
  password?: string;
  rol?: "admin" | "contador" | "operador" | "consulta";
};

/** Generado desde el esquema Zod `ListUsersQuery`. */
export type ListUsersQuery = {
  page?: number;
  pageSize?: number;
  q?: string;
  rol?: "admin" | "contador" | "operador" | "consulta";
  activo?: "0" | "1";
  sort?: "nombre" | "email" | "rol" | "activo" | "creado";
  order?: "asc" | "desc";
};

/** Generado desde el esquema Zod `ActivoRequest`. */
export type ActivoRequest = {
  activo: boolean;
};

/** Generado desde el esquema Zod `CategoryRequest`. */
export type CategoryRequest = {
  nombre: string;
  codigo?: string;
};

/** Generado desde el esquema Zod `CreateProductRequest`. */
export type CreateProductRequest = {
  sku?: string;
  nombre: string;
  category_id: number;
  precio: number;
  costo?: number;
  stock_minimo?: number;
  maneja_lote?: boolean;
};

/** Generado desde el esquema Zod `UpdateProductRequest`. */
export type UpdateProductRequest = {
  sku?: string;
  nombre?: string;
  category_id?: number;
  precio?: number;
  costo?: number;
  stock_minimo?: number;
  maneja_lote?: boolean;
};

/** Generado desde el esquema Zod `ListProductsQuery`. */
export type ListProductsQuery = {
  page?: number;
  pageSize?: number;
  q?: string;
  ids?: string;
  category_id?: number;
  activo?: "0" | "1";
  bajoStock?: "1";
  sort?: "sku" | "nombre" | "precio" | "stock" | "costo" | "margen";
  order?: "asc" | "desc";
};

/** Generado desde el esquema Zod `NextSkuQuery`. */
export type NextSkuQuery = {
  category_id: number;
};

/** Generado desde el esquema Zod `CreateMovementRequest`. */
export type CreateMovementRequest = {
  product_id: number;
  tipo: "entrada" | "salida";
  cantidad: number;
  costo_unitario?: number;
  motivo?: string;
  lote?: string;
  fecha_vencimiento?: string;
  origen?: "compra" | "venta" | "entrega" | "merma" | "ajuste";
  account_id?: number;
};

/** Generado desde el esquema Zod `ListMovementsQuery`. */
export type ListMovementsQuery = {
  page?: number;
  pageSize?: number;
  product_id?: number;
  tipo?: "entrada" | "salida";
  origen?: "compra" | "venta" | "entrega" | "merma" | "ajuste";
  invoice_id?: number;
  quote_id?: number;
  q?: string;
  desde?: string;
  hasta?: string;
  sort?: "fecha" | "producto" | "tipo" | "origen" | "cantidad" | "costo" | "precio";
  order?: "asc" | "desc";
};

/** Generado desde el esquema Zod `QuoteRequest`. */
export type QuoteRequest = {
  party_id?: number | null;
  customer_nombre: string;
  customer_documento?: string;
  customer_email?: string;
  fecha_validez: string;
  notas?: string;
  items: {
  product_id: number;
  cantidad: number;
  descuento_pct?: number;
  impuesto_pct?: number;
}[];
};

/** Generado desde el esquema Zod `ListQuotesQuery`. */
export type ListQuotesQuery = {
  page?: number;
  pageSize?: number;
  q?: string;
  estado?: "borrador" | "enviado" | "aprobado" | "rechazado" | "entregado" | "vencido";
  desde?: string;
  hasta?: string;
  sort?: "numero" | "cliente" | "total" | "fecha_validez" | "fecha";
  order?: "asc" | "desc";
};

/** Generado desde el esquema Zod `AvailabilityQuery`. */
export type AvailabilityQuery = {
  product_id: IdParam;
};

/** Generado desde el esquema Zod `AccountRequest`. */
export type AccountRequest = {
  nombre: string;
  tipo: "caja" | "banco";
  saldo_inicial?: number;
  activo?: boolean;
};

/** Generado desde el esquema Zod `BudgetLine`. */
export type BudgetLine = {
  finance_category_id: number;
  product_id?: number | null;
  product_category_id?: number | null;
  monto_planeado: number;
};

/** Generado desde el esquema Zod `BudgetRequest`. */
export type BudgetRequest = {
  nombre: string;
  tipo_periodo: "dia" | "semana" | "mes" | "anio";
  fecha_inicio: string;
  fecha_fin: string;
  ingreso_meta?: number;
  alerta_pct?: number;
  lineas?: BudgetLine[];
};

/** Generado desde el esquema Zod `ListBudgetsQuery`. */
export type ListBudgetsQuery = {
  page?: number;
  pageSize?: number;
  q?: string;
  estado?: "borrador" | "activo" | "cerrado";
  tipo_periodo?: "dia" | "semana" | "mes" | "anio";
  desde?: string;
  hasta?: string;
  vigente?: "0" | "1";
  sort?: "nombre" | "periodo" | "inicio" | "estado" | "lineas" | "planeado" | "meta" | "creador";
  order?: "asc" | "desc";
};

/** Generado desde el esquema Zod `TransactionRequest`. */
export type TransactionRequest = {
  tipo: "ingreso" | "gasto" | "activo" | "pasivo";
  monto: number;
  fecha: string;
  finance_category_id: number;
  account_id: number;
  product_id?: number | null;
  descripcion?: string;
};

/** Generado desde el esquema Zod `ListTransactionsQuery`. */
export type ListTransactionsQuery = {
  page?: number;
  pageSize?: number;
  tipo?: "ingreso" | "gasto" | "activo" | "pasivo";
  flujo?: "entrada" | "salida";
  desde?: string;
  hasta?: string;
  finance_category_id?: number;
  account_id?: number;
  product_id?: number;
  quote_id?: number;
  invoice_id?: number;
  sort?: "fecha" | "tipo" | "categoria" | "cuenta" | "producto" | "monto" | "creador";
  order?: "asc" | "desc";
};

/** Generado desde el esquema Zod `SummaryQuery`. */
export type SummaryQuery = {
  desde?: string;
  hasta?: string;
};

/** Generado desde el esquema Zod `CashFlowQuery`. */
export type CashFlowQuery = {
  desde?: string;
  hasta?: string;
  account_id?: number;
};

/** Generado desde el esquema Zod `BalanceQuery`. */
export type BalanceQuery = {
  hasta?: string;
};

/** Generado desde el esquema Zod `ProfitabilityQuery`. */
export type ProfitabilityQuery = {
  desde?: string;
  hasta?: string;
  grupo?: "producto" | "categoria" | "cliente";
};

/** Generado desde el esquema Zod `InventoryAnalyticsQuery`. */
export type InventoryAnalyticsQuery = {
  desde?: string;
  hasta?: string;
  dias_muerto?: number;
};

/** Generado desde el esquema Zod `TrendsQuery`. */
export type TrendsQuery = {
  desde?: string;
  hasta?: string;
};

/** Generado desde el esquema Zod `ReconciliationLine`. */
export type ReconciliationLine = {
  fecha: string;
  descripcion: string;
  referencia?: string;
  monto: number;
  nota?: string;
};

/** Generado desde el esquema Zod `CreateReconciliationRequest`. */
export type CreateReconciliationRequest = {
  account_id: number;
  nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  saldo_extracto_inicial?: number;
  saldo_extracto_final?: number;
  lineas?: ReconciliationLine[];
};

/** Generado desde el esquema Zod `UpdateReconciliationRequest`. */
export type UpdateReconciliationRequest = {
  nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  saldo_extracto_inicial: number;
  saldo_extracto_final: number;
};

/** Generado desde el esquema Zod `ListReconciliationsQuery`. */
export type ListReconciliationsQuery = {
  account_id?: number;
  estado?: "abierta" | "cerrada";
};

/** Generado desde el esquema Zod `ListSuggestionsQuery`. */
export type ListSuggestionsQuery = {
  dias?: number;
};

/** Generado desde el esquema Zod `MatchLineRequest`. */
export type MatchLineRequest = {
  transaction_id: number;
};

/** Generado desde el esquema Zod `IgnoreLineRequest`. */
export type IgnoreLineRequest = {
  nota: string;
};

/** Generado desde el esquema Zod `ReopenReconciliationRequest`. */
export type ReopenReconciliationRequest = {
  motivo: string;
};

/** Generado desde el esquema Zod `InvoiceRequest`. */
export type InvoiceRequest = {
  tipo: "venta" | "compra";
  fecha: string;
  hora_expedicion?: string;
  contraparte: string;
  tipo_documento_adquirente?: "NIT" | "CC" | "CE" | "PASAPORTE" | "OTRO";
  documento?: string;
  prefijo?: string;
  resolucion_numero?: string;
  resolucion_fecha?: string;
  rango_desde?: number;
  rango_hasta?: number;
  orden_compra?: string;
  email?: string;
  notas?: string;
  quote_id?: number | null;
  party_id?: number | null;
  condicion_pago?: "contado" | "credito";
  medio_pago?: "efectivo" | "transferencia" | "tarjeta" | "cheque" | "otro";
  dias_credito?: number;
  fecha_vencimiento?: string | null;
  account_id?: number | null;
  retencion_fuente?: number;
  retencion_iva?: number;
  retencion_ica?: number;
  items: {
  product_id: number;
  cantidad: number;
  precio_unitario: number;
  descripcion?: string;
  unidad_medida?: string;
  descuento_pct?: number;
  impuesto_pct?: number;
  inc_pct?: number;
  otro_impuesto_nombre?: string;
  otro_impuesto_pct?: number;
}[];
};

/** Generado desde el esquema Zod `UpdateInvoiceRequest`. */
export type UpdateInvoiceRequest = {
  tipo?: "venta" | "compra";
  fecha?: string;
  hora_expedicion?: string;
  contraparte?: string;
  tipo_documento_adquirente?: "NIT" | "CC" | "CE" | "PASAPORTE" | "OTRO";
  documento?: string;
  prefijo?: string;
  resolucion_numero?: string;
  resolucion_fecha?: string;
  rango_desde?: number;
  rango_hasta?: number;
  orden_compra?: string;
  email?: string;
  notas?: string;
  quote_id?: number | null;
  party_id?: number | null;
  condicion_pago?: "contado" | "credito";
  medio_pago?: "efectivo" | "transferencia" | "tarjeta" | "cheque" | "otro";
  dias_credito?: number;
  fecha_vencimiento?: string | null;
  account_id?: number | null;
  retencion_fuente?: number;
  retencion_iva?: number;
  retencion_ica?: number;
  items?: {
  product_id: number;
  cantidad: number;
  precio_unitario: number;
  descripcion?: string;
  unidad_medida?: string;
  descuento_pct?: number;
  impuesto_pct?: number;
  inc_pct?: number;
  otro_impuesto_nombre?: string;
  otro_impuesto_pct?: number;
}[];
};

/** Generado desde el esquema Zod `ListInvoicesQuery`. */
export type ListInvoicesQuery = {
  page?: number;
  pageSize?: number;
  tipo?: "venta" | "compra";
  estado?: "borrador" | "confirmada" | "anulada";
  desde?: string;
  hasta?: string;
  q?: string;
  sort?: "numero" | "tipo" | "contraparte" | "estado" | "fecha" | "total" | "creador";
  order?: "asc" | "desc";
};

/** Generado desde el esquema Zod `CreatePaymentRequest`. */
export type CreatePaymentRequest = {
  fecha: string;
  monto: number;
  account_id?: number | null;
  metodo?: "efectivo" | "transferencia" | "tarjeta" | "otro";
  referencia?: string;
  notas?: string;
};

/** Generado desde el esquema Zod `ReceivableQuery`. */
export type ReceivableQuery = {
  page?: number;
  pageSize?: number;
  tipo?: "venta" | "compra";
  estado?: "pendiente" | "parcial" | "pagada" | "vencida";
  q?: string;
  desde?: string;
  hasta?: string;
};

/** Generado desde el esquema Zod `PaymentParams`. */
export type PaymentParams = {
  id: number;
  paymentId: number;
};

/** Generado desde el esquema Zod `AgingQuery`. */
export type AgingQuery = {
  desde?: string;
  hasta?: string;
};

/** Generado desde el esquema Zod `CarteraAlertQuery`. */
export type CarteraAlertQuery = {
  tipo?: "venta" | "compra";
  severidad?: "critica" | "alta" | "media" | "baja";
  incluir_resueltos?: boolean;
  q?: string;
};

/** Generado desde el esquema Zod `FollowupRequest`. */
export type FollowupRequest = {
  estado: "pendiente" | "recordado" | "promesa" | "escalado" | "resuelto";
  nota?: string | null;
  proximo_contacto?: string | null;
};

/** Generado desde el esquema Zod `CreateAdjustmentRequest`. */
export type CreateAdjustmentRequest = {
  tipo: "credito" | "debito";
  fecha: string;
  motivo?: string;
  afecta_stock?: boolean;
  items: {
  invoice_item_id: number;
  cantidad: number;
  precio_unitario?: number;
  descuento_pct?: number;
  impuesto_pct?: number;
}[];
};

/** Generado desde el esquema Zod `AdjustmentParams`. */
export type AdjustmentParams = {
  id: number;
  adjustmentId: number;
};

/** Generado desde el esquema Zod `PurchaseSettingsRequest`. */
export type PurchaseSettingsRequest = {
  umbral_pct: number;
  requiere_adjunto: boolean;
};

/** Generado desde el esquema Zod `PurchaseSettingsResponse`. */
export type PurchaseSettingsResponse = {
  umbral_pct: number;
  requiere_adjunto: boolean;
  id: number;
  updated_by: unknown;
  updated_at: string;
};

/** Generado desde el esquema Zod `LastPriceQuery`. */
export type LastPriceQuery = {
  product_id?: number;
  supplier_key?: string;
};

/** Generado desde el esquema Zod `PriceHistoryQuery`. */
export type PriceHistoryQuery = {
  product_id?: number;
  supplier_key?: string;
  limite?: number;
};

/** Generado desde el esquema Zod `PurchaseAttachmentRequest`. */
export type PurchaseAttachmentRequest = {
  nombre: string;
  contenido_base64: string;
  mime?: string;
};

/** Generado desde el esquema Zod `PurchaseXmlImportRequest`. */
export type PurchaseXmlImportRequest = {
  nombre?: string;
  contenido_base64: string;
  fecha?: string;
};

/** Generado desde el esquema Zod `PurchaseXmlImportResponse`. */
export type PurchaseXmlImportResponse = {
  id: number;
  numero: string;
  adjunto_id: number;
  lineas_importadas: number;
  total_declarado: unknown;
  validacion: PurchaseValidationResponse;
};

/** Generado desde el esquema Zod `AttachmentParams`. */
export type AttachmentParams = {
  id: number;
  adjuntoId: number;
};

/** Generado desde el esquema Zod `ApprovalDecisionRequest`. */
export type ApprovalDecisionRequest = {
  motivo?: string;
};

/** Generado desde el esquema Zod `PurchaseApprovalResponse`. */
export type PurchaseApprovalResponse = {
  id: number;
  invoice_id: number;
  estado: "pendiente" | "aprobada" | "rechazada" | "invalida";
  motivo: unknown;
  solicitada_por: number;
  revisada_por: unknown;
  revisada_at: unknown;
  created_at: string;
};

/** Generado desde el esquema Zod `ApprovalLookupResponse`. */
export type ApprovalLookupResponse = {
  aprobacion: PurchaseApprovalResponse | null;
};

/** Generado desde el esquema Zod `PurchaseValidationResponse`. */
export type PurchaseValidationResponse = {
  tipo: "venta" | "compra";
  estado: string;
  puede_confirmar: boolean;
  bloqueos: {
  codigo: string;
  mensaje: string;
  detalles?: Record<string, unknown>;
}[];
  proveedor_key?: unknown;
  requiere_aprobacion?: boolean;
  aprobacion?: {
  id: number;
  estado: string;
} | null;
  umbral_pct?: number;
  tiene_adjunto?: boolean;
  total_xml?: unknown;
  lineas?: {
  product_id: number;
  precio_unitario?: number;
  precio_anterior?: number;
  variacion_pct?: number;
}[];
};

/** Generado desde el esquema Zod `LastPriceResponse`. */
export type LastPriceResponse = {
  product_id: number;
  sku: string;
  producto: string;
  supplier_key: string;
  precio_unitario: number;
  invoice_id: unknown;
  confirmed_at: unknown;
}[];

/** Generado desde el esquema Zod `PriceHistoryResponse`. */
export type PriceHistoryResponse = {
  id: number;
  product_id: number;
  sku: string;
  producto: string;
  supplier_key: string;
  precio_unitario: number;
  precio_anterior: unknown;
  variacion_pct: unknown;
  invoice_id: unknown;
  origen: string;
  created_at: string;
  created_by: unknown;
}[];

/** Generado desde el esquema Zod `AttachmentResponse`. */
export type AttachmentResponse = {
  id: number;
  nombre: string;
  mime: string;
  tamano_bytes: number;
  created_at: string;
};

/** Generado desde el esquema Zod `AttachmentListResponse`. */
export type AttachmentListResponse = AttachmentResponse[];

/** Generado desde el esquema Zod `CreateThirdPartyRequest`. */
export type CreateThirdPartyRequest = {
  tipo?: "cliente" | "proveedor" | "ambos";
  tipo_documento?: "NIT" | "CC" | "CE" | "PASAPORTE" | "OTRO";
  documento?: string | null;
  nombre: string;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  ciudad?: string | null;
  condicion_pago?: "contado" | "credito";
  dias_credito?: number;
  notas?: string | null;
  activo?: boolean;
};

/** Generado desde el esquema Zod `UpdateThirdPartyRequest`. */
export type UpdateThirdPartyRequest = {
  tipo?: "cliente" | "proveedor" | "ambos";
  tipo_documento?: "NIT" | "CC" | "CE" | "PASAPORTE" | "OTRO";
  documento?: string | null;
  nombre?: string;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  ciudad?: string | null;
  condicion_pago?: "contado" | "credito";
  dias_credito?: number;
  notas?: string | null;
  activo?: boolean;
};

/** Generado desde el esquema Zod `ListThirdPartiesQuery`. */
export type ListThirdPartiesQuery = {
  page?: number;
  pageSize?: number;
  q?: string;
  tipo?: "cliente" | "proveedor" | "ambos";
  activo?: number;
};

/** Generado desde el esquema Zod `CreateClosureRequest`. */
export type CreateClosureRequest = {
  nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
};

/** Generado desde el esquema Zod `ReopenClosureRequest`. */
export type ReopenClosureRequest = {
  motivo: string;
};

/** Generado desde el esquema Zod `FiscalYearRequest`. */
export type FiscalYearRequest = {
  anio: AnioParam;
};

/** Generado desde el esquema Zod `FiscalYearParams`. */
export type FiscalYearParams = {
  anio: number;
};

/** Generado desde el esquema Zod `AuditQuery`. */
export type AuditQuery = {
  page?: number;
  pageSize?: number;
  entidad?: "budget" | "transaction" | "account" | "payment" | "period_closure" | "invoice" | "invoice_adjustment" | "bank_reconciliation" | "receivable_followup" | "company_settings" | "stock_movement" | "auth";
  entidad_id?: number;
  accion?: string;
  user_id?: number;
  desde?: string;
  hasta?: string;
};

/** Generado desde el esquema Zod `CompanyRequest`. */
export type CompanyRequest = {
  nombre: string;
  eslogan?: string | null;
  nit?: string | null;
  regimen?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  celular?: string | null;
  email?: string | null;
  web?: string | null;
  logo_url?: string | null;
};

/** Generado desde el esquema Zod `ListErrorEventsQuery`. */
export type ListErrorEventsQuery = {
  limite?: number;
  soloPendientes: boolean;
};

/** Generado desde el esquema Zod `ErrorEventResponse`. */
export type ErrorEventResponse = {
  id: IdParam;
  request_id: unknown;
  nivel: string;
  mensaje: string;
  ruta: unknown;
  detalle: unknown;
  created_at: string;
  reviewed_at: unknown;
  reviewed_by: IdParam | null;
};

/** Generado desde el esquema Zod `ErrorEventListResponse`. */
export type ErrorEventListResponse = {
  data: ErrorEventResponse[];
  total: number;
  limite: number;
};

/** Generado desde el esquema Zod `ReviewErrorParams`. */
export type ReviewErrorParams = {
  id: IdParam;
};

/** Generado desde el esquema Zod `ReviewErrorResponse`. */
export type ReviewErrorResponse = {
  message: string;
};

/** Generado desde el esquema Zod `ListNotificationsQuery`. */
export type ListNotificationsQuery = {
  tipo?: "stock" | "aprobacion" | "cobro" | "cotizacion";
  soloNoLeidas?: boolean;
  limite?: number;
};

/** Generado desde el esquema Zod `StreamQuery`. */
export type StreamQuery = {
  tipo?: "stock" | "aprobacion" | "cobro" | "cotizacion";
};

/** Generado desde el esquema Zod `NotificationResponse`. */
export type NotificationResponse = {
  id: number;
  tipo: "stock" | "aprobacion" | "cobro" | "cotizacion";
  titulo: string;
  cuerpo: unknown;
  href: unknown;
  leido: boolean;
  leido_at: unknown;
  created_at: string;
  updated_at: string;
};

/** Generado desde el esquema Zod `NotificationListResponse`. */
export type NotificationListResponse = {
  no_leidas: number;
  items: NotificationResponse[];
};

/** Generado desde el esquema Zod `NotificationParams`. */
export type NotificationParams = {
  id: number;
};

/** Generado desde el esquema Zod `MarkReadResponse`. */
export type MarkReadResponse = {
  id: number;
  leido_at: unknown;
};

/** Generado desde el esquema Zod `MarkAllReadResponse`. */
export type MarkAllReadResponse = {
  marcadas: number;
};

/** Generado desde el esquema Zod `PreferencesRequest`. */
export type PreferencesRequest = {
  stock?: boolean;
  aprobacion?: boolean;
  cobro?: boolean;
};

/** Generado desde el esquema Zod `PreferencesResponse`. */
export type PreferencesResponse = {
  stock?: boolean;
  aprobacion?: boolean;
  cobro?: boolean;
  cotizacion?: boolean;
};

/** Generado desde el esquema Zod `SendInvoiceEmailRequest`. */
export type SendInvoiceEmailRequest = {
  destinatario: string;
};

/** Generado desde el esquema Zod `OutboxParams`. */
export type OutboxParams = {
  id: number;
};

/** Generado desde el esquema Zod `OutboxMessage`. */
export type OutboxMessage = {
  id: number;
  invoice_id: unknown;
  destinatario: string;
  asunto: string;
  cuerpo: string;
  estado: "pendiente" | "enviado" | "error";
  intentos: number;
  ultimo_error: unknown;
  created_at: string;
  sent_at: unknown;
};

/** Generado desde el esquema Zod `OutboxListResponse`. */
export type OutboxListResponse = RetryEmailResponse[];

/** Generado desde el esquema Zod `OutboxResponse`. */
export type OutboxResponse = {
  id: number;
  invoice_id: unknown;
  destinatario: string;
  asunto: string;
  cuerpo: string;
  estado: "pendiente" | "enviado" | "error";
  intentos: number;
  ultimo_error: unknown;
  created_at: string;
  sent_at: unknown;
};

/** Generado desde el esquema Zod `RetryEmailResponse`. */
export type RetryEmailResponse = {
  id: number;
  invoice_id: unknown;
  destinatario: string;
  asunto: string;
  cuerpo: string;
  estado: "pendiente" | "enviado" | "error";
  intentos: number;
  ultimo_error: unknown;
  created_at: string;
  sent_at: unknown;
};

/** Generado desde el esquema Zod `InboundImportRequest`. */
export type InboundImportRequest = {
  remitente: string;
  asunto?: string;
  nombre_archivo: string;
  contenido_base64: string;
};

/** Generado desde el esquema Zod `InboundImportResponse`. */
export type InboundImportResponse = {
  invoice_id: number;
  numero: string;
  mensaje: string;
  adjuntos: {
  id: number;
  nombre: string;
  mime: string;
  tamano_bytes: number;
}[];
};

/** Generado desde el esquema Zod `HealthResponse`. */
export type HealthResponse = {
  status: "ok";
  uptime_seconds: number;
  db: {
  status: "ok";
  latency_ms: number;
};
};

/** Generado desde el esquema Zod `AuthUserResponse`. */
export type AuthUserResponse = {
  id: IdParam;
  nombre: string;
  email: string;
  rol: "admin" | "contador" | "operador" | "consulta";
};

/** Generado desde el esquema Zod `LoginResponse`. */
export type LoginResponse = {
  token: string;
  refreshToken: string;
  csrfToken: string;
  user: AuthUserResponse;
};

/** Generado desde el esquema Zod `MessageResponse`. */
export type MessageResponse = {
  message: string;
};

/** Generado desde el esquema Zod `IdResponse`. */
export type IdResponse = {
  id: IdParam;
};

/** Generado desde el esquema Zod `SkuResponse`. */
export type SkuResponse = {
  sku: string;
};

/** Generado desde el esquema Zod `ProductResponse`. */
export type ProductResponse = {
  id: IdParam;
  sku: string;
  nombre: string;
  category_id: IdParam;
  categoria: string;
  precio: number;
  costo: unknown;
  costo_promedio: unknown;
  stock_actual: number;
  stock_minimo: number;
  maneja_lote: unknown;
  activo: unknown;
  created_at: unknown;
};

/** Generado desde el esquema Zod `IdStockResponse`. */
export type IdStockResponse = {
  id: IdParam;
  stock_actual: number;
  costo_unitario?: number;
  precio_unitario?: number;
};

/** Generado desde el esquema Zod `ErrorResponse`. */
export type ErrorResponse = {
  message: string;
};

/** Generado desde el esquema Zod `ValidationErrorResponse`. */
export type ValidationErrorResponse = {
  message: string;
  errors: Record<string, unknown>[];
};

/** Todas las operaciones publicadas por el servidor, con o sin cuerpo. */
export type ApiRoutes =
  | "GET /api/health"
  | "GET /api/auth/me"
  | "POST /api/auth/login"
  | "POST /api/auth/refresh"
  | "POST /api/auth/logout"
  | "PUT /api/auth/password"
  | "GET /api/users"
  | "POST /api/users"
  | "PUT /api/users/{id}"
  | "PATCH /api/users/{id}/activo"
  | "GET /api/categories"
  | "POST /api/categories"
  | "PUT /api/categories/{id}"
  | "DELETE /api/categories/{id}"
  | "GET /api/products"
  | "POST /api/products"
  | "GET /api/products/next-sku"
  | "PUT /api/products/{id}"
  | "PATCH /api/products/{id}/activo"
  | "GET /api/movements"
  | "POST /api/movements"
  | "GET /api/dashboard"
  | "GET /api/quotes"
  | "POST /api/quotes"
  | "GET /api/quotes/{id}"
  | "PUT /api/quotes/{id}"
  | "DELETE /api/quotes/{id}"
  | "POST /api/quotes/{id}/duplicate"
  | "POST /api/quotes/{id}/send"
  | "POST /api/quotes/{id}/approve"
  | "POST /api/quotes/{id}/reject"
  | "GET /api/quotes/{id}/history"
  | "POST /api/quotes/{id}/deliver"
  | "GET /api/finance/availability"
  | "GET /api/finance/accounts"
  | "POST /api/finance/accounts"
  | "PUT /api/finance/accounts/{id}"
  | "DELETE /api/finance/accounts/{id}"
  | "GET /api/finance/categories"
  | "GET /api/finance/budgets"
  | "POST /api/finance/budgets"
  | "GET /api/finance/budgets/{id}"
  | "PUT /api/finance/budgets/{id}"
  | "DELETE /api/finance/budgets/{id}"
  | "POST /api/finance/budgets/{id}/activate"
  | "POST /api/finance/budgets/{id}/close"
  | "GET /api/finance/transactions"
  | "POST /api/finance/transactions"
  | "POST /api/finance/transactions/{id}/reverse"
  | "GET /api/finance/reconciliations"
  | "POST /api/finance/reconciliations"
  | "GET /api/finance/reconciliations/{id}"
  | "PUT /api/finance/reconciliations/{id}"
  | "GET /api/finance/reconciliations/{id}/suggestions"
  | "POST /api/finance/reconciliations/{id}/lines"
  | "PUT /api/finance/reconciliations/{id}/lines/{lineId}"
  | "DELETE /api/finance/reconciliations/{id}/lines/{lineId}"
  | "POST /api/finance/reconciliations/{id}/lines/{lineId}/match"
  | "POST /api/finance/reconciliations/{id}/lines/{lineId}/unmatch"
  | "POST /api/finance/reconciliations/{id}/lines/{lineId}/ignore"
  | "POST /api/finance/reconciliations/{id}/close"
  | "POST /api/finance/reconciliations/{id}/reopen"
  | "GET /api/finance/suggestions"
  | "GET /api/finance/summary"
  | "GET /api/finance/pnl"
  | "GET /api/finance/cash-flow"
  | "GET /api/finance/balance"
  | "GET /api/finance/profitability"
  | "GET /api/finance/inventory-analytics"
  | "GET /api/finance/quotes-funnel"
  | "GET /api/finance/trends"
  | "GET /api/finance/data-health"
  | "GET /api/invoices/{id}/validacion-compra"
  | "POST /api/invoices/{id}/solicitar-aprobacion"
  | "GET /api/invoices/{id}/aprobacion"
  | "POST /api/invoices/{id}/adjuntos"
  | "GET /api/invoices/{id}/adjuntos"
  | "GET /api/invoices/{id}/adjuntos/{adjuntoId}"
  | "DELETE /api/invoices/{id}/adjuntos/{adjuntoId}"
  | "GET /api/invoices/cartera"
  | "GET /api/invoices/cartera/aging"
  | "GET /api/invoices/cartera/alertas"
  | "PUT /api/invoices/cartera/alertas/{id}/seguimiento"
  | "GET /api/invoices/{id}/payments"
  | "POST /api/invoices/{id}/payments"
  | "POST /api/invoices/{id}/payments/{paymentId}/anular"
  | "GET /api/invoices/accounts"
  | "GET /api/invoices/{id}/notas"
  | "POST /api/invoices/{id}/notas"
  | "POST /api/invoices/{id}/notas/{adjustmentId}/anular"
  | "GET /api/invoices"
  | "POST /api/invoices"
  | "GET /api/invoices/{id}/xml-dian"
  | "POST /api/invoices/{id}/enviar-correo"
  | "GET /api/invoices/{id}"
  | "PUT /api/invoices/{id}"
  | "DELETE /api/invoices/{id}"
  | "POST /api/invoices/{id}/confirmar"
  | "POST /api/invoices/{id}/anular"
  | "GET /api/purchase-prices/settings"
  | "PUT /api/purchase-prices/settings"
  | "POST /api/purchase-prices/importar-xml"
  | "GET /api/purchase-prices/last"
  | "GET /api/purchase-prices/history"
  | "POST /api/purchase-prices/approvals/{id}/aprobar"
  | "POST /api/purchase-prices/approvals/{id}/rechazar"
  | "GET /api/third-parties"
  | "POST /api/third-parties"
  | "GET /api/third-parties/{id}"
  | "PUT /api/third-parties/{id}"
  | "DELETE /api/third-parties/{id}"
  | "GET /api/period-closures"
  | "POST /api/period-closures"
  | "GET /api/period-closures/{id}"
  | "GET /api/period-closures/ejercicios/{anio}/preview"
  | "POST /api/period-closures/ejercicios"
  | "POST /api/period-closures/{id}/reabrir"
  | "GET /api/audit"
  | "GET /api/company"
  | "PUT /api/company"
  | "GET /api/correo/bandeja"
  | "GET /api/correo/{id}"
  | "POST /api/correo/{id}/reenviar"
  | "POST /api/correo-entrante/importar"
  | "GET /api/notificaciones"
  | "GET /api/notificaciones/stream"
  | "GET /api/notificaciones/preferencias"
  | "PUT /api/notificaciones/preferencias"
  | "POST /api/notificaciones/leer-todas"
  | "POST /api/notificaciones/{id}/leido"
  | "GET /api/error-events"
  | "POST /api/error-events/{id}/revisar"
  | "GET /api/metrics"
  | "GET /api/metrics/prometheus";

/** Cuerpo esperado por cada operación que acepta JSON. */
export interface ApiRequests {
  "POST /api/auth/login": LoginRequest;
  "POST /api/auth/refresh": RefreshTokenRequest;
  "POST /api/auth/logout": RefreshTokenRequest;
  "PUT /api/auth/password": ChangePasswordRequest;
  "POST /api/users": CreateUserRequest;
  "PUT /api/users/{id}": UpdateUserRequest;
  "PATCH /api/users/{id}/activo": ActivoRequest;
  "POST /api/categories": CategoryRequest;
  "PUT /api/categories/{id}": CategoryRequest;
  "POST /api/products": CreateProductRequest;
  "PUT /api/products/{id}": UpdateProductRequest;
  "PATCH /api/products/{id}/activo": ActivoRequest;
  "POST /api/movements": CreateMovementRequest;
  "POST /api/quotes": QuoteRequest;
  "PUT /api/quotes/{id}": QuoteRequest;
  "POST /api/finance/accounts": AccountRequest;
  "PUT /api/finance/accounts/{id}": AccountRequest;
  "POST /api/finance/budgets": BudgetRequest;
  "PUT /api/finance/budgets/{id}": BudgetRequest;
  "POST /api/finance/transactions": TransactionRequest;
  "POST /api/finance/reconciliations": CreateReconciliationRequest;
  "PUT /api/finance/reconciliations/{id}": UpdateReconciliationRequest;
  "POST /api/finance/reconciliations/{id}/lines": ReconciliationLine;
  "PUT /api/finance/reconciliations/{id}/lines/{lineId}": ReconciliationLine;
  "POST /api/finance/reconciliations/{id}/lines/{lineId}/match": MatchLineRequest;
  "POST /api/finance/reconciliations/{id}/lines/{lineId}/ignore": IgnoreLineRequest;
  "POST /api/finance/reconciliations/{id}/reopen": ReopenReconciliationRequest;
  "POST /api/invoices/{id}/adjuntos": PurchaseAttachmentRequest;
  "PUT /api/invoices/cartera/alertas/{id}/seguimiento": FollowupRequest;
  "POST /api/invoices/{id}/payments": CreatePaymentRequest;
  "POST /api/invoices/{id}/notas": CreateAdjustmentRequest;
  "POST /api/invoices": InvoiceRequest;
  "POST /api/invoices/{id}/enviar-correo": SendInvoiceEmailRequest;
  "PUT /api/invoices/{id}": UpdateInvoiceRequest;
  "PUT /api/purchase-prices/settings": PurchaseSettingsRequest;
  "POST /api/purchase-prices/importar-xml": PurchaseXmlImportRequest;
  "POST /api/purchase-prices/approvals/{id}/aprobar": ApprovalDecisionRequest;
  "POST /api/purchase-prices/approvals/{id}/rechazar": ApprovalDecisionRequest;
  "POST /api/third-parties": CreateThirdPartyRequest;
  "PUT /api/third-parties/{id}": UpdateThirdPartyRequest;
  "POST /api/period-closures": CreateClosureRequest;
  "POST /api/period-closures/ejercicios": FiscalYearRequest;
  "POST /api/period-closures/{id}/reabrir": ReopenClosureRequest;
  "PUT /api/company": CompanyRequest;
  "POST /api/correo-entrante/importar": InboundImportRequest;
  "PUT /api/notificaciones/preferencias": PreferencesRequest;
}

/** Respuesta correcta de las operaciones con esquema verificado en el servidor. */
export type ApiResponses = {
  "GET /api/health": HealthResponse;
  "GET /api/auth/me": AuthUserResponse;
  "POST /api/auth/login": LoginResponse;
  "POST /api/auth/refresh": LoginResponse;
  "PUT /api/auth/password": MessageResponse;
  "POST /api/users": IdResponse;
  "PUT /api/users/{id}": MessageResponse;
  "PATCH /api/users/{id}/activo": MessageResponse;
  "POST /api/categories": IdResponse;
  "PUT /api/categories/{id}": MessageResponse;
  "DELETE /api/categories/{id}": MessageResponse;
  "GET /api/products": ProductResponse;
  "POST /api/products": IdResponse;
  "GET /api/products/next-sku": SkuResponse;
  "PUT /api/products/{id}": MessageResponse;
  "PATCH /api/products/{id}/activo": MessageResponse;
  "POST /api/movements": IdStockResponse;
  "GET /api/invoices/{id}/validacion-compra": PurchaseValidationResponse;
  "POST /api/invoices/{id}/solicitar-aprobacion": PurchaseApprovalResponse;
  "GET /api/invoices/{id}/aprobacion": ApprovalLookupResponse;
  "POST /api/invoices/{id}/adjuntos": AttachmentResponse;
  "GET /api/invoices/{id}/adjuntos": AttachmentListResponse;
  "DELETE /api/invoices/{id}/adjuntos/{adjuntoId}": IdResponse;
  "POST /api/invoices/{id}/enviar-correo": OutboxResponse;
  "GET /api/purchase-prices/settings": PurchaseSettingsResponse;
  "PUT /api/purchase-prices/settings": PurchaseSettingsResponse;
  "POST /api/purchase-prices/importar-xml": PurchaseXmlImportResponse;
  "GET /api/purchase-prices/last": LastPriceResponse;
  "GET /api/purchase-prices/history": PriceHistoryResponse;
  "POST /api/purchase-prices/approvals/{id}/aprobar": PurchaseApprovalResponse;
  "POST /api/purchase-prices/approvals/{id}/rechazar": PurchaseApprovalResponse;
  "POST /api/third-parties": IdResponse;
  "GET /api/correo/bandeja": OutboxListResponse;
  "GET /api/correo/{id}": OutboxResponse;
  "POST /api/correo/{id}/reenviar": RetryEmailResponse;
  "POST /api/correo-entrante/importar": InboundImportResponse;
  "GET /api/notificaciones": NotificationListResponse;
  "GET /api/notificaciones/preferencias": PreferencesResponse;
  "PUT /api/notificaciones/preferencias": PreferencesResponse;
  "POST /api/notificaciones/leer-todas": MarkAllReadResponse;
  "POST /api/notificaciones/{id}/leido": MarkReadResponse;
  "GET /api/error-events": ErrorEventListResponse;
  "POST /api/error-events/{id}/revisar": ReviewErrorResponse;
};

/** Operaciones que aceptan cuerpo JSON; lo usa `apiRequest` en runtime. */
export const apiRoutesWithBody: ReadonlySet<ApiRoutes> = new Set<ApiRoutes>([
  "POST /api/auth/login",
  "POST /api/auth/refresh",
  "POST /api/auth/logout",
  "PUT /api/auth/password",
  "POST /api/users",
  "PUT /api/users/{id}",
  "PATCH /api/users/{id}/activo",
  "POST /api/categories",
  "PUT /api/categories/{id}",
  "POST /api/products",
  "PUT /api/products/{id}",
  "PATCH /api/products/{id}/activo",
  "POST /api/movements",
  "POST /api/quotes",
  "PUT /api/quotes/{id}",
  "POST /api/finance/accounts",
  "PUT /api/finance/accounts/{id}",
  "POST /api/finance/budgets",
  "PUT /api/finance/budgets/{id}",
  "POST /api/finance/transactions",
  "POST /api/finance/reconciliations",
  "PUT /api/finance/reconciliations/{id}",
  "POST /api/finance/reconciliations/{id}/lines",
  "PUT /api/finance/reconciliations/{id}/lines/{lineId}",
  "POST /api/finance/reconciliations/{id}/lines/{lineId}/match",
  "POST /api/finance/reconciliations/{id}/lines/{lineId}/ignore",
  "POST /api/finance/reconciliations/{id}/reopen",
  "POST /api/invoices/{id}/adjuntos",
  "PUT /api/invoices/cartera/alertas/{id}/seguimiento",
  "POST /api/invoices/{id}/payments",
  "POST /api/invoices/{id}/notas",
  "POST /api/invoices",
  "POST /api/invoices/{id}/enviar-correo",
  "PUT /api/invoices/{id}",
  "PUT /api/purchase-prices/settings",
  "POST /api/purchase-prices/importar-xml",
  "POST /api/purchase-prices/approvals/{id}/aprobar",
  "POST /api/purchase-prices/approvals/{id}/rechazar",
  "POST /api/third-parties",
  "PUT /api/third-parties/{id}",
  "POST /api/period-closures",
  "POST /api/period-closures/ejercicios",
  "POST /api/period-closures/{id}/reabrir",
  "PUT /api/company",
  "POST /api/correo-entrante/importar",
  "PUT /api/notificaciones/preferencias",
]);

export type ApiOperationId =
  | "getApiHealth"
  | "getApiAuthMe"
  | "postApiAuthLogin"
  | "postApiAuthRefresh"
  | "postApiAuthLogout"
  | "putApiAuthPassword"
  | "getApiUsers"
  | "postApiUsers"
  | "putApiUsersId"
  | "patchApiUsersIdActivo"
  | "getApiCategories"
  | "postApiCategories"
  | "putApiCategoriesId"
  | "deleteApiCategoriesId"
  | "getApiProducts"
  | "postApiProducts"
  | "getApiProductsNextSku"
  | "putApiProductsId"
  | "patchApiProductsIdActivo"
  | "getApiMovements"
  | "postApiMovements"
  | "getApiDashboard"
  | "getApiQuotes"
  | "postApiQuotes"
  | "getApiQuotesId"
  | "putApiQuotesId"
  | "deleteApiQuotesId"
  | "postApiQuotesIdDuplicate"
  | "postApiQuotesIdSend"
  | "postApiQuotesIdApprove"
  | "postApiQuotesIdReject"
  | "getApiQuotesIdHistory"
  | "postApiQuotesIdDeliver"
  | "getApiFinanceAvailability"
  | "getApiFinanceAccounts"
  | "postApiFinanceAccounts"
  | "putApiFinanceAccountsId"
  | "deleteApiFinanceAccountsId"
  | "getApiFinanceCategories"
  | "getApiFinanceBudgets"
  | "postApiFinanceBudgets"
  | "getApiFinanceBudgetsId"
  | "putApiFinanceBudgetsId"
  | "deleteApiFinanceBudgetsId"
  | "postApiFinanceBudgetsIdActivate"
  | "postApiFinanceBudgetsIdClose"
  | "getApiFinanceTransactions"
  | "postApiFinanceTransactions"
  | "postApiFinanceTransactionsIdReverse"
  | "getApiFinanceReconciliations"
  | "postApiFinanceReconciliations"
  | "getApiFinanceReconciliationsId"
  | "putApiFinanceReconciliationsId"
  | "getApiFinanceReconciliationsIdSuggestions"
  | "postApiFinanceReconciliationsIdLines"
  | "putApiFinanceReconciliationsIdLinesLineId"
  | "deleteApiFinanceReconciliationsIdLinesLineId"
  | "postApiFinanceReconciliationsIdLinesLineIdMatch"
  | "postApiFinanceReconciliationsIdLinesLineIdUnmatch"
  | "postApiFinanceReconciliationsIdLinesLineIdIgnore"
  | "postApiFinanceReconciliationsIdClose"
  | "postApiFinanceReconciliationsIdReopen"
  | "getApiFinanceSuggestions"
  | "getApiFinanceSummary"
  | "getApiFinancePnl"
  | "getApiFinanceCashFlow"
  | "getApiFinanceBalance"
  | "getApiFinanceProfitability"
  | "getApiFinanceInventoryAnalytics"
  | "getApiFinanceQuotesFunnel"
  | "getApiFinanceTrends"
  | "getApiFinanceDataHealth"
  | "getApiInvoicesIdValidacionCompra"
  | "postApiInvoicesIdSolicitarAprobacion"
  | "getApiInvoicesIdAprobacion"
  | "postApiInvoicesIdAdjuntos"
  | "getApiInvoicesIdAdjuntos"
  | "getApiInvoicesIdAdjuntosAdjuntoId"
  | "deleteApiInvoicesIdAdjuntosAdjuntoId"
  | "getApiInvoicesCartera"
  | "getApiInvoicesCarteraAging"
  | "getApiInvoicesCarteraAlertas"
  | "putApiInvoicesCarteraAlertasIdSeguimiento"
  | "getApiInvoicesIdPayments"
  | "postApiInvoicesIdPayments"
  | "postApiInvoicesIdPaymentsPaymentIdAnular"
  | "getApiInvoicesAccounts"
  | "getApiInvoicesIdNotas"
  | "postApiInvoicesIdNotas"
  | "postApiInvoicesIdNotasAdjustmentIdAnular"
  | "getApiInvoices"
  | "postApiInvoices"
  | "getApiInvoicesIdXmlDian"
  | "postApiInvoicesIdEnviarCorreo"
  | "getApiInvoicesId"
  | "putApiInvoicesId"
  | "deleteApiInvoicesId"
  | "postApiInvoicesIdConfirmar"
  | "postApiInvoicesIdAnular"
  | "getApiPurchasePricesSettings"
  | "putApiPurchasePricesSettings"
  | "postApiPurchasePricesImportarXml"
  | "getApiPurchasePricesLast"
  | "getApiPurchasePricesHistory"
  | "postApiPurchasePricesApprovalsIdAprobar"
  | "postApiPurchasePricesApprovalsIdRechazar"
  | "getApiThirdParties"
  | "postApiThirdParties"
  | "getApiThirdPartiesId"
  | "putApiThirdPartiesId"
  | "deleteApiThirdPartiesId"
  | "getApiPeriodClosures"
  | "postApiPeriodClosures"
  | "getApiPeriodClosuresId"
  | "getApiPeriodClosuresEjerciciosAnioPreview"
  | "postApiPeriodClosuresEjercicios"
  | "postApiPeriodClosuresIdReabrir"
  | "getApiAudit"
  | "getApiCompany"
  | "putApiCompany"
  | "getApiCorreoBandeja"
  | "getApiCorreoId"
  | "postApiCorreoIdReenviar"
  | "postApiCorreoEntranteImportar"
  | "getApiNotificaciones"
  | "getApiNotificacionesStream"
  | "getApiNotificacionesPreferencias"
  | "putApiNotificacionesPreferencias"
  | "postApiNotificacionesLeerTodas"
  | "postApiNotificacionesIdLeido"
  | "getApiErrorEvents"
  | "postApiErrorEventsIdRevisar"
  | "getApiMetrics"
  | "getApiMetricsPrometheus";

/** Puntos de entrada de la API, con la misma ruta que publica el servidor. */
export const apiEndpoints = {
  "getApiHealth": { method: "GET", path: "/api/health" },
  "getApiAuthMe": { method: "GET", path: "/api/auth/me" },
  "postApiAuthLogin": { method: "POST", path: "/api/auth/login" },
  "postApiAuthRefresh": { method: "POST", path: "/api/auth/refresh" },
  "postApiAuthLogout": { method: "POST", path: "/api/auth/logout" },
  "putApiAuthPassword": { method: "PUT", path: "/api/auth/password" },
  "getApiUsers": { method: "GET", path: "/api/users" },
  "postApiUsers": { method: "POST", path: "/api/users" },
  "putApiUsersId": { method: "PUT", path: "/api/users/{id}" },
  "patchApiUsersIdActivo": { method: "PATCH", path: "/api/users/{id}/activo" },
  "getApiCategories": { method: "GET", path: "/api/categories" },
  "postApiCategories": { method: "POST", path: "/api/categories" },
  "putApiCategoriesId": { method: "PUT", path: "/api/categories/{id}" },
  "deleteApiCategoriesId": { method: "DELETE", path: "/api/categories/{id}" },
  "getApiProducts": { method: "GET", path: "/api/products" },
  "postApiProducts": { method: "POST", path: "/api/products" },
  "getApiProductsNextSku": { method: "GET", path: "/api/products/next-sku" },
  "putApiProductsId": { method: "PUT", path: "/api/products/{id}" },
  "patchApiProductsIdActivo": { method: "PATCH", path: "/api/products/{id}/activo" },
  "getApiMovements": { method: "GET", path: "/api/movements" },
  "postApiMovements": { method: "POST", path: "/api/movements" },
  "getApiDashboard": { method: "GET", path: "/api/dashboard" },
  "getApiQuotes": { method: "GET", path: "/api/quotes" },
  "postApiQuotes": { method: "POST", path: "/api/quotes" },
  "getApiQuotesId": { method: "GET", path: "/api/quotes/{id}" },
  "putApiQuotesId": { method: "PUT", path: "/api/quotes/{id}" },
  "deleteApiQuotesId": { method: "DELETE", path: "/api/quotes/{id}" },
  "postApiQuotesIdDuplicate": { method: "POST", path: "/api/quotes/{id}/duplicate" },
  "postApiQuotesIdSend": { method: "POST", path: "/api/quotes/{id}/send" },
  "postApiQuotesIdApprove": { method: "POST", path: "/api/quotes/{id}/approve" },
  "postApiQuotesIdReject": { method: "POST", path: "/api/quotes/{id}/reject" },
  "getApiQuotesIdHistory": { method: "GET", path: "/api/quotes/{id}/history" },
  "postApiQuotesIdDeliver": { method: "POST", path: "/api/quotes/{id}/deliver" },
  "getApiFinanceAvailability": { method: "GET", path: "/api/finance/availability" },
  "getApiFinanceAccounts": { method: "GET", path: "/api/finance/accounts" },
  "postApiFinanceAccounts": { method: "POST", path: "/api/finance/accounts" },
  "putApiFinanceAccountsId": { method: "PUT", path: "/api/finance/accounts/{id}" },
  "deleteApiFinanceAccountsId": { method: "DELETE", path: "/api/finance/accounts/{id}" },
  "getApiFinanceCategories": { method: "GET", path: "/api/finance/categories" },
  "getApiFinanceBudgets": { method: "GET", path: "/api/finance/budgets" },
  "postApiFinanceBudgets": { method: "POST", path: "/api/finance/budgets" },
  "getApiFinanceBudgetsId": { method: "GET", path: "/api/finance/budgets/{id}" },
  "putApiFinanceBudgetsId": { method: "PUT", path: "/api/finance/budgets/{id}" },
  "deleteApiFinanceBudgetsId": { method: "DELETE", path: "/api/finance/budgets/{id}" },
  "postApiFinanceBudgetsIdActivate": { method: "POST", path: "/api/finance/budgets/{id}/activate" },
  "postApiFinanceBudgetsIdClose": { method: "POST", path: "/api/finance/budgets/{id}/close" },
  "getApiFinanceTransactions": { method: "GET", path: "/api/finance/transactions" },
  "postApiFinanceTransactions": { method: "POST", path: "/api/finance/transactions" },
  "postApiFinanceTransactionsIdReverse": { method: "POST", path: "/api/finance/transactions/{id}/reverse" },
  "getApiFinanceReconciliations": { method: "GET", path: "/api/finance/reconciliations" },
  "postApiFinanceReconciliations": { method: "POST", path: "/api/finance/reconciliations" },
  "getApiFinanceReconciliationsId": { method: "GET", path: "/api/finance/reconciliations/{id}" },
  "putApiFinanceReconciliationsId": { method: "PUT", path: "/api/finance/reconciliations/{id}" },
  "getApiFinanceReconciliationsIdSuggestions": { method: "GET", path: "/api/finance/reconciliations/{id}/suggestions" },
  "postApiFinanceReconciliationsIdLines": { method: "POST", path: "/api/finance/reconciliations/{id}/lines" },
  "putApiFinanceReconciliationsIdLinesLineId": { method: "PUT", path: "/api/finance/reconciliations/{id}/lines/{lineId}" },
  "deleteApiFinanceReconciliationsIdLinesLineId": { method: "DELETE", path: "/api/finance/reconciliations/{id}/lines/{lineId}" },
  "postApiFinanceReconciliationsIdLinesLineIdMatch": { method: "POST", path: "/api/finance/reconciliations/{id}/lines/{lineId}/match" },
  "postApiFinanceReconciliationsIdLinesLineIdUnmatch": { method: "POST", path: "/api/finance/reconciliations/{id}/lines/{lineId}/unmatch" },
  "postApiFinanceReconciliationsIdLinesLineIdIgnore": { method: "POST", path: "/api/finance/reconciliations/{id}/lines/{lineId}/ignore" },
  "postApiFinanceReconciliationsIdClose": { method: "POST", path: "/api/finance/reconciliations/{id}/close" },
  "postApiFinanceReconciliationsIdReopen": { method: "POST", path: "/api/finance/reconciliations/{id}/reopen" },
  "getApiFinanceSuggestions": { method: "GET", path: "/api/finance/suggestions" },
  "getApiFinanceSummary": { method: "GET", path: "/api/finance/summary" },
  "getApiFinancePnl": { method: "GET", path: "/api/finance/pnl" },
  "getApiFinanceCashFlow": { method: "GET", path: "/api/finance/cash-flow" },
  "getApiFinanceBalance": { method: "GET", path: "/api/finance/balance" },
  "getApiFinanceProfitability": { method: "GET", path: "/api/finance/profitability" },
  "getApiFinanceInventoryAnalytics": { method: "GET", path: "/api/finance/inventory-analytics" },
  "getApiFinanceQuotesFunnel": { method: "GET", path: "/api/finance/quotes-funnel" },
  "getApiFinanceTrends": { method: "GET", path: "/api/finance/trends" },
  "getApiFinanceDataHealth": { method: "GET", path: "/api/finance/data-health" },
  "getApiInvoicesIdValidacionCompra": { method: "GET", path: "/api/invoices/{id}/validacion-compra" },
  "postApiInvoicesIdSolicitarAprobacion": { method: "POST", path: "/api/invoices/{id}/solicitar-aprobacion" },
  "getApiInvoicesIdAprobacion": { method: "GET", path: "/api/invoices/{id}/aprobacion" },
  "postApiInvoicesIdAdjuntos": { method: "POST", path: "/api/invoices/{id}/adjuntos" },
  "getApiInvoicesIdAdjuntos": { method: "GET", path: "/api/invoices/{id}/adjuntos" },
  "getApiInvoicesIdAdjuntosAdjuntoId": { method: "GET", path: "/api/invoices/{id}/adjuntos/{adjuntoId}" },
  "deleteApiInvoicesIdAdjuntosAdjuntoId": { method: "DELETE", path: "/api/invoices/{id}/adjuntos/{adjuntoId}" },
  "getApiInvoicesCartera": { method: "GET", path: "/api/invoices/cartera" },
  "getApiInvoicesCarteraAging": { method: "GET", path: "/api/invoices/cartera/aging" },
  "getApiInvoicesCarteraAlertas": { method: "GET", path: "/api/invoices/cartera/alertas" },
  "putApiInvoicesCarteraAlertasIdSeguimiento": { method: "PUT", path: "/api/invoices/cartera/alertas/{id}/seguimiento" },
  "getApiInvoicesIdPayments": { method: "GET", path: "/api/invoices/{id}/payments" },
  "postApiInvoicesIdPayments": { method: "POST", path: "/api/invoices/{id}/payments" },
  "postApiInvoicesIdPaymentsPaymentIdAnular": { method: "POST", path: "/api/invoices/{id}/payments/{paymentId}/anular" },
  "getApiInvoicesAccounts": { method: "GET", path: "/api/invoices/accounts" },
  "getApiInvoicesIdNotas": { method: "GET", path: "/api/invoices/{id}/notas" },
  "postApiInvoicesIdNotas": { method: "POST", path: "/api/invoices/{id}/notas" },
  "postApiInvoicesIdNotasAdjustmentIdAnular": { method: "POST", path: "/api/invoices/{id}/notas/{adjustmentId}/anular" },
  "getApiInvoices": { method: "GET", path: "/api/invoices" },
  "postApiInvoices": { method: "POST", path: "/api/invoices" },
  "getApiInvoicesIdXmlDian": { method: "GET", path: "/api/invoices/{id}/xml-dian" },
  "postApiInvoicesIdEnviarCorreo": { method: "POST", path: "/api/invoices/{id}/enviar-correo" },
  "getApiInvoicesId": { method: "GET", path: "/api/invoices/{id}" },
  "putApiInvoicesId": { method: "PUT", path: "/api/invoices/{id}" },
  "deleteApiInvoicesId": { method: "DELETE", path: "/api/invoices/{id}" },
  "postApiInvoicesIdConfirmar": { method: "POST", path: "/api/invoices/{id}/confirmar" },
  "postApiInvoicesIdAnular": { method: "POST", path: "/api/invoices/{id}/anular" },
  "getApiPurchasePricesSettings": { method: "GET", path: "/api/purchase-prices/settings" },
  "putApiPurchasePricesSettings": { method: "PUT", path: "/api/purchase-prices/settings" },
  "postApiPurchasePricesImportarXml": { method: "POST", path: "/api/purchase-prices/importar-xml" },
  "getApiPurchasePricesLast": { method: "GET", path: "/api/purchase-prices/last" },
  "getApiPurchasePricesHistory": { method: "GET", path: "/api/purchase-prices/history" },
  "postApiPurchasePricesApprovalsIdAprobar": { method: "POST", path: "/api/purchase-prices/approvals/{id}/aprobar" },
  "postApiPurchasePricesApprovalsIdRechazar": { method: "POST", path: "/api/purchase-prices/approvals/{id}/rechazar" },
  "getApiThirdParties": { method: "GET", path: "/api/third-parties" },
  "postApiThirdParties": { method: "POST", path: "/api/third-parties" },
  "getApiThirdPartiesId": { method: "GET", path: "/api/third-parties/{id}" },
  "putApiThirdPartiesId": { method: "PUT", path: "/api/third-parties/{id}" },
  "deleteApiThirdPartiesId": { method: "DELETE", path: "/api/third-parties/{id}" },
  "getApiPeriodClosures": { method: "GET", path: "/api/period-closures" },
  "postApiPeriodClosures": { method: "POST", path: "/api/period-closures" },
  "getApiPeriodClosuresId": { method: "GET", path: "/api/period-closures/{id}" },
  "getApiPeriodClosuresEjerciciosAnioPreview": { method: "GET", path: "/api/period-closures/ejercicios/{anio}/preview" },
  "postApiPeriodClosuresEjercicios": { method: "POST", path: "/api/period-closures/ejercicios" },
  "postApiPeriodClosuresIdReabrir": { method: "POST", path: "/api/period-closures/{id}/reabrir" },
  "getApiAudit": { method: "GET", path: "/api/audit" },
  "getApiCompany": { method: "GET", path: "/api/company" },
  "putApiCompany": { method: "PUT", path: "/api/company" },
  "getApiCorreoBandeja": { method: "GET", path: "/api/correo/bandeja" },
  "getApiCorreoId": { method: "GET", path: "/api/correo/{id}" },
  "postApiCorreoIdReenviar": { method: "POST", path: "/api/correo/{id}/reenviar" },
  "postApiCorreoEntranteImportar": { method: "POST", path: "/api/correo-entrante/importar" },
  "getApiNotificaciones": { method: "GET", path: "/api/notificaciones" },
  "getApiNotificacionesStream": { method: "GET", path: "/api/notificaciones/stream" },
  "getApiNotificacionesPreferencias": { method: "GET", path: "/api/notificaciones/preferencias" },
  "putApiNotificacionesPreferencias": { method: "PUT", path: "/api/notificaciones/preferencias" },
  "postApiNotificacionesLeerTodas": { method: "POST", path: "/api/notificaciones/leer-todas" },
  "postApiNotificacionesIdLeido": { method: "POST", path: "/api/notificaciones/{id}/leido" },
  "getApiErrorEvents": { method: "GET", path: "/api/error-events" },
  "postApiErrorEventsIdRevisar": { method: "POST", path: "/api/error-events/{id}/revisar" },
  "getApiMetrics": { method: "GET", path: "/api/metrics" },
  "getApiMetricsPrometheus": { method: "GET", path: "/api/metrics/prometheus" },
} as const;
