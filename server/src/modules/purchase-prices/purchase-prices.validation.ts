import type { RowDataPacket } from "mysql2/promise";
import { roundMoney } from "../finance/finance.shared.js";
import { totalsFromRows } from "../invoices/invoices.shared.js";
import { MAX_ADJUNTO_BYTES, TOLERANCIA_TOTALES } from "./purchase-prices.shared.js";

const num = (valor: unknown) => Number(valor ?? 0);

/**
 * Decodifica un adjunto base64 con comprobación de canonicalidad. Los saltos de
 * línea se permiten porque es habitual que el contenido venga de un correo.
 */
export function decodificarBase64(contenido: string) {
  const limpio = contenido.replace(/\s/g, "");
  if (!limpio || limpio.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(limpio)) {
    throw new Error("El contenido base64 no es válido");
  }
  const bytes = Buffer.from(limpio, "base64");
  if (bytes.toString("base64") !== limpio) {
    throw new Error("El contenido base64 no es válido");
  }
  if (bytes.length > MAX_ADJUNTO_BYTES) {
    throw new Error(`El adjunto supera el límite de ${MAX_ADJUNTO_BYTES} bytes`);
  }
  return bytes;
}

/** Fase 1: sin parser XML nuevo. Se rechaza cualquier DTD o entidad externa. */
export function xmlSeguro(texto: string) {
  const xml = texto.replace(/^\uFEFF/, "").trim();
  if (!xml.startsWith("<") || /<!DOCTYPE|<!ENTITY|SYSTEM|PUBLIC/i.test(xml)) return false;
  return /<\/[A-Za-z_][\w:.-]*\s*>\s*$/.test(xml) || /\/>\s*$/.test(xml);
}

const ETIQUETAS_TOTAL = new Set([
  "total",
  "totalgeneral",
  "valortotal",
  "totalapagar",
  "grandtotal",
  "payableamount",
]);

/** Extrae el total declarado en un XML simple; devuelve null si no lo encuentra. */
export function extraerTotalXml(texto: string) {
  if (!xmlSeguro(texto)) return null;
  for (const match of texto.matchAll(/<([A-Za-z_][\w:.-]*)\s*[^>]*>\s*([\d]+(?:[.,]\d{1,2})?)\s*<\/\1>/gi)) {
    const etiqueta = match[1].split(":").pop()!.toLowerCase();
    if (ETIQUETAS_TOTAL.has(etiqueta)) {
      return Number(match[2].replace(",", "."));
    }
  }
  return null;
}

/** Entidades mínimas permitidas en el piloto; DTD y entidades externas se rechazan antes. */
function decodificarEntidades(texto: string) {
  return texto
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&amp;/g, "&");
}

/** Quita prefijos de espacio de nombres para leer etiquetas simples del piloto. */
function sinPrefijos(xml: string) {
  return xml.replace(/<\/?[A-Za-z_][\w.-]*:/g, (prefijo) =>
    prefijo.startsWith("</") ? "</" : "<"
  );
}

function valorEtiqueta(xml: string, etiqueta: string) {
  const match = xml.match(new RegExp(`<${etiqueta}\\b[^>]*>([\\s\\S]*?)<\\/${etiqueta}>`, "i"));
  if (!match) return null;
  const valor = decodificarEntidades(match[1]).replace(/\s+/g, " ").trim();
  return valor || null;
}

/** Limita la búsqueda a un bloque (Supplier, Totals) para no mezclar Name con Customer. */
function bloqueEtiqueta(xml: string, etiqueta: string) {
  const match = xml.match(new RegExp(`<${etiqueta}\\b[^>]*>([\\s\\S]*?)<\\/${etiqueta}>`, "i"));
  return match ? match[1] : xml;
}

function numeroXml(valor: string | null, etiqueta: string) {
  if (valor === null) {
    throw new Error(`Falta la etiqueta ${etiqueta} en el XML`);
  }
  const numero = Number(valor.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(numero)) {
    throw new Error(`La etiqueta ${etiqueta} no contiene un número válido`);
  }
  return numero;
}

export interface LineaXmlImportada {
  sku: string | null;
  descripcion: string | null;
  cantidad: number;
  precio_unitario: number;
  impuesto_pct: number;
}

export interface FacturaXmlImportada {
  contraparte: string;
  documento: string | null;
  fecha: string | null;
  numero: string | null;
  items: LineaXmlImportada[];
  total_declarado: number | null;
}

