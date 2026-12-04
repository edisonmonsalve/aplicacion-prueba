import { Router } from "express";
import { authenticate, requireRole } from "../../middlewares/auth.js";
import {
  cancelInvoice,
  confirmInvoice,
  createInvoice,
  deleteInvoice,
  getInvoice,
  listInvoices,
  updateInvoice,
} from "./invoices.service.js";
import {
  createInvoiceSchema,
  idSchema,
  listQuerySchema,
  updateInvoiceSchema,
} from "./invoices.schema.js";
import {
  createPaymentSchema,
  agingQuerySchema,
  carteraAlertQuerySchema,
  followupSchema,
  paymentParamsSchema,
  receivableQuerySchema,
} from "./invoice-payments.schema.js";
import {
  cancelPayment,
  carteraAging,
  createPayment,
  listInvoicePayments,
  listReceivables,
} from "./invoice-payments.service.js";
import {
  carteraAlertas,
  saveCarteraFollowup,
} from "./invoice-alerts.service.js";
import {
  adjustmentParamsSchema,
  createAdjustmentSchema,
} from "./invoice-adjustments.schema.js";
import {
  cancelAdjustment,
  createAdjustment,
  listAdjustments,
} from "./invoice-adjustments.service.js";
import { generarXmlDian } from "./xml-dian.service.js";
import { listInvoiceAccounts } from "../finance/finance.service.js";
import { sendInvoiceEmailSchema } from "../mail/mail.schema.js";
import { enviarFactura } from "../mail/mail.service.js";

export const invoicesRouter = Router();

invoicesRouter.use(authenticate);

// Cartera CxC/CxP. Va antes de /:id para que "cartera" no se interprete como id.
invoicesRouter.get("/cartera", requireRole("admin", "contador", "consulta"), async (req, res, next) => {
  try {
    res.json(await listReceivables(receivableQuerySchema.parse(req.query)));
  } catch (err) { next(err); }
});

invoicesRouter.get("/cartera/aging", requireRole("admin", "contador", "consulta"), async (req, res, next) => {
  try {
    res.json(await carteraAging(agingQuerySchema.parse(req.query)));
  } catch (err) { next(err); }
});

// Alertas de cartera y seguimiento de cobro.
invoicesRouter.get("/cartera/alertas", requireRole("admin", "contador", "consulta"), async (req, res, next) => {
  try {
    res.json(await carteraAlertas(carteraAlertQuerySchema.parse(req.query)));
  } catch (err) { next(err); }
});

invoicesRouter.put("/cartera/alertas/:id/seguimiento", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    const input = followupSchema.parse(req.body);
    res.json(await saveCarteraFollowup(id, input, req.user!));
  } catch (err) { next(err); }
});

invoicesRouter.get("/:id/payments", requireRole("admin", "contador", "consulta"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    res.json(await listInvoicePayments(id));
  } catch (err) { next(err); }
});

invoicesRouter.post("/:id/payments", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    const input = createPaymentSchema.parse(req.body);
    res.status(201).json(await createPayment(id, input, req.user!));
  } catch (err) { next(err); }
});

invoicesRouter.post("/:id/payments/:paymentId/anular", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const { id, paymentId } = paymentParamsSchema.parse(req.params);
    res.json(await cancelPayment(id, paymentId, req.user!));
  } catch (err) { next(err); }
});

// Cuentas mínimas para facturar sin abrir el módulo financiero. `operador`
// no recibe saldos ni acceso a `GET /api/finance/accounts`.
invoicesRouter.get("/accounts", requireRole("admin", "contador", "operador", "consulta"), async (_req, res, next) => {
  try {
    res.json(await listInvoiceAccounts());
  } catch (err) { next(err); }
});

// Notas crédito/débito sobre facturas confirmadas.
invoicesRouter.get("/:id/notas", requireRole("admin", "contador", "consulta", "operador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    res.json(await listAdjustments(id));
  } catch (err) { next(err); }
});

invoicesRouter.post("/:id/notas", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    const input = createAdjustmentSchema.parse(req.body);
    res.status(201).json(await createAdjustment(id, input, req.user!));
  } catch (err) { next(err); }
});

invoicesRouter.post("/:id/notas/:adjustmentId/anular", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const { id, adjustmentId } = adjustmentParamsSchema.parse(req.params);
    res.json(await cancelAdjustment(id, adjustmentId, req.user!));
  } catch (err) { next(err); }
});

invoicesRouter.get("/", requireRole("admin", "contador", "operador", "consulta"), async (req, res, next) => {
  try {
    const q = listQuerySchema.parse(req.query);
    res.json(await listInvoices(q));
  } catch (err) { next(err); }
});

// XML UBL 2.1 para revisión. Se declara antes de /:id para que no se tome como id.
invoicesRouter.get("/:id/xml-dian", requireRole("admin", "contador", "operador", "consulta"), async (req, res, next) => {
  try {
    const { xml, nombreArchivo } = await generarXmlDian(idSchema.parse(req.params).id);
    res.set("Content-Disposition", `attachment; filename="${nombreArchivo}"`);
    res.type("application/xml").send(xml);
  } catch (err) { next(err); }
});

// MEJ-011: envío de factura por correo (no fiscal). Se declara antes de /:id.
invoicesRouter.post("/:id/enviar-correo", requireRole("admin", "contador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    const input = sendInvoiceEmailSchema.parse(req.body);
    const data = await enviarFactura({ invoiceId: id, destinatario: input.destinatario, usuarioId: req.user!.id }, req.user!);
    res.status(201).json(data);
  } catch (err) { next(err); }
});

invoicesRouter.get("/:id", requireRole("admin", "contador", "operador", "consulta"), async (req, res, next) => {
  try {
    res.json(await getInvoice(idSchema.parse(req.params).id));
  } catch (err) { next(err); }
});

invoicesRouter.post("/", requireRole("admin", "contador", "operador"), async (req, res, next) => {
  try {
    const input = createInvoiceSchema.parse(req.body);
    const result = await createInvoice(input, req.user!);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

invoicesRouter.put("/:id", requireRole("admin", "contador", "operador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    const input = updateInvoiceSchema.parse(req.body);
    res.json(await updateInvoice(id, input, req.user!));
  } catch (err) { next(err); }
});

invoicesRouter.post("/:id/confirmar", requireRole("admin", "contador", "operador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    res.json(await confirmInvoice(id, req.user!));
  } catch (err) { next(err); }
});

invoicesRouter.post("/:id/anular", requireRole("admin", "contador", "operador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    res.json(await cancelInvoice(id, req.user!));
  } catch (err) { next(err); }
});

invoicesRouter.delete("/:id", requireRole("admin", "contador", "operador"), async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params).id;
    res.json(await deleteInvoice(id, req.user!));
  } catch (err) { next(err); }
});