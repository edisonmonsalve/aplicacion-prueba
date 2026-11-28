import { getCompany } from "../company/company.service.js";
import { roundMoney } from "../finance/finance.shared.js";
import { getInvoice } from "./invoices.service.js";
import { rowToLine } from "./invoices.shared.js";

/**
 * MEJ-026: exporta una factura como UBL 2.1 simplificado, con la estructura
 * que usa la DIAN. Es un borrador para revisión: no incluye CUFE, firma,
 * autorización de numeración ni validación del Anexo Técnico. Para transmitir
 * la factura se necesita un PAC (MEJ-019).
 */

const dinero = (valor: unknown) => roundMoney(Number(valor ?? 0)).toFixed(2);

function escapar(valor: unknown) {
  const limpio = String(valor ?? "")
    .split("")
    // Los caracteres de control rompen el documento XML; conservamos tabulación y saltos.
    .filter((caracter) => {
      const codigo = caracter.charCodeAt(0);
      return codigo >= 32 || codigo === 9 || codigo === 10 || codigo === 13;
    })
    .join("");
  return limpio
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function documentoXml(valor: unknown) {
  return String(valor ?? "")
    .replace(/^\s*(NIT|CC|CE|PASAPORTE)\s*/i, "")
    .replace(/[^\d-]/g, "")
    .trim();
}

function bloqueParte(
  etiqueta: "AccountingSupplierParty" | "AccountingCustomerParty",
  nombre: string,
  documento: string,
  esNatural: boolean,
  direccion?: string | null,
  email?: string | null
) {
  const lineas = [
    `  <cac:${etiqueta}>`,
    `    <cbc:AdditionalAccountID>${esNatural ? "2" : "1"}</cbc:AdditionalAccountID>`,
    "    <cac:Party>",
    "      <cac:PartyTaxScheme>",
    `        <cbc:RegistrationName>${escapar(nombre)}</cbc:RegistrationName>`,
  ];
  if (documento) lineas.push(`        <cbc:CompanyID>${escapar(documento)}</cbc:CompanyID>`);
  lineas.push(
    "        <cac:TaxScheme>",
    `          <cbc:ID>${documento ? "01" : "ZZ"}</cbc:ID>`,
    `          <cbc:Name>${documento ? "IVA" : "No aplica"}</cbc:Name>`,
    "        </cac:TaxScheme>",
    "      </cac:PartyTaxScheme>"
  );
  if (direccion || email) {
    lineas.push(
      "      <cac:PartyLegalEntity>",
      "        <cac:RegistrationAddress>",
      `          <cbc:StreetName>${escapar(direccion ?? "")}</cbc:StreetName>`,
      "        </cac:RegistrationAddress>",
      "      </cac:PartyLegalEntity>"
    );
  }
  if (email) {
    lineas.push(
      "      <cac:Contact>",
      `        <cbc:ElectronicMail>${escapar(email)}</cbc:ElectronicMail>`,
      "      </cac:Contact>"
    );
  }
  lineas.push("    </cac:Party>", `  </cac:${etiqueta}>`);
  return lineas.join("\n");
}

export async function generarXmlDian(id: number) {
  const invoice = await getInvoice(id);
  const company = await getCompany();
  // getInvoice mezcla la fila de cabecera con cálculos; TS solo infiere los
  // campos añadidos, así que se leen por nombre los campos de la tabla.
  const datos = invoice as unknown as Record<string, unknown>;
  const texto = (clave: string) => String(datos[clave] ?? "");
  const numeroCampo = (clave: string) => Number(datos[clave] ?? 0);

  // En una venta emitimos nosotros; en una compra el emisor es el proveedor y
  // nuestra empresa aparece como adquiriente.
  const esVenta = texto("tipo") === "venta";
  const emisor = esVenta
    ? { nombre: company.nombre, documento: documentoXml(company.nit), direccion: company.direccion, email: company.email }
    : { nombre: texto("contraparte"), documento: documentoXml(texto("documento")), direccion: null, email: texto("email") };
  const adquiriente = esVenta
    ? { nombre: texto("contraparte"), documento: documentoXml(texto("documento")), direccion: null, email: texto("email") }
    : { nombre: company.nombre, documento: documentoXml(company.nit), direccion: company.direccion, email: company.email };

  const grupos = new Map<string, { id: string; nombre: string; pct: number; base: number; impuesto: number }>();
  const agregar = (clave: string, idTributo: string, nombre: string, pct: number, base: number, impuesto: number) => {
    const actual = grupos.get(clave) ?? { id: idTributo, nombre, pct, base: 0, impuesto: 0 };
    actual.base = roundMoney(actual.base + base);
    actual.impuesto = roundMoney(actual.impuesto + impuesto);
    grupos.set(clave, actual);
  };

  for (const item of invoice.items) {
    const linea = rowToLine(item);
    agregar(`iva-${item.impuesto_pct}`, "01", "IVA", Number(item.impuesto_pct), linea.base, linea.iva);
    if (linea.inc > 0) {
      agregar(`inc-${item.inc_pct}`, "02", "IC", Number(item.inc_pct ?? 0), linea.base, linea.inc);
    }
    if (linea.otro > 0) {
      const nombre = String(item.otro_impuesto_nombre ?? "Otro impuesto");
      agregar(`otro-${nombre}`, "ZZ", nombre, Number(item.otro_impuesto_pct ?? 0), linea.base, linea.otro);
    }
  }

  const subtotales = [...grupos.values()]
    .map(
      (g) => `    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="COP">${dinero(g.base)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="COP">${dinero(g.impuesto)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:Percent>${dinero(g.pct)}</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>${g.id}</cbc:ID>
          <cbc:Name>${escapar(g.nombre)}</cbc:Name>
        </cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>`
    )
    .join("\n");
  const totalImpuestos = roundMoney([...grupos.values()].reduce((suma, g) => suma + g.impuesto, 0));
  const baseTotal = roundMoney(numeroCampo("subtotal") - numeroCampo("descuento_total"));

  const lineas = invoice.items
    .map((item, indice) => {
      const linea = rowToLine(item);
      return `  <cac:InvoiceLine>
    <cbc:ID>${indice + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="94">${Number(item.cantidad)}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="COP">${dinero(linea.base)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Description>${escapar(item.descripcion)}</cbc:Description>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="COP">${dinero(item.precio_unitario)}</cbc:PriceAmount>
    </cac:Price>
  </cac:InvoiceLine>`;
    })
    .join("\n");

  const hora = texto("hora_expedicion");
  const horaXml = /^\d{2}:\d{2}:\d{2}$/.test(hora) ? `${hora}-05:00` : hora;
  const notas = texto("notas");
  const nota = notas ? `  <cbc:Note>${escapar(notas)}</cbc:Note>\n` : "";

  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>10</cbc:CustomizationID>
  <cbc:ProfileID>DIAN 2.1: Factura Electrónica de Venta</cbc:ProfileID>
  <cbc:ProfileExecutionID>2</cbc:ProfileExecutionID>
  <cbc:ID>${escapar(texto("numero"))}</cbc:ID>
  <cbc:IssueDate>${escapar(texto("fecha"))}</cbc:IssueDate>
${horaXml ? `  <cbc:IssueTime>${escapar(horaXml)}</cbc:IssueTime>\n` : ""}${nota}  <cbc:InvoiceTypeCode>01</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>COP</cbc:DocumentCurrencyCode>
${bloqueParte("AccountingSupplierParty", emisor.nombre, emisor.documento, false, emisor.direccion, emisor.email)}
${bloqueParte("AccountingCustomerParty", adquiriente.nombre, adquiriente.documento, texto("tipo_documento_adquirente") === "CC", adquiriente.direccion, adquiriente.email)}
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="COP">${dinero(totalImpuestos)}</cbc:TaxAmount>
${subtotales}
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="COP">${dinero(baseTotal)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="COP">${dinero(baseTotal)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="COP">${dinero(numeroCampo("total"))}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="COP">${dinero(numeroCampo("total_neto"))}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lineas}
</Invoice>
`;

  const nombreArchivo = `factura-${texto("numero").replace(/[^A-Za-z0-9-]/g, "_")}.xml`;
  return { xml, nombreArchivo };
}
