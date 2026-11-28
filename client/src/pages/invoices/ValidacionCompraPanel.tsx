import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, Descriptions, Input, Modal, Space, Table, Tag, Typography } from "antd";
import { useAuth } from "@/context/AuthContext";
import {
  decidirAprobacion,
  getValidacionCompra,
  solicitarAprobacion,
} from "@/services/purchasePricesService";
import type { PurchaseValidationResponse } from "@/services/api-contract.generated";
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

/** MEJ-003 + MEJ-009: la validación de compras deja de vivir solo en la API. */
export default function ValidacionCompraPanel({ invoiceId }: Props) {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [validacion, setValidacion] = useState<PurchaseValidationResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [rechazoOpen, setRechazoOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  const aprueba = canWriteFinance(user?.rol);
  const vePrecios = aprueba;

  const cargar = useCallback(async () => {
    try {
      setValidacion(await getValidacionCompra(invoiceId));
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

  if (!validacion) return <Card loading />;

  const aprobacion = validacion.aprobacion;
  const pendienteAprobacion =
    validacion.requiere_aprobacion &&
    (!aprobacion || aprobacion.estado === "rechazada" || aprobacion.estado === "invalida");
  const puedeSolicitar = user?.rol !== "consulta" && pendienteAprobacion;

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
            message="Antes de confirmar, revisa estos puntos"
            description={
              <ul style={{ marginBottom: 0 }}>
                {validacion.bloqueos.map((b) => (
                  <li key={b.codigo}>{b.mensaje}</li>
                ))}
              </ul>
            }
          />
        ) : (
          <Alert type="success" showIcon message="Sin bloqueos: puedes confirmar la factura" />
        )}

        <Descriptions column={{ xs: 1, md: 3 }} size="small" bordered>
          <Descriptions.Item label="Adjunto">{validacion.tiene_adjunto ? "Sí" : "No"}</Descriptions.Item>
          {vePrecios && validacion.umbral_pct != null && (
            <Descriptions.Item label="Umbral">{validacion.umbral_pct} %</Descriptions.Item>
          )}
          {vePrecios && validacion.total_xml != null && (
            <Descriptions.Item label="Total XML">{money(Number(validacion.total_xml))}</Descriptions.Item>
          )}
          <Descriptions.Item label="Aprobación">
            {aprobacion ? (ESTADO_APROBACION[aprobacion.estado] ?? aprobacion.estado) : "No solicitada"}
          </Descriptions.Item>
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
