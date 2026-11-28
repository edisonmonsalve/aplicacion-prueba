import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import {
  loginRateLimit,
  passwordRateLimit,
  refreshRateLimit,
} from "../../middlewares/rate-limit.js";
import {
  changePassword,
  changePasswordSchema,
  login,
  loginSchema,
  refreshTokenSchema,
} from "./auth.service.js";
import { revokeRefreshToken, rotateRefreshToken } from "./refresh-tokens.js";
import {
  REFRESH_COOKIE,
  clearSessionCookies,
  generateCsrfToken,
  readCookie,
  setSessionCookies,
} from "./csrf.js";
import { logger } from "../../utils/logger.js";

export const authRouter = Router();

authRouter.get("/me", authenticate, (req, res) => {
  res.json(req.user);
});

authRouter.post("/login", loginRateLimit, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Datos inválidos" });
  }

  const result = await login(parsed.data.email, parsed.data.password);
  if (result.status === "locked") {
    res.setHeader("Retry-After", String(result.retryAfter));
    return res.status(429).json({
      message: "Demasiados intentos fallidos. Espera antes de volver a intentarlo.",
    });
  }
  if (result.status === "invalid") {
    return res.status(401).json({ message: "Credenciales incorrectas" });
  }

  const csrfToken = generateCsrfToken();
  setSessionCookies(res, result.refreshToken, csrfToken);
  res.json({
    token: result.token,
    // El refresh también viaja en cookie HttpOnly; el campo se mantiene para
    // clientes de API que todavía lo leen del cuerpo.
    refreshToken: result.refreshToken,
    csrfToken,
    user: result.user,
  });
});

authRouter.post("/refresh", refreshRateLimit, async (req, res) => {
  const parsed = refreshTokenSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Datos inválidos" });
  }

  const refreshToken = parsed.data.refreshToken ?? readCookie(req, REFRESH_COOKIE);
  if (!refreshToken) {
    return res.status(400).json({ message: "Sesión no encontrada" });
  }

  const result = await rotateRefreshToken(refreshToken);
  if (result.status === "reused") {
    logger.warn("refresh_token_reuse", { requestId: res.getHeader("X-Request-Id") });
    return res.status(401).json({
      message: "La sesión se cerró por seguridad. Inicia sesión de nuevo.",
    });
  }
  if (result.status !== "ok") {
    return res.status(401).json({ message: "Sesión expirada. Inicia sesión de nuevo." });
  }

  const csrfToken = generateCsrfToken();
  setSessionCookies(res, result.refreshToken, csrfToken);
  res.json({
    token: result.token,
    refreshToken: result.refreshToken,
    csrfToken,
    user: result.user,
  });
});

authRouter.post("/logout", refreshRateLimit, async (req, res) => {
  const parsed = refreshTokenSchema.safeParse(req.body);
  const refreshToken = parsed.success ? parsed.data.refreshToken : undefined;
  const token = refreshToken ?? readCookie(req, REFRESH_COOKIE);
  if (token) await revokeRefreshToken(token);
  clearSessionCookies(res);
  // Idempotente: cerrar una sesión ya cerrada no es un error.
  res.status(204).end();
});

authRouter.put("/password", authenticate, passwordRateLimit, async (req, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  await changePassword(req.user!.id, currentPassword, newPassword);
  res.json({ message: "Contraseña actualizada" });
});