/** Detecta UBL 2.1 por sus bloques característicos, con o sin prefijos. */
function esUbl(xml: string) {
  return /<AccountingSupplierParty\b/i.test(xml) || /<InvoiceLine\b/i.test(xml);
}

/**
 * Parser piloto para un subconjunto acotado de XML de proveedores. Acepta
 * etiquetas en español, el formato Invoice/LineItems y UBL 2.1 (DIAN). No
 * valida firma, CUFE ni el Anexo Técnico: solo lee una lista blanca de
 * etiquetas y rechaza DTD/entidades externas con `xmlSeguro`.
 */
export function parsearFacturaXml(texto: string): FacturaXmlImportada {
  if (!xmlSeguro(texto)) {
    throw new Error("El XML no es válido o contiene DTD/entidades externas");
  }
  const xml = sinPrefijos(texto);
  const ubl = esUbl(xml);

  const proveedor = ubl
    ? bloqueEtiqueta(xml, "AccountingSupplierParty")
    : bloqueEtiqueta(xml, "Supplier");
  const contraparte = ubl
    ? valorEtiqueta(proveedor, "RegistrationName")
    : valorEtiqueta(proveedor, "razon_social") ??
      valorEtiqueta(proveedor, "proveedor") ??
      valorEtiqueta(proveedor, "contraparte") ??
      valorEtiqueta(proveedor, "Name");
  if (!contraparte || contraparte.length < 2 || contraparte.length > 200) {
    throw new Error("El XML necesita un proveedor de entre 2 y 200 caracteres");
  }

  const documento = ubl
    ? valorEtiqueta(proveedor, "CompanyID")
    : valorEtiqueta(proveedor, "documento") ??
      valorEtiqueta(proveedor, "nit") ??
      valorEtiqueta(proveedor, "TaxId");
  if (documento && documento.length > 50) {
    throw new Error("El documento del proveedor supera 50 caracteres");
  }
  const numero = ubl
    ? valorEtiqueta(xml, "ID")
    : valorEtiqueta(xml, "numero") ??
      valorEtiqueta(xml, "numero_factura") ??
      valorEtiqueta(xml, "InvoiceNumber");
  const fecha = valorEtiqueta(xml, "fecha") ?? valorEtiqueta(xml, "IssueDate");
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error("La fecha del XML debe tener formato AAAA-MM-DD");
  }

  // En UBL el impuesto se declara una sola vez en TaxTotal; en los formatos
  // simples puede venir por línea o no venir.
  const textoImpuestoGlobal = ubl
    ? valorEtiqueta(bloqueEtiqueta(xml, "TaxTotal"), "Percent")
    : null;
  let impuestoGlobal = 0;
  if (textoImpuestoGlobal !== null) {
    impuestoGlobal = numeroXml(textoImpuestoGlobal, "Percent");
    if (impuestoGlobal < 0 || impuestoGlobal > 100) {
      throw new Error("El impuesto debe estar entre 0 y 100");
    }
  }

  const bloques = ubl
    ? [...xml.matchAll(/<InvoiceLine\b[^>]*>([\s\S]*?)<\/InvoiceLine>/gi)].map((m) => m[1])
    : [...xml.matchAll(/<(item|linea|detalle)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]);
  if (bloques.length === 0) {
    throw new Error("El XML no contiene líneas con producto, cantidad y precio unitario");
  }
  if (bloques.length > 200) {
    throw new Error("El XML supera el límite de 200 líneas del piloto");
  }

  const items = bloques.map((bloque): LineaXmlImportada => {
    const sku = ubl ? null : valorEtiqueta(bloque, "sku") ?? valorEtiqueta(bloque, "codigo");
    const descripcion = valorEtiqueta(bloque, "descripcion") ?? valorEtiqueta(bloque, "Description");
    if ((!sku && !descripcion) || (sku && sku.length > 50) || (descripcion && descripcion.length > 300)) {
      throw new Error("Cada línea necesita un SKU o una descripción de hasta 300 caracteres");
    }
    const cantidad = numeroXml(
      valorEtiqueta(bloque, "cantidad") ??
        valorEtiqueta(bloque, "Quantity") ??
        valorEtiqueta(bloque, "InvoicedQuantity"),
      "cantidad/Quantity/InvoicedQuantity"
    );
    const precio_unitario = numeroXml(
      valorEtiqueta(bloque, "precio_unitario") ??
        valorEtiqueta(bloque, "precio") ??
        valorEtiqueta(bloque, "UnitPrice") ??
        valorEtiqueta(bloque, "PriceAmount"),
      "precio_unitario/UnitPrice/PriceAmount"
    );
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error("La cantidad debe ser un entero positivo");
    }
    if (precio_unitario <= 0 || precio_unitario > 9_999_999_999) {
      throw new Error("El precio unitario debe estar entre 0.01 y 9.999.999.999");
    }

    let impuesto_pct = impuestoGlobal;
    if (!ubl) {
      const textoImpuesto =
        valorEtiqueta(bloque, "impuesto_pct") ?? valorEtiqueta(bloque, "TaxRate");
      if (textoImpuesto !== null) {
        const valor = numeroXml(textoImpuesto, "impuesto_pct/TaxRate");
        // TaxRate suele venir como fracción (0.19); impuesto_pct ya es porcentaje.
        impuesto_pct = valor <= 1 ? roundMoney(valor * 100) : valor;
        if (impuesto_pct < 0 || impuesto_pct > 100) {
          throw new Error("El impuesto debe estar entre 0 y 100");
        }
      }
    }

    const textoTotalLinea = ubl
      ? valorEtiqueta(bloque, "LineExtensionAmount")
      : valorEtiqueta(bloque, "total_linea") ?? valorEtiqueta(bloque, "LineTotal");
    if (textoTotalLinea !== null) {
      const declarado = numeroXml(textoTotalLinea, "total de línea");
      // LineExtensionAmount de UBL es el valor sin impuesto; LineTotal del
      // formato Invoice sí incluye el impuesto de la línea.
      const calculado = roundMoney(
        cantidad * precio_unitario * (ubl ? 1 : 1 + impuesto_pct / 100)
      );
      if (Math.abs(declarado - calculado) > 0.01) {
        throw new Error("El total de la línea no coincide con cantidad, precio e impuesto");
      }
    }

    return {
      sku: sku ?? null,
      descripcion: descripcion ?? null,
      cantidad,
      precio_unitario,
      impuesto_pct,
    };
  });

  return {
    contraparte,
    documento,
    fecha,
    numero,
    items,
    total_declarado: extraerTotalXml(xml),
  };
}

