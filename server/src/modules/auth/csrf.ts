import { randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import { env } from "../../config/env.js";

/**
 * MEJ-014: el refresh viaja en una cookie `HttpOnly` y las peticiones de un
 * navegador que cambian datos exigen una cabecera CSRF. La cookie de CSRF es
 * legible por el cliente (doble envío) y nunca contiene la sesión.
 *
 * Compatibilidad temporal: una petición con `Authorization: Bearer` y sin
 * cookie de refresco sigue funcionando como antes. Así no se rompen clientes
 * de API ni las pruebas heredadas mientras termina la migración del cliente.
 */
export const REFRESH_COOKIE = "signal_refresh";
export const CSRF_COOKIE = "signal_csrf";
export const CSRF_HEADER = "x-csrf-token";

const MAX_AGE_MS = env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;

function parseCookies(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 1) continue;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (name) result[name] = decodeURIComponent(value);
  }
  return result;
}

export function readCookie(req: Request, name: string): string | undefined {
  return parseCookies(req.headers.cookie)[name];
}

export function generateCsrfToken(): string {
  return randomBytes(32).toString("hex");
}

export function setSessionCookies(res: Response, refreshToken: string, csrfToken: string) {
  const secure = env.NODE_ENV === "production";
  res.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: MAX_AGE_MS,
  });
  res.cookie(CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_MS,
  });
}

export function clearSessionCookies(res: Response) {
  const base = { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax" as const };
  res.clearCookie(REFRESH_COOKIE, { ...base, path: "/api/auth" });
  res.clearCookie(CSRF_COOKIE, { ...base, httpOnly: false, path: "/" });
}

function sameToken(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const csrfProtection: RequestHandler = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

  // El login no tiene sesión todavía; puede llegar con una cookie antigua.
  if (req.path === "/api/auth/login" || req.path === "/api/auth/login/") return next();

  const refreshCookie = readCookie(req, REFRESH_COOKIE);
  // Sin cookie de refresco es un cliente de API con Bearer: compatibilidad temporal.
  if (!refreshCookie) return next();

  const csrfCookie = readCookie(req, CSRF_COOKIE);
  const header = req.get(CSRF_HEADER);
  if (!csrfCookie || !header || !sameToken(csrfCookie, header)) {
    return res.status(403).json({ message: "Token CSRF inválido" });
  }
  next();
};
