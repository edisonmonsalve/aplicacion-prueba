import bcrypt from "bcryptjs";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import request from "supertest";
import { app } from "../src/app.js";
import { pool } from "../src/config/Db.js";
import type { Rol } from "../src/types/roles.js";

export const PASSWORD = "Clave12345";

// Orden respetando las claves foráneas
export async function resetDb() {
  // Las líneas del extracto y las conciliaciones referencian cuentas y asientos.
  await pool.query("DELETE FROM bank_statement_lines");
  await pool.query("DELETE FROM bank_reconciliations");
  // El seguimiento de cartera referencia facturas: se borra antes que ellas.
  await pool.query("DELETE FROM receivable_followups");
  // La auto-referencia de anulaciones impide borrar en bloque sin soltarla primero
  await pool.query("UPDATE transactions SET anulada_de = NULL");
  await pool.query("DELETE FROM transaction_allocations");
  // Los pagos referencian facturas, cuentas y transacciones: se borran primero.
  await pool.query("DELETE FROM invoice_payments");
  await pool.query("DELETE FROM transactions");
  await pool.query("DELETE FROM period_closures");
  // Las notas referencian facturas y movimientos; se borran antes que ambos.
  await pool.query("DELETE FROM invoice_adjustment_items");
  await pool.query("DELETE FROM invoice_adjustments");
  // Control de precios: referencia facturas, líneas y productos.
  await pool.query("DELETE FROM purchase_invoice_attachments");
  await pool.query("DELETE FROM purchase_price_approvals");
  await pool.query("DELETE FROM purchase_invoice_index");
  await pool.query("DELETE FROM product_supplier_price_history");
  await pool.query("DELETE FROM product_supplier_prices");
  await pool.query("DELETE FROM stock_movements");
  await pool.query("DELETE FROM invoice_items");
  await pool.query("UPDATE invoices SET account_id = NULL");
  await pool.query("DELETE FROM invoices");
  await pool.query("DELETE FROM invoice_counters");
  await pool.query("DELETE FROM adjustment_counters");
  // Las cuentas creadas por las pruebas no forman parte del seed: se limpian y
  // se deja la cuenta base que crea la migración V007.
  await pool.query("DELETE FROM finance_accounts WHERE nombre <> 'Caja principal'");
  await pool.query(
    "UPDATE finance_accounts SET saldo_inicial = 0, activo = 1, tipo = 'caja' WHERE nombre = 'Caja principal'"
  );
  await pool.query("DELETE FROM budget_lines");
  await pool.query("DELETE FROM budgets");
  await pool.query("DELETE FROM quote_audit_log");
  await pool.query("DELETE FROM quote_status_history");
  await pool.query("DELETE FROM quote_items");
  await pool.query("DELETE FROM quotes");
  // Las cotizaciones referencian terceros con party_id: se borran antes.
  await pool.query("DELETE FROM third_parties");
  await pool.query("DELETE FROM products");
  await pool.query("DELETE FROM categories");
  await pool.query("DELETE FROM audit_log");
  // Fase C: las tablas nuevas no tienen claves foráneas, pero se limpian antes
  // que usuarios y facturas para dejar cada prueba con un estado conocido.
  await pool.query("DELETE FROM notification_preferences");
  await pool.query("DELETE FROM notifications");
  await pool.query("DELETE FROM email_inbound");
  await pool.query("DELETE FROM email_outbox");
  await pool.query("DELETE FROM error_events");
  await pool.query("DELETE FROM rate_limit_counters");
  // Los datos del emisor vuelven a los valores por defecto del servicio.
  await pool.query("DELETE FROM company_settings");
  await pool.query("DELETE FROM users");
  // La migración deja `requiere_adjunto = 1`; las pruebas heredadas confirman
  // compras sin adjunto, así que cada prueba parte de la configuración laxa.
  // Los casos específicos de adjuntos la vuelven a activar con la API.
  await pool.query(
    `INSERT INTO purchase_price_settings (id, umbral_pct, requiere_adjunto)
     VALUES (1, 10.00, 0)
     ON DUPLICATE KEY UPDATE umbral_pct = 10.00, requiere_adjunto = 0, updated_by = NULL`
  );
}

export async function createUser(rol: Rol, email = `${rol}@test.com`) {
  const hash = await bcrypt.hash(PASSWORD, 4); // pocas rondas: pruebas más rápidas
  // INSERT IGNORE: si ya existe, no falla y affectedRows será 0
  const [res] = await pool.query<ResultSetHeader>(
    "INSERT IGNORE INTO users (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)",
    [rol, email, hash, rol]
  );
  // Si INSERT no insertó (usuario existente), obtener su ID
  if (res.affectedRows === 0) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );
    const id = rows[0]?.id;
    if (id) return { id, email };
    // Si por alguna razón no se encontró, insertamos de nuevo forzado
    const [res2] = await pool.query<ResultSetHeader>(
      "INSERT INTO users (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)",
      [rol, email, hash, rol]
    );
    return { id: res2.insertId, email };
  }
  return { id: res.insertId, email };
}

export async function loginAs(email: string) {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.token as string;
}

export async function userWithToken(rol: Rol) {
  const user = await createUser(rol);
  return { ...user, token: await loginAs(user.email) };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
