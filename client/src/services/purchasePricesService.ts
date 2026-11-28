import { apiRequest } from "./api";
import type {
  ApprovalDecisionRequest,
  PurchaseApprovalResponse,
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

/** Convierte el contenido del XML a base64 para enviarlo dentro de JSON. */
export function xmlABase64(texto: string) {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binario);
}
