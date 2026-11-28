import { signal } from "@/styles/signal";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Input,
  Modal,
  Popconfirm,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import { DownloadOutlined, MailOutlined, PrinterOutlined } from "@ant-design/icons";
import { isAxiosError } from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  cancelInvoice,
  cancelInvoiceAdjustment,
  cancelInvoicePayment,
  confirmInvoice,
  getInvoice,
  getInvoiceXmlDian,
} from "@/services/invoicesService";
import { getFinanceAccounts } from "@/services/financeService";
import { canWriteFinance } from "@/utils/roles";
import { downloadXml } from "@/utils/xml";
import { sendInvoiceEmail } from "@/services/mailService";
import type {
  FinanceAccount,
  InvoiceAdjustment,
  InvoiceAdjustmentItem,
  InvoiceDetail,
  InvoiceItem,
  InvoicePayment,
  InvoiceTransaction,
} from "@/types";
import { InvoiceEstadoTag, InvoiceTipoTag, fmtDate, money } from "./InvoiceUtils";
import PaymentModal from "./PaymentModal";
import InvoiceAdjustmentModal from "./InvoiceAdjustmentModal";
import ValidacionCompraPanel from "./ValidacionCompraPanel";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

const CARTERA_META: Record<string, { label: string; color: string }> = {
  pendiente: { label: "Pendiente", color: "blue" },
  parcial: { label: "Parcial", color: "gold" },
  pagada: { label: "Pagada", color: "green" },
  vencida: { label: "Vencida", color: "red" },
  no_aplica: { label: "No aplica", color: "default" },
};

