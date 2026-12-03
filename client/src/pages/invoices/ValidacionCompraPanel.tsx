import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, Descriptions, Input, List, Modal, Space, Table, Tag, Tooltip, Typography, Upload } from "antd";
import {
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  PaperClipOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import RelativeTime from "@/components/RelativeTime";
import { useAuth } from "@/context/AuthContext";
import {
  archivoABase64,
  decidirAprobacion,
  descargarAdjuntoCompra,
  eliminarAdjuntoCompra,
  getValidacionCompra,
  listarAdjuntosCompra,
  solicitarAprobacion,
  subirAdjuntoCompra,
  verAdjuntoCompra,
} from "@/services/purchasePricesService";
import type { AttachmentResponse, PurchaseValidationResponse } from "@/services/api-contract.generated";
import { getErrorMessage } from "@/utils/errors";
import { canWriteFinance } from "@/utils/roles";
import { money } from "./InvoiceUtils";

interface Props {
  invoiceId: number;
}

const ESTADO_APROBACION: Record<string, string> = {
  pendiente: "Pendiente",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
  invalida: "Invalidada",
};

/** Tamaño legible sin depender del mime ni de decimales innecesarios. */
function formatearBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function etiquetaAdjunto(mime: string) {
  if (mime === "application/pdf") return "PDF";
  if (mime.includes("xml")) return "XML";
  return "Archivo";
}

/** MEJ-003 + MEJ-009: la validación de compras deja de vivir solo en la API. */
export default function ValidacionCompraPanel({ invoiceId }: Props) {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [validacion, setValidacion] = useState<PurchaseValidationResponse | null>(null);
  const [adjuntos, setAdjuntos] = useState<AttachmentResponse[]>([]);
  const [busy, setBusy] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [adjuntoBusy, setAdjuntoBusy] = useState<string | null>(null);
  const [rechazoOpen, setRechazoOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  const aprueba = canWriteFinance(user?.rol);
  const vePrecios = aprueba;
  const puedeEditarAdjuntos = user?.rol !== "consulta" && validacion?.estado === "borrador";

  const cargar = useCallback(async () => {
    try {
      const [v, a] = await Promise.all([
        getValidacionCompra(invoiceId),
        listarAdjuntosCompra(invoiceId).catch(() => [] as AttachmentResponse[]),
      ]);
      setValidacion(v);
      setAdjuntos(a);
    } catch {
      message.error("No se pudo cargar la validación de la compra");
    }
  }, [invoiceId, message]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const ejecutar = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      message.success(ok);
      await cargar();
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo completar la acción"));
    } finally {
      setBusy(false);
    }
  };

  const subirAdjunto = async (file: File) => {
    const esPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    const esXml = file.type === "application/xml" || file.type === "text/xml" || /\.xml$/i.test(file.name);
    if (!esPdf && !esXml) {
      message.error("Solo se permiten archivos PDF o XML");
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error("El adjunto no puede superar 5 MB");
      return false;
    }
    setSubiendo(true);
    try {
      const contenido_base64 = await archivoABase64(file);
      await subirAdjuntoCompra(invoiceId, {
        nombre: file.name,
        contenido_base64,
        mime: esPdf ? "application/pdf" : "application/xml",
      });
      message.success("Adjunto cargado");
      await cargar();
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo cargar el adjunto"));
    } finally {
      setSubiendo(false);
    }
    return false;
  };

  const abrirAdjunto = async (adjunto: AttachmentResponse, accion: "ver" | "descargar") => {
    const clave = `${adjunto.id}:${accion}`;
    setAdjuntoBusy(clave);
    try {
      if (accion === "ver") await verAdjuntoCompra(invoiceId, adjunto);
      else await descargarAdjuntoCompra(invoiceId, adjunto);
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo abrir el adjunto"));
    } finally {
      setAdjuntoBusy(null);
    }
  };

  const quitarAdjunto = (adjunto: AttachmentResponse) => {
    Modal.confirm({
      title: "Eliminar adjunto",
      content: `¿Eliminar "${adjunto.nombre}"?`,
      okText: "Eliminar",
      okButtonProps: { danger: true },
      cancelText: "Cancelar",
      onOk: () => ejecutar(() => eliminarAdjuntoCompra(invoiceId, adjunto.id), "Adjunto eliminado"),
    });
  };

  if (!validacion) return <Card loading />;

  const aprobacion = validacion.aprobacion;
  const pendienteAprobacion =
    validacion.requiere_aprobacion &&
    (!aprobacion || aprobacion.estado === "rechazada" || aprobacion.estado === "invalida");
  const puedeSolicitar = user?.rol !== "consulta" && pendienteAprobacion;

  // Solo se muestran los datos disponibles; la columna se ajusta para que la
  // fila no quede incompleta (evita el aviso de AntD sobre spans).
  const datosValidacion = [
    ...(vePrecios && validacion.umbral_pct != null
      ? [
          <Descriptions.Item key="umbral" label="Umbral">
            {validacion.umbral_pct} %
          </Descriptions.Item>,
        ]
      : []),
    ...(vePrecios && validacion.total_xml != null
      ? [
          <Descriptions.Item key="total-xml" label="Total XML">
            {money(Number(validacion.total_xml))}
          </Descriptions.Item>,
        ]
      : []),
    <Descriptions.Item key="aprobacion" label="Aprobación">
      {aprobacion ? (ESTADO_APROBACION[aprobacion.estado] ?? aprobacion.estado) : "No solicitada"}
    </Descriptions.Item>,
  ];
  const columnasValidacion = Math.max(1, Math.min(3, datosValidacion.length));

  return (
    <Card
      title="Validación de compra"
      extra={
        validacion.puede_confirmar ? (
          <Tag color="green">Lista para confirmar</Tag>
        ) : (
          <Tag color="orange">Revisar avisos</Tag>
        )
      }
    >
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        {validacion.bloqueos.length > 0 ? (
          <Alert
            type="warning"
            showIcon
            title="Antes de confirmar, revisa estos puntos"
            description={
              <ul style={{ marginBottom: 0 }}>
                {validacion.bloqueos.map((b) => (
                  <li key={b.codigo}>{b.mensaje}</li>
                ))}
              </ul>
            }
          />
        ) : (
          <Alert type="success" showIcon title="Sin bloqueos: puedes confirmar la factura" />
        )}

        <Descriptions column={{ xs: 1, md: columnasValidacion }} size="small" bordered>
          {datosValidacion}
        </Descriptions>

        {vePrecios && (validacion.lineas?.length ?? 0) > 0 && (
          <Table
            size="small"
            pagination={false}
            dataSource={validacion.lineas ?? []}
            rowKey="product_id"
            title={() => "Productos con variación de precio"}
            columns={[
              { title: "Producto", dataIndex: "product_id" },
              {
                title: "Variación",
                dataIndex: "variacion_pct",
                render: (v: number | undefined) => (v == null ? "—" : `${Number(v).toFixed(2)} %`),
              },
            ]}
          />
        )}
        {!vePrecios && validacion.requiere_aprobacion && (
          <Typography.Text type="secondary">
            Hay productos con variación de precio. Un administrador o contador debe revisar la solicitud.
          </Typography.Text>
        )}

        <div>
          <div className="ui-adjuntos__cabecera">
            <Typography.Text strong>
              <PaperClipOutlined /> Adjuntos
              {adjuntos.length > 0 && (
                <Typography.Text type="secondary"> ({adjuntos.length})</Typography.Text>
              )}
            </Typography.Text>
            <Typography.Text type="secondary">
              PDF o XML · máx. 5 MB
            </Typography.Text>
          </div>
          {adjuntos.length > 0 ? (
            <List
              size="small"
              bordered
              dataSource={adjuntos}
              style={{ marginBottom: 8 }}
              renderItem={(a) => (
                <List.Item
                  actions={[
                    ...(a.mime === "application/pdf"
                      ? [
                          <Tooltip key="ver" title="Ver adjunto">
                            <Button
                              type="text"
                              icon={<EyeOutlined />}
                              aria-label={`Ver adjunto ${a.nombre}`}
                              loading={adjuntoBusy === `${a.id}:ver`}
                              onClick={() => void abrirAdjunto(a, "ver")}
                            />
                          </Tooltip>,
                        ]
                      : []),
                    <Tooltip key="descargar" title="Descargar adjunto">
                      <Button
                        type="text"
                        icon={<DownloadOutlined />}
                        aria-label={`Descargar adjunto ${a.nombre}`}
                        loading={adjuntoBusy === `${a.id}:descargar`}
                        onClick={() => void abrirAdjunto(a, "descargar")}
                      />
                    </Tooltip>,
                    ...(puedeEditarAdjuntos
                      ? [
                          <Tooltip key="del" title="Eliminar adjunto">
                            <Button
                              type="text"
                              danger
                              icon={<DeleteOutlined />}
                              aria-label={`Eliminar adjunto ${a.nombre}`}
                              onClick={() => quitarAdjunto(a)}
                            />
                          </Tooltip>,
                        ]
                      : []),
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      a.mime === "application/pdf" ? (
                        <FilePdfOutlined className="ui-adjuntos__icono" />
                      ) : (
                        <FileTextOutlined className="ui-adjuntos__icono" />
                      )
                    }
                    title={<span title={a.nombre}>{a.nombre}</span>}
                    description={
                      <Space size={6} wrap>
                        <Tag>{etiquetaAdjunto(a.mime)}</Tag>
                        <Typography.Text type="secondary">
                          {formatearBytes(a.tamano_bytes)}
                        </Typography.Text>
                        <Typography.Text type="secondary">·</Typography.Text>
                        <RelativeTime value={a.created_at} />
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          ) : (
            <div className="ui-adjuntos__vacio">
              <Typography.Text type="secondary">
                {puedeEditarAdjuntos
                  ? "Aún no hay adjuntos. Añade el PDF o XML de la compra."
                  : "Esta compra no tiene adjuntos."}
              </Typography.Text>
            </div>
          )}
          {puedeEditarAdjuntos && (
            <Upload
              accept=".pdf,.xml,application/pdf,application/xml,text/xml"
              showUploadList={false}
              beforeUpload={subirAdjunto}
              disabled={subiendo}
            >
              <Button icon={<UploadOutlined />} loading={subiendo}>
                Subir PDF o XML
              </Button>
            </Upload>
          )}
        </div>

        <Space wrap>
          {puedeSolicitar && (
            <Button
              disabled={busy}
              onClick={() =>
                void ejecutar(() => solicitarAprobacion(invoiceId), "Aprobación solicitada")
              }
            >
              Solicitar aprobación
            </Button>
          )}
          {aprueba && aprobacion?.estado === "pendiente" && (
            <>
              <Button
                type="primary"
                disabled={busy}
                onClick={() =>
                  void ejecutar(
                    () => decidirAprobacion(aprobacion.id, true),
                    "Precios aprobados"
                  )
                }
              >
                Aprobar precios
              </Button>
              <Button
                danger
                disabled={busy}
                onClick={() => {
                  setMotivo("");
                  setRechazoOpen(true);
                }}
              >
                Rechazar
              </Button>
            </>
          )}
        </Space>
      </Space>

      <Modal
        open={rechazoOpen}
        title="Rechazar aprobación"
        onCancel={() => setRechazoOpen(false)}
        onOk={() => {
          if (!aprobacion || !motivo.trim()) {
            message.error("Escribe el motivo del rechazo");
            return;
          }
          setRechazoOpen(false);
          void ejecutar(
            () => decidirAprobacion(aprobacion.id, false, motivo.trim()),
            "Aprobación rechazada"
          );
        }}
        okText="Rechazar"
        cancelText="Cancelar"
      >
        <label htmlFor="motivo-rechazo">Motivo</label>
        <Input.TextArea
          id="motivo-rechazo"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          rows={3}
          maxLength={500}
        />
      </Modal>
    </Card>
  );
}
