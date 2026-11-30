import { useState } from "react";
import { Alert, App, Button, Descriptions, Input, Modal, Space, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import ModalHeading from "@/components/ModalHeading";
import { archivoABase64, importarCorreoEntrante, type InboundImportResponse } from "@/services/inboundInvoicesService";
import { getErrorMessage } from "@/utils/errors";

interface Props {
  open: boolean;
  onCancel: () => void;
  onImported: () => void;
}

const LIMITE_BYTES = 5 * 1024 * 1024;

export default function ImportarCorreoModal({ open, onCancel, onImported }: Props) {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [remitente, setRemitente] = useState("");
  const [asunto, setAsunto] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState<InboundImportResponse | null>(null);

  const cerrar = () => {
    setRemitente("");
    setAsunto("");
    setArchivo(null);
    setResultado(null);
    onCancel();
  };

  const importar = async () => {
    if (remitente.trim().length < 3) {
      message.error("Ingresa el remitente del correo");
      return;
    }
    if (!archivo) {
      message.error("Selecciona un archivo .xml, .zip, .eml o .pdf");
      return;
    }
    if (archivo.size > LIMITE_BYTES) {
      message.error("El archivo supera el límite de 5 MB");
      return;
    }
    setGuardando(true);
    try {
      const contenido_base64 = await archivoABase64(archivo);
      const data = await importarCorreoEntrante({
        remitente: remitente.trim(),
        asunto: asunto.trim() || undefined,
        nombre_archivo: archivo.name,
        contenido_base64,
      });
      setResultado(data);
      onImported();
      message.success(data.mensaje);
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo importar el correo/archivo"));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={cerrar}
      title={<ModalHeading eyebrow="Compras" title="Importar desde correo" description="Se importa el XML fiscal. El PDF es solo representación gráfica." />}
      width={720}
      footer={
        resultado ? (
          <Space>
            <Button onClick={cerrar}>Cerrar</Button>
            <Button type="primary" onClick={() => { const id = resultado.invoice_id; cerrar(); navigate(`/facturas/${id}`); }}>
              Ver factura
            </Button>
          </Space>
        ) : (
          <Space>
            <Button onClick={cerrar}>Cancelar</Button>
            <Button type="primary" loading={guardando} onClick={importar}>
              Importar
            </Button>
          </Space>
        )
      }
    >
      {resultado ? (
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <Alert type="success" showIcon message={resultado.mensaje} />
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Número">{resultado.numero}</Descriptions.Item>
            <Descriptions.Item label="Adjuntos">
              {resultado.adjuntos.map((a) => `${a.nombre} (${a.mime})`).join(", ") || "—"}
            </Descriptions.Item>
          </Descriptions>
        </Space>
      ) : (
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <Typography.Text type="secondary">
            Admite XML suelto, ZIP con XML y PDF, o archivo .eml con adjuntos. Si solo llega PDF se rechaza
            con mensaje claro; OCR no está soportado en esta fase (MEJ-018).
          </Typography.Text>
          <div>
            <label htmlFor="correo-remitente">Remitente</label>
            <Input id="correo-remitente" value={remitente} onChange={(e) => setRemitente(e.target.value)} placeholder="proveedor@correo.com" />
          </div>
          <div>
            <label htmlFor="correo-asunto">Asunto</label>
            <Input id="correo-asunto" value={asunto} onChange={(e) => setAsunto(e.target.value)} placeholder="Factura electrónica" />
          </div>
          <div>
            <label htmlFor="correo-archivo">Archivo (.xml, .zip, .eml, .pdf)</label>
            <input
              id="correo-archivo"
              type="file"
              accept=".xml,.zip,.eml,.pdf,application/xml,text/xml,application/zip,message/rfc822,application/pdf"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
            />
          </div>
        </Space>
      )}
    </Modal>
  );
}
