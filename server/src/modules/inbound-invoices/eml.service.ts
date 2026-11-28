import { HttpError } from "../../utils/http-error.js";

export interface EmlAttachment {
  nombre: string;
  contentType: string;
  contenido: Buffer;
}

function decodeQuotedPrintable(input: string) {
  // QP usa =HH y soft line breaks =\r\n
  const cleaned = input.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === "=" && /^[0-9A-Fa-f]{2}$/.test(cleaned.slice(i + 1, i + 3))) {
      bytes.push(parseInt(cleaned.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(cleaned.charCodeAt(i) & 0xff);
    }
  }
  return Buffer.from(bytes);
}

function decodeBody(body: string, encoding: string | null) {
  const enc = (encoding ?? "").toLowerCase();
  if (enc === "base64") {
    const limpio = body.replace(/\s+/g, "");
    return Buffer.from(limpio, "base64");
  }
  if (enc === "quoted-printable") return decodeQuotedPrintable(body);
  return Buffer.from(body, "utf8");
}

function parseHeaders(raw: string) {
  const headers: Record<string, string> = {};
  const unfolded = raw.replace(/\r?\n[ \t]+/g, " ");
  for (const line of unfolded.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    headers[key] = value;
  }
  return headers;
}

function getBoundary(contentType: string | undefined) {
  if (!contentType) return null;
  const m = contentType.match(/boundary="?([^";]+)"?/i);
  return m ? m[1] : null;
}

function splitParts(body: string, boundary: string) {
  const delim = `--${boundary}`;
  const end = `--${boundary}--`;
  const normalized = body.replace(/\r?\n/g, "\n");
  const chunks = normalized.split(delim);
  const parts: string[] = [];
  for (const chunk of chunks) {
    const c = chunk.trimStart();
    if (!c || c === "--" || c.startsWith("--")) continue;
    const cleaned = c.endsWith(end) ? c : c;
    const withoutEnd = cleaned.replace(/\n--\s*$/, "").replace(/--\s*$/, "");
    if (withoutEnd.trim()) parts.push(withoutEnd.replace(/^\n/, ""));
  }
  return parts;
}

function parsePart(raw: string): { headers: Record<string, string>; body: string } {
  const normalized = raw.replace(/\r?\n/g, "\n");
  const idx = normalized.indexOf("\n\n");
  if (idx < 0) return { headers: {}, body: normalized };
  return {
    headers: parseHeaders(normalized.slice(0, idx)),
    body: normalized.slice(idx + 2),
  };
}

function filenameFromHeaders(headers: Record<string, string>) {
  const cd = headers["content-disposition"] ?? "";
  const ct = headers["content-type"] ?? "";
  const m = cd.match(/filename\*?=(?:UTF-8''|"?)([^";\n]+)/i) || ct.match(/name="?([^";\n]+)"?/i);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1].trim().replace(/"/g, ""));
  } catch {
    return m[1].trim().replace(/"/g, "");
  }
}

function collectAttachments(raw: string, out: EmlAttachment[], depth = 0) {
  if (depth > 5) return;
  const { headers, body } = parsePart(raw);
  const contentType = headers["content-type"] ?? "text/plain";
  const boundary = getBoundary(contentType);

  if (boundary) {
    for (const part of splitParts(body, boundary)) collectAttachments(part, out, depth + 1);
    return;
  }

  const disposition = (headers["content-disposition"] ?? "").toLowerCase();
  const nombre = filenameFromHeaders(headers);
  const ct = contentType.split(";")[0].trim().toLowerCase();
  const isAttachment = disposition.includes("attachment") || Boolean(nombre);
  const isXmlInline = ct.includes("xml") || ct.includes("text/plain");

  if (!isAttachment && !isXmlInline) return;

  const contenido = decodeBody(body, headers["content-transfer-encoding"] ?? null);
  const nombreFinal = nombre ?? (ct.includes("xml") ? "adjunto.xml" : "adjunto.bin");
  out.push({ nombre: nombreFinal, contentType: ct, contenido });
}

export function extraerAdjuntosEml(buffer: Buffer): EmlAttachment[] {
  const raw = buffer.toString("utf8");
  if (!/^[\x20-\x7e\r\n\t]+:/m.test(raw.slice(0, 2000)) && !raw.includes("MIME-Version")) {
    throw new HttpError(400, "El archivo .eml no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
  }
  const adjuntos: EmlAttachment[] = [];
  collectAttachments(raw, adjuntos);
  return adjuntos;
}
