import mysql from "mysql2/promise";
import { env } from "./env.js";

const ssl =
  env.DB_SSL === "1"
    ? {
        rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED === "1",
        ca: env.DB_SSL_CA
          ? Buffer.from(env.DB_SSL_CA, "base64").toString("utf8")
          : undefined,
      }
    : undefined;

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  dateStrings: ["DATE"],
  ssl,
});