export type TipoAdjunto = "pdf" | "xml";

/** Detecta el tipo por magic bytes, no solo por la extensión declarada. */
export function detectarTipoAdjunto(bytes: Buffer): TipoAdjunto | null {
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  const inicio = bytes.subarray(0, 512).toString("utf8").replace(/^\uFEFF/, "").trim();
  // El encabezado basta para decidir, pero la comprobación de seguridad se
  // hace sobre el documento completo: un XML real puede superar 512 bytes.
  if (inicio.startsWith("<") && xmlSeguro(bytes.toString("utf8"))) return "xml";
  return null;
}

/** Devuelve el MIME canónico del adjunto o null si el tipo no está permitido. */
export function mimeAdjunto(tipo: TipoAdjunto) {
  return tipo === "pdf" ? "application/pdf" : "application/xml";
}

/**
 * Comprueba que las cifras de la cabecera cuadren con las líneas. Se usa la
 * misma función de cálculo que al crear la factura; la tolerancia evita
 * rechazar diferencias de un centavo por redondeo.
 */
export function totalesCuadran(inv: RowDataPacket, items: RowDataPacket[]) {
  const calculado = totalsFromRows(items);
  const retenciones = roundMoney(
    num(inv.retencion_fuente) + num(inv.retencion_iva) + num(inv.retencion_ica)
  );
  const esperado: Record<string, number> = {
    subtotal: calculado.subtotal,
    descuento_total: calculado.descuento_total,
    impuesto_total: calculado.impuesto_total,
    inc_total: calculado.inc_total,
    otros_impuestos_total: calculado.otros_impuestos_total,
    total: calculado.total,
    total_neto: roundMoney(calculado.total - retenciones),
  };
  const diferencias = Object.entries(esperado)
    .filter(([campo, valor]) => Math.abs(num(inv[campo]) - valor) > TOLERANCIA_TOTALES)
    .map(([campo, valor]) => ({ campo, esperado: valor, declarado: num(inv[campo]) }));
  return { cuadran: diferencias.length === 0, diferencias, esperado };
}
