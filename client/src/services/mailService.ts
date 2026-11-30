import { apiRequest } from "./api";

/** Tipos de la UI: los campos nulos del contrato generado llegan como `unknown`. */
export interface OutboxMessage {
  id: number;
  invoice_id: number | null;
  destinatario: string;
  asunto: string;
  cuerpo: string;
  estado: "pendiente" | "enviado" | "error";
  intentos: number;
  ultimo_error: string | null;
  created_at: string;
  sent_at: string | null;
}

export const sendInvoiceEmail = async (invoiceId: number, destinatario: string) =>
  (
    await apiRequest<"POST /api/invoices/{id}/enviar-correo", OutboxMessage>(
      "POST /api/invoices/{id}/enviar-correo",
      { destinatario },
      { params: { id: invoiceId } }
    )
  ).data;

export const listOutbox = async () =>
  (
    await apiRequest<"GET /api/correo/bandeja", OutboxMessage[]>("GET /api/correo/bandeja")
  ).data;

export const getOutboxMessage = async (id: number) =>
  (
    await apiRequest<"GET /api/correo/{id}", OutboxMessage>("GET /api/correo/{id}", {
      params: { id },
    })
  ).data;

export const resendOutboxMessage = async (id: number) =>
  (
    await apiRequest<"POST /api/correo/{id}/reenviar", OutboxMessage>(
      "POST /api/correo/{id}/reenviar",
      { params: { id } }
    )
  ).data;
