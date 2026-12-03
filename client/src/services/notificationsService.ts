import { apiRequest } from "./api";

export type NotificationTipo = "stock" | "aprobacion" | "cobro" | "cotizacion";

export interface Notificacion {
  id: number;
  tipo: NotificationTipo;
  titulo: string;
  cuerpo: string | null;
  href: string | null;
  leido: boolean;
  leido_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificacionesSnapshot {
  no_leidas: number;
  items: Notificacion[];
}

export type PreferenciasNotificaciones = Record<NotificationTipo, boolean>;

export interface ListarNotificacionesQuery {
  tipo?: NotificationTipo;
  soloNoLeidas?: boolean;
  limite?: number;
}

export interface StreamCallbacks {
  onSnapshot: (snapshot: NotificacionesSnapshot) => void;
  onCambios: (snapshot: NotificacionesSnapshot) => void;
  onError: (error: Error) => void;
}

export async function listar(query: ListarNotificacionesQuery = {}) {
  const { data } = await apiRequest<"GET /api/notificaciones", NotificacionesSnapshot>(
    "GET /api/notificaciones",
    {
      query: {
        ...(query.tipo ? { tipo: query.tipo } : {}),
        ...(query.soloNoLeidas === undefined ? {} : { soloNoLeidas: query.soloNoLeidas }),
        ...(query.limite ? { limite: query.limite } : {}),
      },
    }
  );
  return data;
}

export async function marcarLeido(id: number) {
  const { data } = await apiRequest<
    "POST /api/notificaciones/{id}/leido",
    { id: number; leido_at: string | null }
  >("POST /api/notificaciones/{id}/leido", { params: { id } });
  return data;
}

export async function marcarTodas() {
  const { data } = await apiRequest<"POST /api/notificaciones/leer-todas", { marcadas: number }>(
    "POST /api/notificaciones/leer-todas"
  );
  return data;
}

export async function obtenerPreferencias() {
  const { data } = await apiRequest<
    "GET /api/notificaciones/preferencias",
    PreferenciasNotificaciones
  >("GET /api/notificaciones/preferencias");
  return data;
}

export async function guardarPreferencias(tipos: Partial<PreferenciasNotificaciones>) {
  const { data } = await apiRequest<
    "PUT /api/notificaciones/preferencias",
    PreferenciasNotificaciones
  >("PUT /api/notificaciones/preferencias", tipos);
  return data;
}

/**
 * SSE con `fetch`: EventSource no permite enviar la cabecera Authorization, así
 * que el token viaja en `Bearer` y el flujo se lee con `ReadableStream`.
 * Devuelve una función para abortar la conexión.
 */
export function abrirStream({ onSnapshot, onCambios, onError }: StreamCallbacks) {
  const controller = new AbortController();

  void (async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No hay sesión activa");

      const response = await fetch("/api/notificaciones/stream", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "text/event-stream",
        },
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`El flujo respondió ${response.status}`);
      if (!response.body) throw new Error("El flujo no devolvió datos");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        // Los servidores pueden enviar CRLF; se normaliza antes de partir bloques.
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

        let fin = buffer.indexOf("\n\n");
        while (fin >= 0) {
          const bloque = buffer.slice(0, fin);
          buffer = buffer.slice(fin + 2);
          const lineas = bloque.split("\n");
          const evento =
            lineas.find((linea) => linea.startsWith("event:"))?.slice(6).trim() ?? "message";
          const datos = lineas
            .filter((linea) => linea.startsWith("data:"))
            .map((linea) => linea.slice(5).trim())
            .join("\n");
          if (datos) {
            try {
              const payload = JSON.parse(datos) as NotificacionesSnapshot;
              if (evento === "snapshot") onSnapshot(payload);
              else if (evento === "cambios") onCambios(payload);
            } catch {
              // Comentarios de keep-alive o eventos desconocidos: se ignoran.
            }
          }
          fin = buffer.indexOf("\n\n");
        }
      }
      throw new Error("El flujo de notificaciones se cerró");
    } catch (error) {
      if (controller.signal.aborted) return;
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  })();

  return () => controller.abort();
}
