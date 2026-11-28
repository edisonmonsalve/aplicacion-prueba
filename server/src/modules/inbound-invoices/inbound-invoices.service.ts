import type { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { pool } from "../../config/Db.js";
import type { AuthUser } from "../../types/express.js";
import { HttpError } from "../../utils/http-error.js";
import { auditFinance } from "../finance/finance.shared.js";
import { addAttachment, importarFacturaXml } from "../purchase-prices/purchase-prices.service.js";
import { decodificarBase64, detectarTipoAdjunto } from "../purchase-prices/purchase-prices.validation.js";
import { MAX_ADJUNTO_BYTES } from "../purchase-prices/purchase-prices.shared.js";
import { extraerAdjuntosEml } from "./eml.service.js";
import { extraerZip } from "./zip.service.js";

export const CODIGOS_CORREO_ENTRANTE = {
  CORREO_SIN_XML: "CORREO_SIN_XML",
  ARCHIVO_NO_ADMITIDO: "ARCHIVO_NO_ADMITIDO",
} as const;

interface ArchivoExtraido {
  nombre: string;
  contenido: Buffer;
  tipo: "xml" | "pdf" | "zip" | "eml" | "desconocido";
}

function tipoPorNombreYContenido(nombre: string, contenido: Buffer): ArchivoExtraido["tipo"] {
  const lower = nombre.toLowerCase();
  if (lower.endsWith(".zip")) return "zip";
  if (lower.endsWith(".eml")) return "eml";
  const detectado = detectarTipoAdjunto(contenido);
  if (detectado === "xml") return "xml";
  if (detectado === "pdf") return "pdf";
  if (lower.endsWith(".xml")) return "xml";
  if (lower.endsWith(".pdf")) return "pdf";
  return "desconocido";
}

function asegurarTamano(bytes: Buffer, nombre: string) {
  if (bytes.length > MAX_ADJUNTO_BYTES) {
    throw new HttpError(400, `El archivo ${nombre} supera el límite de 5 MB`, {
      code: CODIGOS_CORREO_ENTRANTE.ARCHIVO_NO_ADMITIDO,
    });
  }
}

function decodificarEntrada(contenidoBase64: string) {
  try {
    return decodificarBase64(contenidoBase64);
  } catch (err) {
    throw new HttpError(400, (err as Error).message, {
      code: CODIGOS_CORREO_ENTRANTE.ARCHIVO_NO_ADMITIDO,
    });
  }
}

function extraerDesdeZip(buffer: Buffer, nombreZip: string): ArchivoExtraido[] {
  void nombreZip;
  return extraerZip(buffer).map((e) => {
    asegurarTamano(e.contenido, e.nombre);
    return {
      nombre: e.nombre,
      contenido: e.contenido,
      tipo: tipoPorNombreYContenido(e.nombre, e.contenido),
    };
  });
}

function extraerDesdeEml(buffer: Buffer): ArchivoExtraido[] {
  return extraerAdjuntosEml(buffer).map((a) => {
    asegurarTamano(a.contenido, a.nombre);
    return {
      nombre: a.nombre,
      contenido: a.contenido,
      tipo: tipoPorNombreYContenido(a.nombre, a.contenido),
    };
  });
}

function recolectarArchivos(nombreArchivo: string, buffer: Buffer): ArchivoExtraido[] {
  asegurarTamano(buffer, nombreArchivo);
  const tipo = tipoPorNombreYContenido(nombreArchivo, buffer);
  if (tipo === "zip") return extraerDesdeZip(buffer, nombreArchivo);
  if (tipo === "eml") return extraerDesdeEml(buffer);
  return [{ nombre: nombreArchivo, contenido: buffer, tipo }];
}

function construirNotas(remitente: string, nombreArchivo: string, asunto?: string) {
  const partes = [
    `Correo de: ${remitente.trim()}`,
    `Archivo: ${nombreArchivo.trim()}`,
  ];
  if (asunto?.trim()) partes.push(`Asunto: ${asunto.trim()}`);
  return partes.join(" | ").slice(0, 500);
}

async function registrarInbound(input: {
  remitente: string;
  asunto: string;
  nombreArchivo: string;
  tipo: "xml" | "zip" | "pdf" | "correo";
  estado: "procesado" | "rechazado";
  invoiceId: number | null;
  detalle: string;
}) {
  await pool.query<ResultSetHeader>(
    `INSERT INTO email_inbound
      (remitente, asunto, nombre_archivo, tipo, estado, invoice_id, detalle, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      input.remitente,
      input.asunto,
      input.nombreArchivo,
      input.tipo,
      input.estado,
      input.invoiceId,
      input.detalle.slice(0, 2000),
    ]
  );
}

export async function importarDesdeCorreo(
  input: {
    remitente: string;
    asunto?: string;
    nombreArchivo: string;
    contenidoBase64: string;
    usuarioId: number;
  },
  actor: AuthUser
) {
  const remitente = input.remitente.trim();
  const asunto = (input.asunto ?? "").trim();
  const nombreArchivo = input.nombreArchivo.trim();
  const buffer = decodificarEntrada(input.contenidoBase64);
  const tipoEntrada = tipoPorNombreYContenido(nombreArchivo, buffer);
  const tipoRegistro: "xml" | "zip" | "pdf" | "correo" =
    tipoEntrada === "eml" ? "correo" : tipoEntrada === "zip" ? "zip" : tipoEntrada === "pdf" ? "pdf" : "xml";

  const archivos = recolectarArchivos(nombreArchivo, buffer);

  const xmls = archivos.filter((a) => a.tipo === "xml");
  const pdfs = archivos.filter((a) => a.tipo === "pdf");

  if (xmls.length === 0) {
    if (pdfs.length > 0) {
      await registrarInbound({
        remitente,
        asunto,
        nombreArchivo,
        tipo: tipoRegistro,
        estado: "rechazado",
        invoiceId: null,
        detalle: "Solo se recibió PDF; OCR no soportado en esta fase (MEJ-018).",
      });
      throw new HttpError(
        400,
        "Se recibió solo PDF. El PDF es representación gráfica; envía el XML oficial o un ZIP con XML y PDF. OCR no soportado en esta fase (MEJ-018).",
        { code: CODIGOS_CORREO_ENTRANTE.CORREO_SIN_XML }
      );
    }
    await registrarInbound({
      remitente,
      asunto,
      nombreArchivo,
      tipo: tipoRegistro,
      estado: "rechazado",
      invoiceId: null,
      detalle: "No se encontró un archivo XML válido.",
    });
    throw new HttpError(400, "No se encontró un archivo XML válido en el correo/archivo.", {
      code: CODIGOS_CORREO_ENTRANTE.CORREO_SIN_XML,
    });
  }

  const xml = xmls[0];
  const notas = construirNotas(remitente, nombreArchivo, asunto);

  let importado;
  try {
    importado = await importarFacturaXml(
      {
        nombre: xml.nombre || "factura-correo.xml",
        contenido_base64: xml.contenido.toString("base64"),
      },
      actor
    );
  } catch (err) {
    const detalle = err instanceof Error ? err.message : "Error al importar XML";
    await registrarInbound({
      remitente,
      asunto,
      nombreArchivo,
      tipo: tipoRegistro,
      estado: "rechazado",
      invoiceId: null,
      detalle,
    });
    throw err;
  }

  // Agregar nota con origen sin superar 2000 chars.
  try {
    const [rows] = await pool.query<RowDataPacket[]>("SELECT notas FROM invoices WHERE id = ?", [importado.id]);
    const actual = String(rows[0]?.notas ?? "");
    const nueva = [actual.trim(), notas].filter(Boolean).join(" | ").slice(0, 2000);
    await pool.query("UPDATE invoices SET notas = ? WHERE id = ?", [nueva, importado.id]);
  } catch {
    // no bloquea la importación
  }

  const adjuntos: { id: number; nombre: string; mime: string; tamano_bytes: number }[] = [
    { id: importado.adjunto_id, nombre: xml.nombre, mime: "application/xml", tamano_bytes: xml.contenido.length },
  ];

  for (const pdf of pdfs) {
    try {
      const adj = await addAttachment(
        importado.id,
        {
          nombre: pdf.nombre || "representacion-grafica.pdf",
          contenido_base64: pdf.contenido.toString("base64"),
          mime: "application/pdf",
        },
        actor
      );
      adjuntos.push(adj);
    } catch {
      // PDF de apoyo no debe tumbar la importación del XML fiscal.
    }
  }

  await registrarInbound({
    remitente,
    asunto,
    nombreArchivo,
    tipo: tipoRegistro,
    estado: "procesado",
    invoiceId: importado.id,
    detalle: `Importado como ${importado.numero}.`,
  });

  // Auditoría liviana de metadatos.
  try {
    const conn = await pool.getConnection();
    try {
      await auditFinance(conn, actor.id, "invoice", importado.id, "importar_correo", null, {
        remitente,
        nombre_archivo: nombreArchivo,
        tipo: tipoRegistro,
      });
    } finally {
      conn.release();
    }
  } catch { /* no bloquear */ }

  return {
    invoice_id: importado.id,
    numero: importado.numero,
    mensaje: "Factura importada desde correo/archivo. Revisa el borrador antes de confirmar.",
    adjuntos,
  };
}