const METODO_LABEL: Record<InvoicePayment["metodo"], string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  otro: "Otro",
};

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const invoiceId = Number(id);
  const navigate = useNavigate();
  const { canOperate, user } = useAuth();
  const canWrite = canWriteFinance(user?.rol);
  const { message, modal } = App.useApp();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [busy, setBusy] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailTo, setEmailTo] = useState("");

  useDocumentTitle(invoice?.numero ?? "Factura");

  const load = useCallback(async () => {
    try {
      setInvoice(await getInvoice(invoiceId));
    } catch (e) {
      const s = isAxiosError(e) ? e.response?.status : undefined;
      message.error(s === 404 ? "Factura no encontrada" : "Error al cargar la factura");
      navigate("/facturas", { replace: true });
    }
  }, [invoiceId, navigate, message]);

  useEffect(() => {
    load();
  }, [load]);

  // F6: saldo de la cuenta para mostrar el impacto en caja antes de confirmar.
  useEffect(() => {
    getFinanceAccounts()
      .then(setAccounts)
      .catch(() => {
        // Sin cuentas el detalle sigue funcionando; solo no se muestra el saldo.
      });
  }, []);

  const run = async (fn: (id: number) => Promise<unknown>, okMsg: string) => {
    setBusy(true);
    try {
      await fn(invoiceId);
      message.success(okMsg);
      await load();
    } catch (e) {
      const msg = isAxiosError(e)
        ? (e.response?.data as { message?: string } | undefined)?.message
        : undefined;
      message.error(msg ?? "No se pudo completar la acción");
    } finally {
      setBusy(false);
    }
  };

  const descargarXml = async () => {
    setBusy(true);
    try {
      const xml = await getInvoiceXmlDian(invoiceId);
      const numero = (invoice?.numero ?? String(invoiceId)).replace(/[^A-Za-z0-9-]/g, "_");
      downloadXml(`factura-${numero}.xml`, xml);
      message.success("XML DIAN descargado");
    } catch (e) {
      const msg = isAxiosError(e)
        ? (e.response?.data as { message?: string } | undefined)?.message
        : undefined;
      message.error(msg ?? "No se pudo generar el XML");
    } finally {
      setBusy(false);
    }
  };

  const enviarCorreo = async () => {
    const destinatario = emailTo.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destinatario)) {
      message.error("Ingresa un correo destinatario válido");
      return;
    }
    setBusy(true);
    try {
      const r = await sendInvoiceEmail(invoiceId, destinatario);
      if (r.estado === "enviado") message.success("Factura enviada por correo");
      else message.warning(r.ultimo_error ?? "Correo guardado en bandeja local");
      setEmailOpen(false);
    } catch (e) {
      const msg = isAxiosError(e)
        ? (e.response?.data as { message?: string } | undefined)?.message
        : undefined;
      message.error(msg ?? "No se pudo enviar la factura por correo");
    } finally {
      setBusy(false);
    }
  };

  const cancelPayment = async (payment: InvoicePayment) => {
    setBusy(true);
    try {
      await cancelInvoicePayment(invoiceId, payment.id);
      message.success("Movimiento anulado");
      await load();
    } catch (e) {
      const msg = isAxiosError(e)
        ? (e.response?.data as { message?: string } | undefined)?.message
        : undefined;
      message.error(msg ?? "No se pudo anular el movimiento");
    } finally {
      setBusy(false);
    }
  };

  const cancelAdjustment = async (adj: InvoiceAdjustment) => {
    setBusy(true);
    try {
      await cancelInvoiceAdjustment(invoiceId, adj.id);
      message.success("Nota anulada");
      await load();
    } catch (e) {
      const msg = isAxiosError(e)
        ? (e.response?.data as { message?: string } | undefined)?.message
        : undefined;
      message.error(msg ?? "No se pudo anular la nota");
    } finally {
      setBusy(false);
    }
  };

  if (!invoice) return <Card loading />;

  const isDraft = invoice.estado === "borrador";
  const isConfirmed = invoice.estado === "confirmada";
  const esCredito = invoice.condicion_pago === "credito";

  // F6: cuenta y movimiento real de caja. El IVA no se suma al saldo: se
  // registra como IVA por pagar/descontable y no forma parte del capital.
  const account = invoice.account_id
    ? accounts.find((a) => a.id === invoice.account_id)
    : accounts.find((a) => a.activo);
  const impacto = invoice.impacto_caja;
  const signedImpact = impacto.movimiento_caja;
  const saldoResultante =
    account && !esCredito ? Number(account.saldo_actual) + signedImpact : null;
  const ivaLabel = invoice.tipo === "venta" ? "IVA por pagar" : "IVA descontable";
  // La cotización entregada ya descontó el stock: la factura solo contabiliza.
  const stockEntregado = invoice.tipo === "venta" && invoice.quote_estado === "entregado";
  const recon = invoice.conciliacion_entrega;
  const impactoTexto = esCredito
    ? `Sin movimiento de caja · cartera ${
        invoice.tipo === "venta" ? "por cobrar" : "por pagar"
      }: ${money(impacto.cartera)}`
    : `Movimiento neto de caja: ${signedImpact >= 0 ? "+" : "−"}${money(
        Math.abs(signedImpact)
      )}`;

  const openConfirm = () => {
    modal.confirm({
      title: "¿Confirmar esta factura?",
      width: 480,
      content: (
        <Space direction="vertical" size={6} style={{ marginTop: 8, width: "100%" }}>
          <span>
            {invoice.tipo === "venta"
              ? stockEntregado
                ? "La cotización vinculada ya fue entregada: se registrará la venta y el costo de ventas, y se conciliarán los ajustes de stock por diferencias (no se vuelve a descontar la entrega)."
                : "Se validará el stock, se descontará y se registrará la venta."
              : "Se sumará el stock y se registrará la compra como inventario."}
          </span>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: "2px 16px",
            }}
          >
            <span>
              {invoice.tipo === "venta" ? "Base de venta" : "Base de compra (inventario)"}
            </span>
            <span>{money(impacto.base)}</span>
            <span>{ivaLabel}</span>
            <span>{money(impacto.iva)}</span>
            {impacto.retenciones_caja > 0 && (
              <>
                <span>Retenciones fuente + ICA</span>
                <span>{money(impacto.retenciones_caja)}</span>
              </>
            )}
            {impacto.retencion_iva > 0 && (
              <>
                <span>Retención de IVA</span>
                <span>{money(impacto.retencion_iva)}</span>
              </>
            )}
          </div>
          <Typography.Text type="secondary">
            El IVA ($ {money(impacto.iva)}) no mueve caja al confirmar: se registra como{" "}
            {ivaLabel.toLowerCase()}.
            {impacto.retencion_iva > 0 &&
              " La retención de IVA tampoco mueve caja."}
            {impacto.retenciones_caja > 0 &&
              ` Solo las retenciones de fuente e ICA ajustan el efectivo ${
                invoice.tipo === "venta" ? "recibido" : "pagado"
              }.`}
          </Typography.Text>
          {stockEntregado && recon && recon.lineas.some((l) => l.excedente > 0 || l.devolucion > 0) && (
            <>
              <Typography.Text strong style={{ marginTop: 8 }}>
                Ajustes de stock por conciliacion:
              </Typography.Text>
              {recon.lineas
                .filter((l) => l.excedente > 0 || l.devolucion > 0)
                .map((l) => (
                  <span key={l.product_id}>
                    {l.excedente > 0 &&
                      "- " + l.excedente + " " + l.producto + " (descuento por excedente no entregado)"}
                    {l.devolucion > 0 &&
                      "+ " + l.devolucion + " " + l.producto + " (devolucion por cierre del saldo)"}
                  </span>
                ))}
            </>
          )}
          {account ? (
            esCredito ? (
              <span>
                A crédito no mueve caja al confirmar. Queda en cartera{" "}
                {invoice.tipo === "venta" ? "por cobrar" : "por pagar"}:{" "}
                <strong>{money(impacto.cartera)}</strong> (total neto de retenciones). La
                caja se moverá al {invoice.tipo === "venta" ? "cobrar" : "pagar"} por el
                monto efectivamente recibido o pagado.
              </span>
            ) : (
              <>
                <span>
                  Cuenta: <strong>{account.nombre}</strong> ({account.tipo})
                </span>
                <span>Saldo actual: {money(account.saldo_actual)}</span>
                <span>
                  Movimiento neto de caja: <strong>{signedImpact >= 0 ? "+" : "−"}
                  {money(Math.abs(signedImpact))}</strong>
                </span>
                <span>
                  Saldo resultante: <strong>{money(saldoResultante!)}</strong>
                </span>
                {saldoResultante! < 0 && (
                  <Typography.Text type="danger">
                    La cuenta quedaría con saldo negativo.
                  </Typography.Text>
                )}
              </>
            )
          ) : (
            <Typography.Text type="warning">
              La factura no tiene cuenta asignada y no hay cuentas activas para usar por defecto.
            </Typography.Text>
          )}
        </Space>
      ),
      okText: "Sí, confirmar",
      cancelText: "No",
      onOk: () => run(confirmInvoice, "Factura confirmada"),
    });
  };

  if (!invoice) return <Card loading />;

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      <PageHeader
        breadcrumbLeaf={invoice.numero}
        title={`Factura ${invoice.numero}`}
        description={
          invoice.tipo === "venta"
            ? stockEntregado
              ? "La cotización vinculada ya fue entregada: al confirmar solo se registra la venta y el costo de ventas; el stock no se mueve de nuevo."
              : "Al confirmar se descuenta stock y se registra la venta; el IVA va a IVA por pagar y no mueve caja."
            : "Al confirmar se suma stock y se registra la compra como inventario; el IVA va a IVA descontable y no mueve caja."
        }
        style={{ marginBottom: 0 }}
        extra={
          <Space wrap>
            <Button onClick={() => navigate("/facturas")}>Volver</Button>
            <Button
              icon={<PrinterOutlined />}
              onClick={() => navigate(`/facturas/${invoiceId}/imprimir`)}
            >
              Imprimir
            </Button>
            <Button
              icon={<DownloadOutlined />}
              disabled={busy}
              title="Borrador UBL 2.1 para revisión: sin CUFE ni firma"
              onClick={() => void descargarXml()}
            >
              Exportar XML DIAN
            </Button>
            {canWrite && (
              <Button
                icon={<MailOutlined />}
                disabled={busy}
                onClick={() => {
                  setEmailTo(invoice.email ?? "");
                  setEmailOpen(true);
                }}
              >
                Enviar por correo
              </Button>
            )}
            {canOperate && isDraft && (
              <>
                <Button type="primary" disabled={busy} onClick={openConfirm}>
                  Confirmar
                </Button>
                <Button onClick={() => navigate(`/facturas/${invoiceId}/editar`)} disabled={busy}>
                  Editar
                </Button>
              </>
            )}
            {canOperate && isConfirmed && (
              <Popconfirm
                title="¿Anular esta factura?"
                description={
                  stockEntregado
                    ? "Se revertirán la venta y los asientos financieros; el stock no se modifica porque salió con la entrega de la cotización."
                    : "Se revertirá el stock y se registrará la contrapartida financiera."
                }
                okText="Sí, anular"
                cancelText="No"
                okButtonProps={{ danger: true }}
                onConfirm={() => run(cancelInvoice, "Factura anulada")}
              >
                <Button danger disabled={busy}>
                  Anular
                </Button>
              </Popconfirm>
            )}
            {canWrite && isConfirmed && (
              <Button onClick={() => setAdjustmentOpen(true)} disabled={busy}>
                Nota crédito/débito
              </Button>
            )}
          </Space>
        }
      />

      {isDraft && (
        <Alert
          type={!esCredito && saldoResultante !== null && saldoResultante < 0 ? "warning" : "info"}
          showIcon
          message={
            esCredito
              ? impactoTexto
              : account
                ? `${impactoTexto} · Saldo resultante: ${money(saldoResultante!)}`
                : "Esta factura no tiene cuenta asignada ni hay cuentas activas por defecto"
          }
          description={
            esCredito
              ? `Condición a crédito: se reconoce ${
                  invoice.tipo === "venta" ? "la venta por la base" : "el inventario por la base"
                } y el ${ivaLabel.toLowerCase()}, pero no hay movimiento de caja. La caja se mueve al ${
                  invoice.tipo === "venta" ? "cobrar" : "pagar"
                }.`
              : account
                ? `Cuenta ${account.nombre} (${account.tipo}) · Saldo actual ${money(account.saldo_actual)}. La base y las retenciones de fuente/ICA definen el movimiento de caja; el ${ivaLabel.toLowerCase()} (${money(impacto.iva)}) se registra por separado y no mueve caja.`
                : "Asigna una cuenta desde Editar para poder ver el saldo y el impacto antes de confirmar."
          }
        />
      )}

      {isDraft && stockEntregado && recon && recon.lineas.length > 0 && (
        <Alert
          showIcon
          type="info"
          message={
            recon.cierra
              ? "Conciliacion de la entrega con la factura"
              : "La factura no cierra el saldo cotizado"
          }
          description={
            <>
              {recon.lineas
                .filter((l) => l.excedente > 0 || l.devolucion > 0)
                .map((l) => (
                  <div key={l.product_id}>
                    {l.excedente > 0 &&
                      l.producto + ": " + l.excedente + " unidades no estaban en la entrega se descontaran ahora."}
                    {l.devolucion > 0 &&
                      l.producto + ": " + l.devolucion + " unidades entregadas se devuelven al inventario (cierre del saldo)."}
                  </div>
                ))}
              {!recon.cierra && (
                <div>
                  Quedan unidades entregadas pendientes de facturar: no se devuelven al inventario hasta cerrar el saldo cotizado.
                </div>
              )}
              {recon.lineas.every((l) => l.excedente === 0 && l.devolucion === 0) && (
                <div>La factura coincide con la entrega; no habra ajustes de stock.</div>
              )}
            </>
          }
        />
      )}

      {invoice.estado === "anulada" && (
        <Alert
          type="warning"
          showIcon
          message={
            stockEntregado
              ? "Esta factura está anulada. Se revirtieron la venta y sus asientos financieros; el stock no se repuso porque salió con la entrega de la cotización."
              : "Esta factura está anulada. Se revirtieron el stock y todos sus asientos financieros."
          }
        />
      )}

      <Card
        title="Resumen"
        extra={
          <Space>
            <InvoiceTipoTag tipo={invoice.tipo} />
            <InvoiceEstadoTag estado={invoice.estado} />
          </Space>
        }
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, justifyContent: "space-between" }}>
          <Descriptions column={{ xs: 1, md: 2 }} size="small" style={{ flex: "1 1 420px" }}>
            <Descriptions.Item label={invoice.tipo === "compra" ? "Proveedor" : "Cliente"}>
              {invoice.contraparte}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha">{fmtDate(invoice.fecha)}</Descriptions.Item>
            <Descriptions.Item label="Condición de pago">
              {esCredito ? `Crédito ${invoice.dias_credito} días` : "Contado"}
            </Descriptions.Item>
            <Descriptions.Item label="Vencimiento">
              {invoice.fecha_vencimiento ? fmtDate(invoice.fecha_vencimiento) : "—"}
            </Descriptions.Item>
            <Descriptions.Item label="Documento">{invoice.documento ?? "—"}</Descriptions.Item>
            <Descriptions.Item label="Orden de compra">{invoice.orden_compra ?? "—"}</Descriptions.Item>
            <Descriptions.Item label="Cotización">
              {invoice.quote_numero ? (
                <Button type="link" style={{ padding: 0 }} onClick={() => navigate(`/cotizaciones/${invoice.quote_id}`)}>
                  {invoice.quote_numero}
                </Button>
              ) : (
                "—"
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Email">{invoice.email ?? "—"}</Descriptions.Item>
            <Descriptions.Item label="Creado por">{invoice.creador}</Descriptions.Item>
            <Descriptions.Item label="Notas" span={2}>
              {invoice.notas ?? "—"}
            </Descriptions.Item>
          </Descriptions>
          <div style={{ minWidth: 280 }}>
            {[
              { label: "Subtotal", value: invoice.subtotal },
              { label: "Descuento", value: -invoice.descuento_total },
              { label: "IVA", value: invoice.impuesto_total },
              {
                label: "Retenciones",
                value:
                  -(invoice.retencion_fuente + invoice.retencion_iva + invoice.retencion_ica),
              },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                <span>{label}</span>
                <span>{money(value)}</span>
              </div>
            ))}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 6,
                paddingTop: 6,
                borderTop: "1px solid rgba(0,0,0,0.06)",
                fontWeight: 700,
              }}
            >
              <span>Total factura</span>
              <span>{money(invoice.total)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
              <span>Total neto a pagar</span>
              <span>{money(invoice.total_neto)}</span>
            </div>
          </div>
        </div>
      </Card>

      {invoice.tipo === "compra" && <ValidacionCompraPanel invoiceId={invoiceId} />}

      {isConfirmed && esCredito && (
        <Card
          title="Cartera y pagos"
          extra={
            <Space>
              <Tag color={CARTERA_META[invoice.estado_cartera]?.color}>
                {CARTERA_META[invoice.estado_cartera]?.label ?? invoice.estado_cartera}
              </Tag>
              {canWrite && (
                <Button
                  type="primary"
                  disabled={busy || invoice.saldo_pendiente <= 0}
                  onClick={() => setPaymentOpen(true)}
                >
                  {invoice.tipo === "venta" ? "Registrar cobro" : "Registrar pago"}
                </Button>
              )}
            </Space>
          }
        >
          <Space size={[32, 12]} wrap style={{ marginBottom: 16 }}>
            <Statistic title="Total neto" value={invoice.total_neto} precision={2} prefix="$" />
            <Statistic
              title="Pagado"
              value={invoice.pagado}
              precision={2}
              prefix="$"
              valueStyle={{ color: signal.positive }}
            />
            <Statistic
              title="Saldo pendiente"
              value={invoice.saldo_pendiente}
              precision={2}
              prefix="$"
              valueStyle={{ color: invoice.saldo_pendiente > 0 ? signal.negative : undefined }}
            />
            <Statistic
              title="Vencimiento"
              value={invoice.fecha_vencimiento ? fmtDate(invoice.fecha_vencimiento) : "—"}
            />
          </Space>

          <Table<InvoicePayment>
            rowKey="id"
            pagination={false}
            scroll={{ x: "max-content" }}
            dataSource={invoice.pagos}
            locale={{
              emptyText: (
                <EmptyState
                  variant="inline"
                  eyebrow="Pagos"
                  title="Aún no hay cobros ni pagos registrados"
                  description="Los abonos aparecerán aquí con su fecha y cuenta."
                />
              ),
            }}
            columns={[
              { title: "Fecha", dataIndex: "fecha", render: (v: string) => fmtDate(v) },
              {
                title: "Monto",
                dataIndex: "monto",
                align: "right",
                render: (v: number, p) => (
                  <Typography.Text delete={p.estado === "anulado"}>{money(v)}</Typography.Text>
                ),
              },
              {
                title: "Método",
                dataIndex: "metodo",
                render: (m: InvoicePayment["metodo"]) => METODO_LABEL[m] ?? m,
              },
              { title: "Cuenta", dataIndex: "cuenta", render: (v: string | null) => v ?? "—" },
              { title: "Referencia", dataIndex: "referencia", render: (v: string | null) => v ?? "—" },
              { title: "Registró", dataIndex: "creador" },
              {
                title: "Estado",
                dataIndex: "estado",
                render: (e: InvoicePayment["estado"]) =>
                  e === "valido" ? <Tag color="green">Válido</Tag> : <Tag>Anulado</Tag>,
              },
              ...(canWrite
                ? [
                    {
                      title: "",
                      width: 90,
                      render: (_: unknown, p: InvoicePayment) =>
                        p.estado === "valido" ? (
                          <Popconfirm
                            title="¿Anular este movimiento?"
                            description="Se registrará la contrapartida contable y el saldo volverá a la cartera."
                            okText="Sí, anular"
                            cancelText="No"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => cancelPayment(p)}
                          >
                            <Button size="small" danger disabled={busy}>
                              Anular
                            </Button>
                          </Popconfirm>
                        ) : null,
                    },
                  ]
                : []),
            ]}
          />
        </Card>
      )}

      <Card title="Líneas">
        <Table<InvoiceItem>
          rowKey={(r) => String(r.id ?? r.product_id)}
          pagination={false}
          scroll={{ x: "max-content" }}
          dataSource={invoice.items}
          columns={[
            { title: "SKU", dataIndex: "sku" },
            { title: "Producto", dataIndex: "producto" },
            { title: "Cant.", dataIndex: "cantidad", align: "right" },
            {
              title: invoice.tipo === "compra" ? "Costo unit." : "Precio unit.",
              dataIndex: "precio_unitario",
              align: "right",
              render: money,
            },
            { title: "Desc. %", dataIndex: "descuento_pct", align: "right" },
            { title: "IVA %", dataIndex: "impuesto_pct", align: "right" },
            { title: "Total línea", dataIndex: "total_linea", align: "right", render: money },
          ]}
        />
      </Card>

      {invoice.ajustes && invoice.ajustes.length > 0 && (
        <Card title="Notas crédito/débito">
          <Table<InvoiceAdjustment>
            rowKey="id"
            pagination={false}
            scroll={{ x: "max-content" }}
            dataSource={invoice.ajustes}
            expandable={{
              expandedRowRender: (a) => (
                <Table<InvoiceAdjustmentItem>
                  rowKey="id"
                  pagination={false}
                  size="small"
                  dataSource={a.items}
                  columns={[
                    { title: "SKU", dataIndex: "sku" },
                    { title: "Producto", dataIndex: "producto" },
                    { title: "Cant.", dataIndex: "cantidad", align: "right" },
                    { title: "Precio unit.", dataIndex: "precio_unitario", align: "right", render: money },
                    { title: "Total línea", dataIndex: "total_linea", align: "right", render: money },
                  ]}
                />
              ),
            }}
            columns={[
              { title: "Número", dataIndex: "numero" },
              {
                title: "Tipo",
                dataIndex: "tipo",
                render: (t: InvoiceAdjustment["tipo"]) =>
                  t === "credito" ? <Tag color="green">Crédito</Tag> : <Tag color="orange">Débito</Tag>,
              },
              { title: "Fecha", dataIndex: "fecha", render: (v: string) => fmtDate(v) },
              { title: "Motivo", dataIndex: "motivo", render: (v: string | null) => v ?? "—" },
              { title: "Total", dataIndex: "total", align: "right", render: money },
              { title: "Neto", dataIndex: "total_neto", align: "right", render: money },
              {
                title: "Estado",
                dataIndex: "estado",
                render: (e: InvoiceAdjustment["estado"]) =>
                  e === "confirmada" ? <Tag color="green">Confirmada</Tag> : <Tag>Anulada</Tag>,
              },
              { title: "Registró", dataIndex: "creador" },
              ...(canWrite
                ? [
                    {
                      title: "",
                      width: 90,
                      render: (_: unknown, a: InvoiceAdjustment) =>
                        a.estado === "confirmada" ? (
                          <Popconfirm
                            title="¿Anular esta nota?"
                            description="Se revertirá el stock y se registrará la contrapartida contable."
                            okText="Sí, anular"
                            cancelText="No"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => cancelAdjustment(a)}
                          >
                            <Button size="small" danger disabled={busy}>
                              Anular
                            </Button>
                          </Popconfirm>
                        ) : null,
                    },
                  ]
                : []),
            ]}
          />
        </Card>
      )}

      {invoice.transacciones.length > 0 && (
        <Card title="Asientos financieros">
          <Table<InvoiceTransaction>
            rowKey="id"
            pagination={false}
            scroll={{ x: "max-content" }}
            dataSource={invoice.transacciones}
            columns={[
              {
                title: "Naturaleza",
                dataIndex: "tipo",
                render: (t: InvoiceTransaction["tipo"]) => {
                  const meta: Record<InvoiceTransaction["tipo"], { color: string; label: string }> = {
                    ingreso: { color: "green", label: "Ingreso" },
                    gasto: { color: "red", label: "Gasto" },
                    activo: { color: "blue", label: "Activo" },
                    pasivo: { color: "purple", label: "Pasivo" },
                  };
                  return <Tag color={meta[t].color}>{meta[t].label}</Tag>;
                },
              },
              { title: "Categoría", dataIndex: "categoria" },
              { title: "Cuenta", dataIndex: "cuenta" },
              { title: "Descripción", dataIndex: "descripcion", render: (v: string | null) => v ?? "—" },
              { title: "Monto", dataIndex: "monto", align: "right", render: money },
            ]}
          />
        </Card>
      )}

      <PaymentModal
        open={paymentOpen}
        invoice={invoice}
        accounts={accounts}
        onCancel={() => setPaymentOpen(false)}
        onSaved={() => {
          setPaymentOpen(false);
          load();
        }}
      />

      <InvoiceAdjustmentModal
        open={adjustmentOpen}
        invoice={invoice}
        onCancel={() => setAdjustmentOpen(false)}
        onSaved={() => {
          setAdjustmentOpen(false);
          load();
        }}
      />

      <Modal
        open={emailOpen}
        onCancel={() => setEmailOpen(false)}
        onOk={() => void enviarCorreo()}
        okText="Enviar"
        cancelText="Cancelar"
        confirmLoading={busy}
        title="Enviar factura por correo"
      >
        <Space direction="vertical" style={{ width: "100%" }} size="small">
          <Typography.Text type="secondary">
            Documento no fiscal: el comprobante electrónico oficial se emite vía PAC (MEJ-019).
          </Typography.Text>
          <label htmlFor="factura-correo-destinatario">Destinatario</label>
          <Input
            id="factura-correo-destinatario"
            type="email"
            value={emailTo}
            onChange={(e) => setEmailTo(e.target.value)}
            placeholder="cliente@correo.com"
          />
        </Space>
      </Modal>
    </Space>
  );
}
