import { useState } from "react";
import {
  Alert,
  App,
  Button,
  DatePicker,
  Descriptions,
  Input,
  Modal,
  Select,
  Space,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import ModalHeading from "@/components/ModalHeading";
import { useAuth } from "@/context/AuthContext";
import {
  importarFacturaXml,
  xmlABase64,
} from "@/services/purchasePricesService";
import type { PurchaseXmlImportResponse } from "@/services/api-contract.generated";
import { getErrorMessage } from "@/utils/errors";
import { money } from "./InvoiceUtils";

interface Props {
  open: boolean;
  onCancel: () => void;
  onImported: () => void;
}

const LIMITE_BYTES = 5 * 1024 * 1024;
const EJEMPLO_SIMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<factura>
  <proveedor>Proveedor de ejemplo</proveedor>
  <fecha>2026-11-28</fecha>
  <numero>FE-001</numero>
  <items>
    <item><sku>P-COMPRA</sku><cantidad>1</cantidad><precio_unitario>100000.00</precio_unitario></item>
  </items>
  <total>100000.00</total>
</factura>`;
const EJEMPLO_INVOICE = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice>
  <InvoiceNumber>FAC-001</InvoiceNumber>
  <IssueDate>2026-11-28</IssueDate>
  <Currency>COP</Currency>
  <Supplier>
    <Name>Comercializadora Ejemplo S.A.S.</Name>
    <TaxId>900123456-7</TaxId>
  </Supplier>
  <LineItems>
    <Item>
      <Description>Servicio de consultoría</Description>
      <Quantity>1</Quantity>
      <UnitPrice>100000.00</UnitPrice>
      <TaxRate>0.19</TaxRate>
      <LineTotal>119000.00</LineTotal>
    </Item>
  </LineItems>
  <Totals>
    <Subtotal>100000.00</Subtotal>
    <TaxTotal>19000.00</TaxTotal>
    <PayableAmount>119000.00</PayableAmount>
  </Totals>
</Invoice>`;
const EJEMPLO_UBL = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>
  <cbc:ID>SETP990000001</cbc:ID>
  <cbc:IssueDate>2026-11-28</cbc:IssueDate>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName>EMPRESA EJEMPLO S.A.S.</cbc:RegistrationName>
        <cbc:CompanyID schemeID="7" schemeName="31">900123456</cbc:CompanyID>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:TaxTotal>
    <cac:TaxSubtotal>
      <cbc:Percent>19.00</cbc:Percent>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:PayableAmount currencyID="COP">119000.00</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:InvoicedQuantity unitCode="94">1.00</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="COP">100000.00</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Description>Servicio de consultoría tecnológica</cbc:Description>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="COP">100000.00</cbc:PriceAmount>
    </cac:Price>
  </cac:InvoiceLine>
</Invoice>`;

const EJEMPLOS = [
  { value: "simple", label: "Factura simple", contenido: EJEMPLO_SIMPLE },
  { value: "invoice", label: "Invoice / LineItems", contenido: EJEMPLO_INVOICE },
  { value: "ubl", label: "UBL 2.1 (DIAN)", contenido: EJEMPLO_UBL },
];

export default function ImportarXmlModal({ open, onCancel, onImported }: Props) {
  const { message } = App.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState("factura-importada.xml");
  const [fecha, setFecha] = useState<dayjs.Dayjs | null>(null);
  const [contenido, setContenido] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState<PurchaseXmlImportResponse | null>(null);

  const verImportes = user?.rol !== "operador" && user?.rol !== "consulta";

  const cerrar = () => {
    setNombre("factura-importada.xml");
    setFecha(null);
    setContenido("");
    setResultado(null);
    onCancel();
  };

  const leerArchivo = async (file: File) => {
    setContenido(await file.text());
    setNombre(file.name);
    return false;
  };

  const importar = async () => {
    const texto = contenido.trim();
    if (!texto.startsWith("<")) {
      message.error("Pega un XML o selecciona un archivo .xml");
      return;
    }
    if (new Blob([texto]).size > LIMITE_BYTES) {
      message.error("El archivo supera el límite de 5 MB");
      return;
    }
    setGuardando(true);
    try {
      const creada = await importarFacturaXml({
        nombre: nombre || "factura-importada.xml",
        contenido_base64: xmlABase64(texto),
        ...(fecha ? { fecha: fecha.format("YYYY-MM-DD") } : {}),
      });
      setResultado(creada);
      onImported();
      message.success(`Factura ${creada.numero} creada como borrador`);
    } catch (err) {
      message.error(getErrorMessage(err, "No se pudo importar el XML"));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={cerrar}
      title={<ModalHeading eyebrow="Compras" title="Importar factura XML" description="Se crea un borrador. Nada se contabiliza hasta que lo confirmes." />}
      width={720}
      footer={
        resultado ? (
          <Space>
            <Button onClick={cerrar}>Cerrar</Button>
            <Button type="primary" onClick={() => { const id = resultado.id; cerrar(); navigate(`/facturas/${id}`); }}>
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
          <Alert
            type={resultado.validacion.puede_confirmar ? "success" : "warning"}
            showIcon
            message={resultado.validacion.puede_confirmar ? "Lista para revisar y confirmar" : "Revisa los avisos antes de confirmar"}
            description={
              resultado.validacion.bloqueos.length > 0
                ? resultado.validacion.bloqueos.map((b) => b.mensaje).join(" ")
                : undefined
            }
          />
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Número">{resultado.numero}</Descriptions.Item>
            <Descriptions.Item label="Líneas importadas">{resultado.lineas_importadas}</Descriptions.Item>
            {verImportes && resultado.total_declarado != null && (
              <Descriptions.Item label="Total declarado">
                {money(Number(resultado.total_declarado))}
              </Descriptions.Item>
            )}
            {verImportes && resultado.validacion.requiere_aprobacion && (
              <Descriptions.Item label="Aprobación">Requiere aprobación por variación de precios</Descriptions.Item>
            )}
          </Descriptions>
        </Space>
      ) : (
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <Typography.Text type="secondary">
            Admite etiquetas en español, Invoice/LineItems y UBL 2.1 de la DIAN. Busca el producto
            por SKU o por descripción exacta, lee el impuesto y comprueba el total declarado.
            La factura usa el consecutivo de la aplicación; el número del XML queda en las notas.
            No confirma la factura ni valida firma, CUFE ni el Anexo Técnico.
          </Typography.Text>
          <Space size="middle" wrap>
            <label htmlFor="xml-ejemplo">Cargar ejemplo</label>
            <Select
              id="xml-ejemplo"
              style={{ width: 220 }}
              virtual={false}
              options={EJEMPLOS.map(({ value, label }) => ({ value, label }))}
              onChange={(valor) => setContenido(EJEMPLOS.find((e) => e.value === valor)?.contenido ?? "")}
              placeholder="Elegir formato"
            />
            <label htmlFor="xml-nombre">Nombre del archivo</label>
            <Input
              id="xml-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              style={{ width: 260 }}
            />
            <label htmlFor="xml-fecha">Fecha</label>
            <DatePicker id="xml-fecha" value={fecha} onChange={setFecha} format="YYYY-MM-DD" />
          </Space>
          <div>
            <label htmlFor="xml-archivo">Archivo XML</label>
            <input id="xml-archivo" type="file" accept=".xml,application/xml,text/xml" onChange={(e) => {
              const archivo = e.target.files?.[0];
              if (archivo) void leerArchivo(archivo);
            }} />
          </div>
          <div>
            <label htmlFor="xml-contenido">Contenido XML</label>
            <Input.TextArea
              id="xml-contenido"
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              rows={10}
              placeholder={EJEMPLO_INVOICE}
            />
          </div>
        </Space>
      )}
    </Modal>
  );
}
