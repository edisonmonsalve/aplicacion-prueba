import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  abrirStream,
  guardarPreferencias as guardarPreferenciasService,
  listar,
  marcarLeido as marcarLeidoService,
  marcarTodas as marcarTodasService,
  obtenerPreferencias,
  type Notificacion,
  type NotificacionesSnapshot,
  type PreferenciasNotificaciones,
} from "@/services/notificationsService";
import { useAuth } from "./AuthContext";

export interface NotificationsContextValue {
  items: Notificacion[];
  noLeidas: number;
  cargando: boolean;
  error: string | null;
  recargar: () => Promise<void>;
  marcarLeido: (id: number) => Promise<void>;
  marcarTodas: () => Promise<void>;
  preferencias: PreferenciasNotificaciones;
  guardarPreferencias: (tipos: Partial<PreferenciasNotificaciones>) => Promise<void>;
}

const PREFERENCIAS_INICIALES: PreferenciasNotificaciones = {
  stock: true,
  aprobacion: true,
  cobro: true,
  cotizacion: true,
};

const NotificationsContext = createContext<NotificationsContextValue>({
  items: [],
  noLeidas: 0,
  cargando: false,
  error: null,
  recargar: async () => {},
  marcarLeido: async () => {},
  marcarTodas: async () => {},
  preferencias: PREFERENCIAS_INICIALES,
  guardarPreferencias: async () => {},
});

const SONDEO_MS = 30_000;

/**
 * DEC-11: mantiene el centro de notificaciones vivo con SSE y, si el flujo
 * falla, degrada a sondeo cada 30 segundos. Cuando el SSE vuelve se cancela
 * el sondeo para no duplicar peticiones.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<Notificacion[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preferencias, setPreferencias] =
    useState<PreferenciasNotificaciones>(PREFERENCIAS_INICIALES);

  const aplicar = useCallback((snapshot: NotificacionesSnapshot) => {
    setItems(snapshot.items);
    setNoLeidas(snapshot.no_leidas);
    setCargando(false);
    setError(null);
  }, []);

  const recargar = useCallback(async () => {
    if (!user) {
      setItems([]);
      setNoLeidas(0);
      setCargando(false);
      return;
    }
    try {
      aplicar(await listar({ limite: 100 }));
    } catch {
      setCargando(false);
      setError("No se pudieron cargar las notificaciones");
    }
  }, [aplicar, user]);

  useEffect(() => {
    let vivo = true;
    let cancelarStream: (() => void) | null = null;
    let sondeo: number | null = null;

    const detenerSondeo = () => {
      if (sondeo !== null) {
        window.clearInterval(sondeo);
        sondeo = null;
      }
    };

    const iniciarSondeo = () => {
      if (!vivo || sondeo !== null) return;
      void recargar();
      sondeo = window.setInterval(() => {
        void recargar();
        // Reintenta el SSE con el token vigente; si abre, `onSnapshot` detiene
        // el sondeo. Así se recupera también tras renovar la sesión.
        if (!cancelarStream) abrir();
      }, SONDEO_MS);
    };

    const abrir = () => {
      if (!vivo || cancelarStream) return;
      cancelarStream = abrirStream({
        onSnapshot: (snapshot) => {
          if (!vivo) return;
          aplicar(snapshot);
          detenerSondeo();
        },
        onCambios: (snapshot) => {
          if (!vivo) return;
          aplicar(snapshot);
          detenerSondeo();
        },
        onError: () => {
          cancelarStream = null;
          if (vivo) {
            setError("Las notificaciones en tiempo real no están disponibles");
            iniciarSondeo();
          }
        },
      });
    };

    if (user) {
      void obtenerPreferencias()
        .then((prefs) => {
          if (vivo) setPreferencias(prefs);
        })
        .catch(() => undefined);
      abrir();
    } else {
      setItems([]);
      setNoLeidas(0);
      setCargando(false);
      setPreferencias(PREFERENCIAS_INICIALES);
    }

    return () => {
      vivo = false;
      detenerSondeo();
      cancelarStream?.();
    };
  }, [aplicar, recargar, user]);

  const marcarLeido = useCallback(
    async (id: number) => {
      const destino = items.find((item) => item.id === id);
      if (!destino || destino.leido) return;
      await marcarLeidoService(id);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, leido: true, leido_at: new Date().toISOString() } : item
        )
      );
      setNoLeidas((prev) => Math.max(0, prev - 1));
    },
    [items]
  );

  const marcarTodas = useCallback(async () => {
    if (noLeidas === 0) return;
    await marcarTodasService();
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        leido: true,
        leido_at: item.leido_at ?? new Date().toISOString(),
      }))
    );
    setNoLeidas(0);
  }, [noLeidas]);

  const guardarPreferencias = useCallback(
    async (tipos: Partial<PreferenciasNotificaciones>) => {
      setPreferencias(await guardarPreferenciasService(tipos));
      await recargar();
    },
    [recargar]
  );

  const value = useMemo(
    () => ({
      items,
      noLeidas,
      cargando,
      error,
      recargar,
      marcarLeido,
      marcarTodas,
      preferencias,
      guardarPreferencias,
    }),
    [
      items,
      noLeidas,
      cargando,
      error,
      recargar,
      marcarLeido,
      marcarTodas,
      preferencias,
      guardarPreferencias,
    ]
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export const useNotifications = () => useContext(NotificationsContext);
