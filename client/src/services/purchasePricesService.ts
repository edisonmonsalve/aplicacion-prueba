import { api, apiRequest } from "./api";
import type {
  ApprovalDecisionRequest,
  AttachmentListResponse,
  AttachmentResponse,
  PurchaseApprovalResponse,
  PurchaseAttachmentRequest,
  PurchaseValidationResponse,
  PurchaseXmlImportRequest,
  PurchaseXmlImportResponse,
} from "./api-contract.generated";

/** MEJ-009: importa un XML de ejemplo y devuelve el borrador creado. */
export const importarFacturaXml = async (input: PurchaseXmlImportRequest) =>
  (
    await apiRequest<"POST /api/purchase-prices/importar-xml", PurchaseXmlImportResponse>(
      "POST /api/purchase-prices/importar-xml",
      input
    )
  ).data;

export const getValidacionCompra = async (id: number) =>
  (
    await apiRequest<"GET /api/invoices/{id}/validacion-compra", PurchaseValidationResponse>(
      "GET /api/invoices/{id}/validacion-compra",
      { params: { id } }
    )
  ).data;

export const solicitarAprobacion = async (id: number) =>
  (
    await apiRequest<"POST /api/invoices/{id}/solicitar-aprobacion", PurchaseApprovalResponse>(
      "POST /api/invoices/{id}/solicitar-aprobacion",
      { params: { id } }
    )
  ).data;

export const decidirAprobacion = async (id: number, aprobar: boolean, motivo?: string) => {
  const endpoint = aprobar
    ? ("POST /api/purchase-prices/approvals/{id}/aprobar" as const)
    : ("POST /api/purchase-prices/approvals/{id}/rechazar" as const);
  const body: ApprovalDecisionRequest = motivo ? { motivo } : {};
  return (
    await apiRequest<typeof endpoint, PurchaseApprovalResponse>(endpoint, body, { params: { id } })
  ).data;
};

export const listarAdjuntosCompra = async (id: number) =>
  (
    await apiRequest<"GET /api/invoices/{id}/adjuntos", AttachmentListResponse>(
      "GET /api/invoices/{id}/adjuntos",
      { params: { id } }
    )
  ).data;

export const subirAdjuntoCompra = async (id: number, input: PurchaseAttachmentRequest) =>
  (
    await apiRequest<"POST /api/invoices/{id}/adjuntos", AttachmentResponse>(
      "POST /api/invoices/{id}/adjuntos",
      input,
      { params: { id } }
    )
  ).data;

export const eliminarAdjuntoCompra = async (id: number, adjuntoId: number) =>
  (
    await apiRequest<"DELETE /api/invoices/{id}/adjuntos/{adjuntoId}", { id: number }>(
      "DELETE /api/invoices/{id}/adjuntos/{adjuntoId}",
      { params: { id, adjuntoId } }
    )
  ).data;

async function blobAdjunto(id: number, adjuntoId: number) {
  const { data } = await api.get<Blob>(`/invoices/${id}/adjuntos/${adjuntoId}`, {
    responseType: "blob",
  });
  return data;
}

/** Descarga el adjunto con su nombre original. */
export async function descargarAdjuntoCompra(id: number, adjunto: AttachmentResponse) {
  const blob = await blobAdjunto(id, adjunto.id);
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = adjunto.nombre;
  enlace.rel = "noopener";
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Abre el adjunto en una pestaña nueva para previsualizarlo. */
export async function verAdjuntoCompra(id: number, adjunto: AttachmentResponse) {
  const blob = await blobAdjunto(id, adjunto.id);
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.target = "_blank";
  enlace.rel = "noopener noreferrer";
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Convierte el contenido del XML a base64 para enviarlo dentro de JSON. */
export function xmlABase64(texto: string) {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binario);
}

/** Lee un archivo como base64 puro (sin prefijo data:). */
export async function archivoABase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binario = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binario);
}
