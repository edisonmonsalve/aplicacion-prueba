import net from "node:net";
import tls from "node:tls";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../../config/Db.js";
import { env } from "../../config/env.js";
import type { AuthUser } from "../../types/express.js";
import { HttpError } from "../../utils/http-error.js";
import { getCompany } from "../company/company.service.js";

type OutboxEstado = "pendiente" | "enviado" | "error";

interface OutboxRow extends RowDataPacket {
  id: number;
  invoice_id: number | null;
  destinatario: string;
  asunto: string;
  cuerpo: string;
  estado: OutboxEstado;
  intentos: number;
  ultimo_error: string | null;
  created_at: string | Date;
  sent_at: string | Date | null;
}

interface InvoiceRow extends RowDataPacket {
  id: number;
  numero: string;
  tipo: "venta" | "compra";
  contraparte: string;
  total_neto: number | string;
  total: number | string;
  estado: string;
}

const MAX_INTENTOS = 3;

function filaOutbox(row: OutboxRow) {
  return {
    id: Number(row.id),
    invoice_id: row.invoice_id === null ? null : Number(row.invoice_id),
    destinatario: String(row.destinatario),
    asunto: String(row.asunto),
    cuerpo: String(row.cuerpo),
    estado: row.estado,
    intentos: Number(row.intentos),
    ultimo_error: row.ultimo_error === null ? null : String(row.ultimo_error),
    created_at: String(row.created_at),
    sent_at: row.sent_at === null ? null : String(row.sent_at),
  };
}

function money(valor: unknown) {
  return Number(valor ?? 0).toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function normalizarDestinatario(valor: string) {
  const email = valor.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "El destinatario no es un correo válido");
  }
  return email;
}

function construirMensajeFactura(invoice: InvoiceRow, empresa: { nombre: string }) {
  const total = money(invoice.total_neto ?? invoice.total);
  const asunto = `Factura ${invoice.numero} - ${empresa.nombre}`;
  const cuerpo = [
    `Estimado/a ${invoice.contraparte},`,
    "",
    `Adjuntamos la información de la factura ${invoice.numero} por un total de $${total} COP.`,
    "",
    "Documento no fiscal: el comprobante electrónico oficial se emite vía PAC (MEJ-019).",
    "",
    "Este correo fue generado por el sistema de inventario.",
  ].join("\n");
  return { asunto, cuerpo };
}

async function obtenerFactura(invoiceId: number) {
  const [rows] = await pool.query<InvoiceRow[]>(
    `SELECT id, numero, tipo, contraparte, total_neto, total, estado
     FROM invoices WHERE id = ? LIMIT 1`,
    [invoiceId]
  );
  if (!rows[0]) throw new HttpError(404, "Factura no encontrada");
  return rows[0];
}

async function insertarOutbox(input: {
  invoiceId: number;
  destinatario: string;
  asunto: string;
  cuerpo: string;
}) {
  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO email_outbox
       (invoice_id, destinatario, asunto, cuerpo, estado, intentos, ultimo_error, created_at, sent_at)
     VALUES (?, ?, ?, ?, 'pendiente', 0, NULL, NOW(), NULL)`,
    [input.invoiceId, input.destinatario, input.asunto, input.cuerpo]
  );
  return Number(res.insertId);
}

async function obtenerOutbox(id: number) {
  const [rows] = await pool.query<OutboxRow[]>(
    "SELECT * FROM email_outbox WHERE id = ? LIMIT 1",
    [id]
  );
  if (!rows[0]) throw new HttpError(404, "Mensaje no encontrado");
  return rows[0];
}

async function marcarEnviado(id: number, intentos: number) {
  await pool.query(
    `UPDATE email_outbox
     SET estado = 'enviado', intentos = ?, ultimo_error = NULL, sent_at = NOW()
     WHERE id = ?`,
    [intentos, id]
  );
}

async function marcarError(id: number, intentos: number, error: string) {
  await pool.query(
    `UPDATE email_outbox
     SET estado = 'error', intentos = ?, ultimo_error = ?, sent_at = NULL
     WHERE id = ?`,
    [intentos, error.slice(0, 1000), id]
  );
}

function b64(valor: string) {
  return Buffer.from(valor, "utf8").toString("base64");
}

function headerUtf8(valor: string) {
  return `=?UTF-8?B?${b64(valor)}?=`;
}

function dotStuff(texto: string) {
  return texto.replace(/\r?\n/g, "\r\n").replace(/(^|\r\n)\./g, "$1..");
}

function construirMime(input: { from: string; to: string; subject: string; body: string }) {
  const body = dotStuff(input.body);
  return [
    `From: ${input.from}`,
    `To: ${input.to}`,
    `Subject: ${headerUtf8(input.subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body),
    "",
  ].join("\r\n");
}

class SmtpClient {
  private socket: net.Socket | tls.TLSSocket;
  private buffer = "";

  constructor(socket: net.Socket | tls.TLSSocket) {
    this.socket = socket;
  }

  static async connect(): Promise<SmtpClient> {
    const host = env.SMTP_HOST!;
    const port = env.SMTP_PORT;
    const secure = env.SMTP_SECURE === "1";
    const socket = secure
      ? tls.connect({ host, port, servername: host })
      : net.connect({ host, port });
    await new Promise<void>((resolve, reject) => {
      socket.once("error", reject);
      socket.once(secure ? "secureConnect" : "connect", () => resolve());
    });
    const client = new SmtpClient(socket);
    await client.read(220);
    return client;
  }

