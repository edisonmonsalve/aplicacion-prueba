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

export interface FacturaXmlImportada {
  contraparte: string;
  documento: string | null;
  fecha: string | null;
  numero: string | null;
  items: { sku: string; cantidad: number; precio_unitario: number }[];
  total_declarado: number | null;
}

/**
 * Parser piloto para un subconjunto acotado de XML de proveedores. No intenta
 * cubrir formatos fiscales completos: solo lee una lista blanca de etiquetas y
 * rechaza DTD/entidades externas con `xmlSeguro`.
 */
export function parsearFacturaXml(texto: string): FacturaXmlImportada {
  if (!xmlSeguro(texto)) {
    throw new Error("El XML no es válido o contiene DTD/entidades externas");
  }
  const xml = sinPrefijos(texto);

  const contraparte =
    valorEtiqueta(xml, "razon_social") ??
    valorEtiqueta(xml, "proveedor") ??
    valorEtiqueta(xml, "contraparte");
  if (!contraparte || contraparte.length < 2 || contraparte.length > 200) {
    throw new Error("El XML necesita un proveedor de entre 2 y 200 caracteres");
  }

  const documento = valorEtiqueta(xml, "documento") ?? valorEtiqueta(xml, "nit");
  if (documento && documento.length > 50) {
    throw new Error("El documento del proveedor supera 50 caracteres");
  }
  const numero = valorEtiqueta(xml, "numero") ?? valorEtiqueta(xml, "numero_factura");
  const fecha = valorEtiqueta(xml, "fecha");
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error("La fecha del XML debe tener formato AAAA-MM-DD");
  }

  const bloques = [...xml.matchAll(/<(item|linea|detalle)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(
    (m) => m[2]
  );
  if (bloques.length === 0) {
    throw new Error("El XML no contiene líneas <item> con SKU, cantidad y precio unitario");
  }
  if (bloques.length > 200) {
    throw new Error("El XML supera el límite de 200 líneas del piloto");
  }

  const items = bloques.map((bloque) => {
    const sku = valorEtiqueta(bloque, "sku") ?? valorEtiqueta(bloque, "codigo");
    if (!sku || sku.length > 50) {
      throw new Error("Cada línea necesita un SKU de hasta 50 caracteres");
    }
    const cantidad = numeroXml(valorEtiqueta(bloque, "cantidad"), "cantidad");
    const precio_unitario = numeroXml(
      valorEtiqueta(bloque, "precio_unitario") ?? valorEtiqueta(bloque, "precio"),
      "precio_unitario"
    );
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error("La cantidad debe ser un entero positivo");
    }
    if (precio_unitario <= 0 || precio_unitario > 9_999_999_999) {
      throw new Error("El precio unitario debe estar entre 0.01 y 9.999.999.999");
    }
    return { sku, cantidad, precio_unitario };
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
  if (inicio.startsWith("<") && xmlSeguro(inicio)) return "xml";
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
