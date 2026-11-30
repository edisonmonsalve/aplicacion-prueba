import { inflateRawSync } from "node:zlib";
import { HttpError } from "../../utils/http-error.js";

export interface ZipEntry {
  nombre: string;
  contenido: Buffer;
}

const MAX_ENTRADAS = 10;
const MAX_BYTES_POR_ARCHIVO = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024;

function leerUInt16(buf: Buffer, off: number) {
  return buf.readUInt16LE(off);
}
function leerUInt32(buf: Buffer, off: number) {
  return buf.readUInt32LE(off);
}

function buscarEocd(buf: Buffer) {
  // EOCD mínimo 22 bytes, comentario max 65535.
  const min = Math.max(0, buf.length - 22 - 65535);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x05 && buf[i + 3] === 0x06) {
      return i;
    }
  }
  return -1;
}

function nombreSeguro(nombre: string) {
  const limpio = nombre.replace(/\\/g, "/");
  if (!limpio || limpio.endsWith("/")) return null; // directorio
  if (limpio.startsWith("/") || /^[A-Za-z]:/.test(limpio)) return null;
  const partes = limpio.split("/").filter(Boolean);
  if (partes.some((p) => p === ".." || p === ".")) return null;
  return partes.join("/");
}

export function extraerZip(buffer: Buffer): ZipEntry[] {
  if (buffer.length < 22) throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
  const eocd = buscarEocd(buffer);
  if (eocd < 0) throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });

  const totalEntradas = leerUInt16(buffer, eocd + 10);
  const cdSize = leerUInt32(buffer, eocd + 12);
  const cdOffset = leerUInt32(buffer, eocd + 16);
  if (totalEntradas > MAX_ENTRADAS) {
    throw new HttpError(400, `El ZIP supera el límite de ${MAX_ENTRADAS} entradas`, { code: "ARCHIVO_NO_ADMITIDO" });
  }
  if (cdOffset + cdSize > buffer.length) {
    throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
  }

  const entradas: ZipEntry[] = [];
  let offset = cdOffset;
  let totalBytes = 0;

  for (let i = 0; i < totalEntradas; i++) {
    if (offset + 46 > buffer.length) throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
    if (leerUInt32(buffer, offset) !== 0x02014b50) {
      throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
    }
    const flags = leerUInt16(buffer, offset + 8);
    const method = leerUInt16(buffer, offset + 10);
    const compressedSize = leerUInt32(buffer, offset + 20);
    const uncompressedSize = leerUInt32(buffer, offset + 24);
    const nameLen = leerUInt16(buffer, offset + 28);
    const extraLen = leerUInt16(buffer, offset + 30);
    const commentLen = leerUInt16(buffer, offset + 32);
    const localOffset = leerUInt32(buffer, offset + 42);
    const nameStart = offset + 46;
    const nameEnd = nameStart + nameLen;
    if (nameEnd > buffer.length) throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
    const nombreRaw = buffer.subarray(nameStart, nameEnd).toString("utf8");
    offset = nameEnd + extraLen + commentLen;

    const nombre = nombreSeguro(nombreRaw);
    if (!nombre) continue; // ignora directorios/rutas peligrosas
    if (flags & 0x01) throw new HttpError(400, "No se admiten archivos ZIP cifrados", { code: "ARCHIVO_NO_ADMITIDO" });
    if (method !== 0 && method !== 8) {
      throw new HttpError(400, `Compresión no admitida para ${nombreRaw}`, { code: "ARCHIVO_NO_ADMITIDO" });
    }
    if (uncompressedSize > MAX_BYTES_POR_ARCHIVO) {
      throw new HttpError(400, `El archivo ${nombreRaw} supera el límite de 5 MB`, { code: "ARCHIVO_NO_ADMITIDO" });
    }

    if (localOffset + 30 > buffer.length) throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
    if (leerUInt32(buffer, localOffset) !== 0x04034b50) {
      throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
    }
    const lhNameLen = leerUInt16(buffer, localOffset + 26);
    const lhExtraLen = leerUInt16(buffer, localOffset + 28);
    const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length) throw new HttpError(400, "El archivo ZIP no es válido", { code: "ARCHIVO_NO_ADMITIDO" });
    const data = buffer.subarray(dataStart, dataEnd);
    const contenido = method === 0 ? Buffer.from(data) : Buffer.from(inflateRawSync(data));
    if (contenido.length !== uncompressedSize && uncompressedSize !== 0) {
      // algunos zips usan 0 en central dir; aceptamos tamaño real si razonable
      if (contenido.length > MAX_BYTES_POR_ARCHIVO) {
        throw new HttpError(400, `El archivo ${nombreRaw} supera el límite de 5 MB`, { code: "ARCHIVO_NO_ADMITIDO" });
      }
    }
    totalBytes += contenido.length;
    if (totalBytes > MAX_TOTAL_BYTES) {
      throw new HttpError(400, "El contenido del ZIP supera el límite permitido", { code: "ARCHIVO_NO_ADMITIDO" });
    }
    entradas.push({ nombre, contenido });
  }

  return entradas;
}
