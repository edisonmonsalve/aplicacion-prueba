import { useCallback, useEffect, useState } from "react";
import { App, Button, Card, Descriptions, Modal, Space, Table, Tag, Typography } from "antd";
import { MailOutlined, ReloadOutlined } from "@ant-design/icons";
import PageHeader from "@/components/PageHeader";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { getOutboxMessage, listOutbox, resendOutboxMessage, type OutboxMessage } from "@/services/mailService";
import { getErrorMessage } from "@/utils/errors";

const ESTADO_COLOR: Record<OutboxMessage["estado"], string> = {
  pendiente: "gold",
  enviado: "green",
  error: "red",
};

export default function OutboxPage() {
  useDocumentTitle("Bandeja de correo");
  const { message } = App.useApp();
  const [rows, setRows] = useState<OutboxMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [selected, setSelected] = useState<OutboxMessage | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await listOutbox());
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo cargar la bandeja de correo"));
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    void load();
  }, [load]);

  const ver = async (id: number) => {
    try {
      setSelected(await getOutboxMessage(id));
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo cargar el mensaje"));
    }
  };

  const reenviar = async (id: number) => {
    setBusyId(id);
    try {
      const r = await resendOutboxMessage(id);
      if (r.estado === "enviado") message.success("Correo reenviado");
      else message.warning(r.ultimo_error ?? "El correo quedó en estado de error");
      await load();
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo reenviar el correo"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      <PageHeader
        title="Bandeja de correo"
        description="Correos de facturas enviados o pendientes. Sin SMTP configurado, los mensajes quedan en bandeja local."
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
            Actualizar
          </Button>
        }
      />

      <Card>
        <Table<OutboxMessage>
          rowKey="id"
          loading={loading}
          dataSource={rows}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: "No hay correos en la bandeja" }}
          columns={[
            { title: "Destinatario", dataIndex: "destinatario" },
            { title: "Asunto", dataIndex: "asunto" },
            {
              title: "Estado",
              dataIndex: "estado",
              render: (estado: OutboxMessage["estado"]) => <Tag color={ESTADO_COLOR[estado]}>{estado}</Tag>,
            },
            { title: "Intentos", dataIndex: "intentos", width: 90 },
            { title: "Creado", dataIndex: "created_at", render: (v: string) => v?.replace("T", " ").slice(0, 19) },
            { title: "Enviado", dataIndex: "sent_at", render: (v: string | null) => v ? v.replace("T", " ").slice(0, 19) : "—" },
            {
              title: "Acciones",
              width: 180,
              render: (_: unknown, row) => (
                <Space>
                  <Button size="small" onClick={() => void ver(row.id)}>Ver</Button>
                  <Button
                    size="small"
                    icon={<MailOutlined />}
                    loading={busyId === row.id}
                    onClick={() => void reenviar(row.id)}
                  >
                    Reenviar
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={!!selected}
        onCancel={() => setSelected(null)}
        footer={<Button onClick={() => setSelected(null)}>Cerrar</Button>}
        title={selected?.asunto ?? "Mensaje"}
        width={720}
      >
        {selected && (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Destinatario">{selected.destinatario}</Descriptions.Item>
              <Descriptions.Item label="Estado">
                <Tag color={ESTADO_COLOR[selected.estado]}>{selected.estado}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Intentos">{selected.intentos}</Descriptions.Item>
              <Descriptions.Item label="Último error">{selected.ultimo_error ?? "—"}</Descriptions.Item>
            </Descriptions>
            <Typography.Paragraph style={{ whiteSpace: "pre-wrap", marginBottom: 0 }}>
              {selected.cuerpo}
            </Typography.Paragraph>
          </Space>
        )}
      </Modal>
    </Space>
  );
}
