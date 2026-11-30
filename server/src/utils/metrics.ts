const startedAt = Date.now();

interface RouteMetric {
  count: number;
  errors: number;
  durationSumMs: number;
  durationMaxMs: number;
}

const totals: RouteMetric = { count: 0, errors: 0, durationSumMs: 0, durationMaxMs: 0 };
const byStatus = new Map<number, number>();
const byRoute = new Map<string, RouteMetric>();

function metricFor(route: string): RouteMetric {
  let metric = byRoute.get(route);
  if (!metric) {
    metric = { count: 0, errors: 0, durationSumMs: 0, durationMaxMs: 0 };
    byRoute.set(route, metric);
  }
  return metric;
}

function add(metric: RouteMetric, status: number, durationMs: number) {
  metric.count += 1;
  metric.durationSumMs += durationMs;
  metric.durationMaxMs = Math.max(metric.durationMaxMs, durationMs);
  if (status >= 500) metric.errors += 1;
}

/** Registra una petición terminada. Se llama desde el middleware de acceso. */
export function recordRequest(route: string, status: number, durationMs: number) {
  add(totals, status, durationMs);
  add(metricFor(route), status, durationMs);
  byStatus.set(status, (byStatus.get(status) ?? 0) + 1);
}

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * Métricas en memoria desde el arranque del proceso. Pensadas para una lectura
 * operativa básica; para series históricas hay que enviarlas a un colector.
 */
export function metricsSnapshot() {
  const routes = Array.from(byRoute.entries())
    .map(([route, metric]) => ({
      route,
      count: metric.count,
      errors: metric.errors,
      avg_ms: metric.count ? round(metric.durationSumMs / metric.count) : 0,
      max_ms: round(metric.durationMaxMs),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 50);

  return {
    uptime_seconds: Math.round((Date.now() - startedAt) / 1000),
    requests: {
      total: totals.count,
      errors_5xx: totals.errors,
      by_status: Object.fromEntries(Array.from(byStatus.entries()).sort(([a], [b]) => a - b)),
    },
    latency_ms: {
      avg: totals.count ? round(totals.durationSumMs / totals.count) : 0,
      max: round(totals.durationMaxMs),
    },
    routes,
  };
}

/** Escapa un valor de etiqueta según el formato de texto de Prometheus. */
function labelValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
}

/**
 * MEJ-021: misma información que `metricsSnapshot`, en el formato de texto que
 * Prometheus entiende (`text/plain; version=0.0.4`). No añade dependencias.
 */
export function metricsPrometheus(): string {
  const snapshot = metricsSnapshot();
  const lines: string[] = [];
  const family = (
    name: string,
    help: string,
    type: "counter" | "gauge",
    samples: string[]
  ) => {
    lines.push(`# HELP ${name} ${help}`);
    lines.push(`# TYPE ${name} ${type}`);
    lines.push(...samples);
  };

  family("signal_uptime_seconds", "Segundos desde el arranque del proceso.", "gauge", [
    `signal_uptime_seconds ${snapshot.uptime_seconds}`,
  ]);
  family("signal_requests_total", "Peticiones HTTP registradas desde el arranque.", "counter", [
    `signal_requests_total ${snapshot.requests.total}`,
  ]);
  family("signal_errors_5xx_total", "Respuestas 5xx registradas.", "counter", [
    `signal_errors_5xx_total ${snapshot.requests.errors_5xx}`,
  ]);
  family(
    "signal_requests_by_status_total",
    "Peticiones agrupadas por código de estado.",
    "counter",
    Object.entries(snapshot.requests.by_status).map(
      ([status, count]) => `signal_requests_by_status_total{status="${status}"} ${count}`
    )
  );
  family(
    "signal_request_duration_avg_ms",
    "Latencia media de las peticiones en milisegundos.",
    "gauge",
    [`signal_request_duration_avg_ms ${snapshot.latency_ms.avg}`]
  );
  family(
    "signal_request_duration_max_ms",
    "Latencia máxima observada en milisegundos.",
    "gauge",
    [`signal_request_duration_max_ms ${snapshot.latency_ms.max}`]
  );
  family(
    "signal_route_requests_total",
    "Peticiones por ruta.",
    "counter",
    snapshot.routes.map(
      (route) => `signal_route_requests_total{route="${labelValue(route.route)}"} ${route.count}`
    )
  );
  family(
    "signal_route_errors_total",
    "Errores 5xx por ruta.",
    "counter",
    snapshot.routes.map(
      (route) => `signal_route_errors_total{route="${labelValue(route.route)}"} ${route.errors}`
    )
  );
  family(
    "signal_route_duration_avg_ms",
    "Latencia media por ruta en milisegundos.",
    "gauge",
    snapshot.routes.map(
      (route) => `signal_route_duration_avg_ms{route="${labelValue(route.route)}"} ${route.avg_ms}`
    )
  );
  family(
    "signal_route_duration_max_ms",
    "Latencia máxima por ruta en milisegundos.",
    "gauge",
    snapshot.routes.map(
      (route) => `signal_route_duration_max_ms{route="${labelValue(route.route)}"} ${route.max_ms}`
    )
  );

  return `${lines.join("\n")}\n`;
}
