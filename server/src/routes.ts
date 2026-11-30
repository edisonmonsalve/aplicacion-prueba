import type { Router } from "express";
import { authRouter } from "./modules/auth/auth.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { categoriesRouter } from "./modules/categories/categories.routes.js";
import { productsRouter } from "./modules/products/products.routes.js";
import { movementsRouter } from "./modules/movements/movements.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { quotesRouter } from "./modules/quotes/quotes.routes.js";
import { financeRouter } from "./modules/finance/finance.routes.js";
import { invoicesRouter } from "./modules/invoices/invoices.routes.js";
import {
  purchasePriceInvoiceRouter,
  purchasePricesRouter,
} from "./modules/purchase-prices/purchase-prices.routes.js";
import { thirdPartiesRouter } from "./modules/third-parties/third-parties.routes.js";
import { periodClosuresRouter } from "./modules/period-closures/period-closures.routes.js";
import { auditRouter } from "./modules/audit/audit.routes.js";
import { companyRouter } from "./modules/company/company.routes.js";
import { opsRouter } from "./modules/ops/ops.routes.js";
import { errorEventsRouter } from "./modules/error-events/error-events.routes.js";
import { notificationsRouter } from "./modules/notifications/notifications.routes.js";
import { mailRouter } from "./modules/mail/mail.routes.js";
import { inboundInvoicesRouter } from "./modules/inbound-invoices/inbound-invoices.routes.js";

/** Ruta de estado. Se comparte con la documentación para que no haya dos copias. */
export const HEALTH_PATH = "/api/health";

/**
 * MEJ-017 / DEC-06: la versión estable vive en `/api/v1`. `/api` se conserva como
 * alias para no romper al cliente web ni a scripts existentes. La spec OpenAPI
 * sigue documentando `/api` (la ruta canónica) para no duplicar operaciones.
 */
export const VERSIONED_API_PREFIX = "/api/v1";
export const VERSIONED_HEALTH_PATH = `${VERSIONED_API_PREFIX}/health`;

/** Prefijos y routers de la API. `app.ts` y la spec OpenAPI leen esta misma lista. */
export const apiMounts: ReadonlyArray<{ path: string; router: Router }> = [
  { path: "/api/auth", router: authRouter },
  { path: "/api/users", router: usersRouter },
  { path: "/api/categories", router: categoriesRouter },
  { path: "/api/products", router: productsRouter },
  { path: "/api/movements", router: movementsRouter },
  { path: "/api/dashboard", router: dashboardRouter },
  { path: "/api/quotes", router: quotesRouter },
  { path: "/api/finance", router: financeRouter },
  // Las rutas de validación de compra se montan antes que `/:id` de facturas.
  { path: "/api/invoices", router: purchasePriceInvoiceRouter },
  { path: "/api/invoices", router: invoicesRouter },
  { path: "/api/purchase-prices", router: purchasePricesRouter },
  { path: "/api/third-parties", router: thirdPartiesRouter },
  { path: "/api/period-closures", router: periodClosuresRouter },
  { path: "/api/audit", router: auditRouter },
  { path: "/api/company", router: companyRouter },
  { path: "/api/correo", router: mailRouter },
  { path: "/api/correo-entrante", router: inboundInvoicesRouter },
  { path: "/api/notificaciones", router: notificationsRouter },
  { path: "/api/error-events", router: errorEventsRouter },
  { path: "/api", router: opsRouter },
];

/** Los mismos routers bajo `/api/v1` (MEJ-017). Se montan en el orden de `apiMounts`. */
export const versionedApiMounts: ReadonlyArray<{ path: string; router: Router }> =
  apiMounts.map((mount) => ({
    path: mount.path.replace(/^\/api/, VERSIONED_API_PREFIX),
    router: mount.router,
  }));
