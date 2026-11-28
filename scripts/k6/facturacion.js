import http from "k6/http";
import { check } from "k6";
import { login } from "./login.js";

const BASE_URL = __ENV.K6_BASE_URL || "http://127.0.0.1:3000/api";

export const options = {
  vus: Number(__ENV.K6_VUS || 5),
  duration: __ENV.K6_DURATION || "1m",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
  },
};

const datos = JSON.parse(open("./data/productos-sinteticos.json"));

/** Un número distinto por iteración para no colisionar con el índice de facturas. */
function numeroUnico() {
  const hoy = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `K6-${hoy}-${__VU}-${__ITER}`;
}

export function setup() {
  return { token: login() };
}

export default function ({ token }) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const productos = http.get(`${BASE_URL}/products?pageSize=1`, {
    headers,
    tags: { name: "products:list" },
  });
  check(productos, {
    "listar productos devuelve 200": (r) => r.status === 200,
  });
  if (productos.status !== 200) return;

  const lista = productos.json("data");
  const producto = Array.isArray(lista) && lista.length > 0 ? lista[0] : datos.productos[0];
  if (!producto || !producto.id) return;

  const payload = JSON.stringify({
    tipo: "venta",
    fecha: new Date().toISOString().slice(0, 10),
    contraparte: "Cliente sintético k6",
    numero: numeroUnico(),
    notas: "Prueba de carga local con datos sintéticos",
    items: [
      {
        product_id: producto.id,
        cantidad: 1,
        precio_unitario: 1000,
        impuesto_pct: 0,
      },
    ],
  });

  const res = http.post(`${BASE_URL}/invoices`, payload, {
    headers,
    tags: { name: "invoices:create" },
  });
  check(res, {
    "crear factura devuelve 201": (r) => r.status === 201,
  });
}
