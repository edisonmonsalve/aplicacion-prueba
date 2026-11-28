import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.K6_BASE_URL || "http://127.0.0.1:3000/api";

/** Inicia sesión una vez por usuario virtual y devuelve el token Bearer. */
export function login() {
  const payload = JSON.stringify({
    email: __ENV.K6_EMAIL,
    password: __ENV.K6_PASSWORD,
  });
  const res = http.post(`${BASE_URL}/auth/login`, payload, {
    headers: { "Content-Type": "application/json" },
    tags: { name: "auth:login" },
  });
  check(res, {
    "login devuelve 200": (r) => r.status === 200,
    "login devuelve token": (r) => Boolean(r.json("token")),
  });
  return res.json("token");
}
