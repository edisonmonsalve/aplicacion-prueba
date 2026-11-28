import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.K6_BASE_URL || "http://127.0.0.1:3000/api";

export const options = {
  vus: Number(__ENV.K6_VUS || 1),
  duration: __ENV.K6_DURATION || "30s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/health`, { tags: { name: "health" } });
  check(res, {
    "health devuelve 200": (r) => r.status === 200,
    "health responde rápido": (r) => r.timings.duration < 500,
  });
}
