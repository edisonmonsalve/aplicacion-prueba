import { apiRequest } from "./api";

export interface InboundImportResponse {
  invoice_id: number;
  numero: string;
  mensaje: string;
  adjuntos: Array<{ id: number; nombre: string; mime: string; tamano_bytes: number }>;
}

export interface InboundImportInput {
  remitente: string;
  asunto?: string;
  nombre_archivo: string;
  contenido_base64: string;
}

export const importarCorreoEntrante = async (input: InboundImportInput) =>
  (
    await apiRequest<"POST /api/correo-entrante/importar", InboundImportResponse>(
      "POST /api/correo-entrante/importar",
      input
    )
  ).data;

/** Convierte un archivo del navegador a base64 sin dependencias nuevas. */
export async function archivoABase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binario = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binario);
}