  private read(expected: number | number[]): Promise<string> {
    const codes = Array.isArray(expected) ? expected : [expected];
    return new Promise((resolve, reject) => {
      const onData = (chunk: Buffer) => {
        this.buffer += chunk.toString("utf8");
        const lines = this.buffer.split(/\r?\n/);
        this.buffer = lines.pop() ?? "";
        // Respuesta SMTP completa: línea final tiene "code space".
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const m = line.match(/^(\d{3})([ -])/);
          if (m && m[2] === " ") {
            const code = Number(m[1]);
            const response = lines.slice(0, i + 1).join("\n");
            this.socket.off("data", onData);
            this.socket.off("error", onError);
            if (!codes.includes(code)) {
              reject(new Error(`SMTP ${code}: ${response}`));
            } else {
              resolve(response);
            }
            return;
          }
        }
      };
      const onError = (err: Error) => {
        this.socket.off("data", onData);
        reject(err);
      };
      this.socket.on("data", onData);
      this.socket.on("error", onError);
    });
  }

  private write(line: string) {
    this.socket.write(`${line}\r\n`);
  }

  async command(line: string, expected: number | number[]) {
    this.write(line);
    return this.read(expected);
  }

  async ehlo() {
    return this.command(`EHLO localhost`, 250);
  }

  async starttlsIfNeeded() {
    if (env.SMTP_SECURE === "1") return;
    const ehlo = await this.ehlo();
    if (!/STARTTLS/i.test(ehlo)) return;
    await this.command("STARTTLS", 220);
    await new Promise<void>((resolve, reject) => {
      const upgraded = tls.connect({ socket: this.socket as net.Socket, servername: env.SMTP_HOST });
      upgraded.once("secureConnect", () => {
        this.socket = upgraded;
        this.buffer = "";
        resolve();
      });
      upgraded.once("error", reject);
    });
    await this.ehlo();
  }

  async authIfNeeded() {
    if (!env.SMTP_USER) return;
    const user = b64(env.SMTP_USER);
    const pass = b64(env.SMTP_PASSWORD ?? "");
    try {
      await this.command("AUTH LOGIN", 334);
      await this.command(user, 334);
      await this.command(pass, 235);
    } catch {
      // fallback PLAIN
      const plain = b64(`\0${env.SMTP_USER}\0${env.SMTP_PASSWORD ?? ""}`);
      await this.command(`AUTH PLAIN ${plain}`, 235);
    }
  }

  async sendMail(from: string, to: string, mime: string) {
    await this.command(`MAIL FROM:<${from}>`, 250);
    await this.command(`RCPT TO:<${to}>`, [250, 251]);
    await this.command("DATA", 354);
    // DATA termina con <CRLF>.<CRLF>
    this.socket.write(`${mime}\r\n.\r\n`);
    await this.read(250);
  }

  async quit() {
    try {
      await this.command("QUIT", 221);
    } catch {
      // ignore
    } finally {
      this.socket.end();
    }
  }
}

async function enviarSmtp(input: { to: string; subject: string; body: string }) {
  const from = env.SMTP_FROM;
  const mime = construirMime({ from, to: input.to, subject: input.subject, body: input.body });
  const client = await SmtpClient.connect();
  try {
    await client.starttlsIfNeeded();
    await client.authIfNeeded();
    await client.sendMail(from, input.to, mime);
    await client.quit();
  } catch (err) {
    try { client.quit(); } catch { /* ignore */ }
    throw err;
  }
}

async function intentarEnvio(outboxId: number) {
  const row = await obtenerOutbox(outboxId);
  const intentos = Number(row.intentos) + 1;
  if (!env.SMTP_HOST) {
    await marcarError(outboxId, intentos, "SMTP no configurado: el mensaje quedó en bandeja local");
    return await obtenerOutbox(outboxId);
  }
  try {
    await enviarSmtp({
      to: row.destinatario,
      subject: row.asunto,
      body: row.cuerpo,
    });
    await marcarEnviado(outboxId, intentos);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "No se pudo enviar el correo";
    await marcarError(outboxId, intentos, msg);
  }
  return await obtenerOutbox(outboxId);
}

export async function enviarFactura(input: { invoiceId: number; destinatario: string; usuarioId: number }, actor?: AuthUser) {
  void actor;
  void input.usuarioId; // reservado para auditoría futura; no se expone en logs.
  const destinatario = normalizarDestinatario(input.destinatario);
  const invoice = await obtenerFactura(input.invoiceId);
  const empresa = await getCompany();
  const { asunto, cuerpo } = construirMensajeFactura(invoice, empresa);
  const outboxId = await insertarOutbox({
    invoiceId: invoice.id,
    destinatario,
    asunto,
    cuerpo,
  });
  const row = await intentarEnvio(outboxId);
  return filaOutbox(row);
}

export async function listarBandeja() {
  const [rows] = await pool.query<OutboxRow[]>(
    `SELECT * FROM email_outbox ORDER BY id DESC LIMIT 200`
  );
  return rows.map(filaOutbox);
}

export async function obtenerMensaje(id: number) {
  return filaOutbox(await obtenerOutbox(id));
}

export async function reenviarMensaje(id: number) {
  const actual = await obtenerOutbox(id);
  if (actual.intentos >= MAX_INTENTOS && actual.estado === "error") {
    // permitir reintento manual aunque supere MAX_INTENTOS? better allow, it's explicit
  }
  const row = await intentarEnvio(id);
  return filaOutbox(row);
}
