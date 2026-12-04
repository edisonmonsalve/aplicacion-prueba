import { signal } from "@/styles/signal";
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  Drawer,
  Dropdown,
  Empty,
  Input,
  Layout,
  Menu,
  Popover,
  Space,
  Switch,
  Tooltip,
  Typography,
  message,
  theme,
  type MenuProps,
} from "antd";
import { Outlet, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationsContext";
import type {
  Notificacion,
  NotificationTipo,
  PreferenciasNotificaciones,
} from "@/services/notificationsService";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import ChangePasswordModal from "@/components/ChangePasswordModal";
import {
  BarChartOutlined,
  CompressOutlined,
  ContactsOutlined,
  DashboardOutlined,
  ExpandOutlined,
  BellOutlined,
  CheckOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  FundOutlined,
  KeyOutlined,
  LogoutOutlined,
  MailOutlined,
  MenuOutlined,
  MoonOutlined,
  ReloadOutlined,
  SearchOutlined,
  ShopOutlined,
  ShoppingOutlined,
  SlidersOutlined,
  SunOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useThemeMode } from "@/context/ThemeContext";
import { CompanyProvider } from "@/context/CompanyContext";
import { canAccessFinance } from "@/utils/roles";

import useDensity from "@/hooks/useDensity";
import ErrorBoundary from "@/components/ErrorBoundary";
import AppLogo from "@/components/AppLogo";
import RelativeTime from "@/components/RelativeTime";
import { roleLabel } from "@/utils/roles";

const { Sider, Header, Content } = Layout;

// Módulo al que pertenece cada ruta. El orden importa: las rutas más
// específicas (Finanzas → Presupuestos) deben evaluarse antes que su prefijo.
const MODULE_ROUTES: Array<{ prefix: string; key: string }> = [
  // Finanzas se resume a 3 entradas; las pestañas contextuales de cada página
  // navegan entre hojas y esta tabla solo resalta la sección activa del sider.
  { prefix: "/finanzas/salud", key: "/finanzas" },
  { prefix: "/finanzas/resultados", key: "/finanzas/resultados" },
  { prefix: "/finanzas/flujo-caja", key: "/finanzas/resultados" },
  { prefix: "/finanzas/balance", key: "/finanzas/resultados" },
  { prefix: "/finanzas/rentabilidad", key: "/finanzas/resultados" },
  { prefix: "/finanzas/tendencias", key: "/finanzas/resultados" },
  { prefix: "/finanzas/embudo", key: "/finanzas/resultados" },
  { prefix: "/finanzas/inventario", key: "/finanzas/resultados" },
  { prefix: "/finanzas/transacciones", key: "/finanzas/transacciones" },
  { prefix: "/finanzas/presupuestos", key: "/finanzas/transacciones" },
  { prefix: "/finanzas/conciliaciones", key: "/finanzas/transacciones" },
  { prefix: "/finanzas/cierres", key: "/finanzas/transacciones" },
  { prefix: "/finanzas/cartera", key: "/finanzas/transacciones" },
  { prefix: "/finanzas/auditoria", key: "/finanzas/transacciones" },
  { prefix: "/finanzas", key: "/finanzas" },
  { prefix: "/cotizaciones", key: "/cotizaciones" },
  { prefix: "/facturas", key: "/facturas" },
  { prefix: "/terceros", key: "/terceros" },
  { prefix: "/products", key: "/products" },
  { prefix: "/movements", key: "/products" },
  { prefix: "/categories", key: "/products" },
  { prefix: "/users", key: "/users" },
  { prefix: "/perfil", key: "/perfil" },
  { prefix: "/empresa", key: "/empresa" },
];

const navLabel = (index: string, text: string) => (
  <span className="ui-nav-label">
    <span className="ui-nav-index">{index}</span> / {text}
  </span>
);

type NavItem = NonNullable<NonNullable<MenuProps["items"]>[number]>;

// Texto de búsqueda por clave. Incluye sinónimos ("stock", "facturación",
// "clientes"…) para que encontrar una sección no dependa de recordar su nombre
// exacto en el menú.
const NAV_SEARCH: Record<string, string> = {
  "group-01": "operación inicio productos movimientos categorías cotizaciones facturas terceros",
  "/": "inicio dashboard panel principal",
  "/products": "productos inventario stock bodega categorías clasificación",
  "/movements": "movimientos entradas salidas inventario",
  "/cotizaciones": "cotizaciones propuestas venta",
  "/facturas": "facturas facturación comprobantes",
  "/terceros": "terceros clientes proveedores",
  "group-02": "finanzas análisis reportes gestión módulo financiero",
  "/finanzas": "resumen financiero panel dashboard salud datos calidad integridad",
  "/finanzas/resultados": "reportes resultados balance flujo caja rentabilidad tendencias embudo rotación estados financieros análisis",
  "/finanzas/transacciones": "gestión operación transacciones presupuestos conciliación cierres cartera auditoría contable trazabilidad",
  "group-03": "sistema configuración usuarios perfil empresa",
  "/empresa": "empresa configuración compañía datos",
  "/users": "usuarios accesos permisos roles",
  "/perfil": "mi perfil cuenta contraseña",
};

// Sin tildes: "operacion" encuentra "Operación" y "auditoria" a "Auditoría".
const normalizeSearch = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");

const filterNavItems = (nodes: NavItem[], term: string): NavItem[] => {
  const query = normalizeSearch(term.trim());
  if (!query) return nodes;

  return nodes.flatMap((node) => {
    const matches = normalizeSearch(NAV_SEARCH[String(node.key)] ?? "").includes(query);
    const children =
      "children" in node && node.children ? filterNavItems(node.children as NavItem[], query) : [];

    if (node.type === "group") {
      const groupChildren = matches ? ((node.children as NavItem[] | undefined) ?? []) : children;
      return groupChildren.length ? [{ ...node, children: groupChildren } as NavItem] : [];
    }
    if (matches) return [node];
    return children.length ? [{ ...node, children } as NavItem] : [];
  });
};

const STOCK_HREF = "/products?bajoStock=1&activo=1";

const TIPO_NOTIFICACION: Record<NotificationTipo, string> = {
  stock: "Stock",
  aprobacion: "Aprobaciones",
  cobro: "Cobros",
  cotizacion: "Cotizaciones",
};

/** Acción útil cuando el panel no tiene elementos en la pestaña activa. */
const ACCION_VACIA: Partial<Record<"todas" | NotificationTipo, { texto: string; href: string }>> = {
  stock: { texto: "Ver productos con stock bajo", href: STOCK_HREF },
  cobro: { texto: "Ver facturas de venta", href: "/facturas?tipo=venta" },
  cotizacion: { texto: "Ver cotizaciones", href: "/cotizaciones" },
};

interface NotificacionesPanelProps {
  items: Notificacion[];
  noLeidas: number;
  cargando: boolean;
  error: string | null;
  preferencias: PreferenciasNotificaciones;
  onRecargar: () => void;
  onMarcarLeido: (id: number) => Promise<void>;
  onMarcarTodas: () => Promise<void>;
  onGuardarPreferencias: (tipos: Partial<PreferenciasNotificaciones>) => Promise<void>;
  onIrA: (href: string) => void;
}

const TIPOS_NOTIFICACION = Object.keys(TIPO_NOTIFICACION) as NotificationTipo[];
const TABS_NOTIFICACION = ["todas", ...TIPOS_NOTIFICACION] as const;

type TabNotificacion = (typeof TABS_NOTIFICACION)[number];

/** Centro unificado de MEJ-023, ubicado dentro de la campana del header. */
function NotificacionesPanel({
  items,
  noLeidas,
  cargando,
  error,
  preferencias,
  onRecargar,
  onMarcarLeido,
  onMarcarTodas,
  onGuardarPreferencias,
  onIrA,
}: NotificacionesPanelProps) {
  const [tab, setTab] = useState<TabNotificacion>("todas");
  const panelRef = useRef<HTMLDivElement>(null);
  const visibles = tab === "todas" ? items : items.filter((item) => item.tipo === tab);

  // Al cambiar de pestaña la lista se remonta; el scroll vuelve arriba para
  // que el primer elemento quede visible aunque la lista anterior fuera larga.
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  const sinLeer = (tipo: NotificationTipo) =>
    items.filter((item) => item.tipo === tipo && !item.leido).length;

  const pendientesDe = (key: TabNotificacion) =>
    key === "todas" ? noLeidas : sinLeer(key);

  const marcar = (id: number) => {
    void onMarcarLeido(id).catch(() => undefined);
  };

  const navegarTabs = (evento: ReactKeyboardEvent<HTMLDivElement>) => {
    const actual = TABS_NOTIFICACION.indexOf(tab);
    let destino: number;
    if (evento.key === "ArrowRight") destino = (actual + 1) % TABS_NOTIFICACION.length;
    else if (evento.key === "ArrowLeft")
      destino = (actual - 1 + TABS_NOTIFICACION.length) % TABS_NOTIFICACION.length;
    else if (evento.key === "Home") destino = 0;
    else if (evento.key === "End") destino = TABS_NOTIFICACION.length - 1;
    else return;

    evento.preventDefault();
    setTab(TABS_NOTIFICACION[destino]);
    const botones = evento.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    botones[destino]?.focus();
  };

  const accionVacia = ACCION_VACIA[tab];

  const lista = visibles.length ? (
    <ul key={tab} className="ui-noti__lista">
      {visibles.map((item) => (
        <li key={item.id} className={`ui-noti__item${item.leido ? "" : " is-unread"}`}>
          <span className="ui-noti__marca" aria-hidden="true" />
          <div className="ui-noti__cuerpo">
            <div className="ui-noti__meta">
              <span className="ui-noti__tipo">{TIPO_NOTIFICACION[item.tipo]}</span>
              <RelativeTime value={item.created_at} className="ui-noti__fecha" />
            </div>
            <button
              type="button"
              className="ui-noti__titulo"
              onClick={() => {
                marcar(item.id);
                if (item.href) onIrA(item.href);
              }}
            >
              {!item.leido && <span className="ui-visually-hidden">Sin leer. </span>}
              {item.titulo}
            </button>
            <p className="ui-noti__texto">{item.cuerpo}</p>
          </div>
          {item.leido ? (
            <span className="ui-noti__leida">Leída</span>
          ) : (
            <Tooltip title="Marcar como leída">
              <button
                type="button"
                className="ui-noti__accion"
                aria-label="Marcar como leída"
                onClick={() => marcar(item.id)}
              >
                <CheckOutlined />
              </button>
            </Tooltip>
          )}
        </li>
      ))}
    </ul>
  ) : (
    <Empty
      className="ui-noti__vacio"
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={
        tab === "todas"
          ? "No hay notificaciones"
          : `No hay notificaciones de ${TIPO_NOTIFICACION[tab].toLowerCase()}`
      }
    >
      {accionVacia && (
        <Button type="link" size="small" onClick={() => onIrA(accionVacia.href)}>
          {accionVacia.texto}
        </Button>
      )}
    </Empty>
  );

  return (
    <div className="ui-notificaciones" aria-busy={cargando}>
      <div className="ui-noti__cabecera">
        <div className="ui-noti__titular">
          <span className="ui-noti__eyebrow">Centro de actividad</span>
          <div className="ui-noti__titulo-fila">
            <h2 className="ui-noti__encabezado">Notificaciones</h2>
            <span className={`ui-noti__contador${noLeidas ? " is-active" : ""}`}>
              {noLeidas === 0 ? "Al día" : `${noLeidas} sin leer`}
            </span>
          </div>
        </div>
        <div className="ui-noti__herramientas">
          <Tooltip title="Actualizar">
            <Button
              type="text"
              size="small"
              icon={<ReloadOutlined />}
              aria-label="Actualizar notificaciones"
              onClick={onRecargar}
            />
          </Tooltip>
          <Tooltip title="Marcar todas como leídas">
            <Button
              type="text"
              size="small"
              icon={<CheckOutlined />}
              aria-label="Marcar todas como leídas"
              disabled={noLeidas === 0}
              onClick={() => void onMarcarTodas().catch(() => undefined)}
            />
          </Tooltip>
        </div>
      </div>
      {cargando && (
        <Typography.Text type="secondary" className="ui-notificaciones__aviso">
          Cargando notificaciones…
        </Typography.Text>
      )}
      {error && (
        <Typography.Text type="danger" role="alert" className="ui-notificaciones__aviso">
          {error}
        </Typography.Text>
      )}
      <div
        className="ui-noti__filtros"
        role="tablist"
        aria-orientation="horizontal"
        aria-label="Tipos de notificaciones"
        onKeyDown={navegarTabs}
      >
        {TABS_NOTIFICACION.map((key) => {
          const activo = tab === key;
          const pendientes = pendientesDe(key);
          const texto = key === "todas" ? "Todas" : TIPO_NOTIFICACION[key];
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`ui-noti-tab-${key}`}
              aria-selected={activo}
              aria-controls="ui-noti-panel"
              tabIndex={activo ? 0 : -1}
              className="ui-noti__filtro"
              onClick={() => setTab(key)}
            >
              {texto}
              {pendientes > 0 && (
                <span className="ui-notificaciones__conteo" aria-hidden="true">
                  {pendientes}
                </span>
              )}
              <span className="ui-visually-hidden">
                {pendientes > 0 ? `, ${pendientes} sin leer` : ""}
              </span>
            </button>
          );
        })}
      </div>
      <div
        id="ui-noti-panel"
        ref={panelRef}
        role="tabpanel"
        aria-labelledby={`ui-noti-tab-${tab}`}
        className="ui-noti__panel"
        tabIndex={0}
      >
        {lista}
      </div>
      <div className="ui-noti__prefs">
        <span className="ui-noti__prefs-label">Avisarme de</span>
        <div className="ui-noti__prefs-grid">
          {TIPOS_NOTIFICACION.map((tipo) => (
            <Checkbox
              key={tipo}
              className="ui-noti__pref"
              checked={preferencias[tipo]}
              aria-label={`Recibir notificaciones de ${TIPO_NOTIFICACION[tipo]}`}
              onChange={(evento) =>
                void onGuardarPreferencias({ [tipo]: evento.target.checked }).catch(() => undefined)
              }
            >
              {TIPO_NOTIFICACION[tipo]}
            </Checkbox>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const {
    items: notificaciones,
    noLeidas,
    cargando,
    error: errorNotificaciones,
    recargar,
    marcarLeido,
    marcarTodas,
    preferencias,
    guardarPreferencias,
  } = useNotifications();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const { token } = theme.useToken();
  const [messageApi, contextHolder] = message.useMessage();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [navQuery, setNavQuery] = useState("");
  const [notificacionesOpen, setNotificacionesOpen] = useState(false);
  const siderScrollRef = useRef<HTMLDivElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Densidad del HUD persistida: el CSS compacto cuelga de `data-density`.
  const { density, toggle: toggleDensity } = useDensity();

  // El menú se arma según el rol: el operador no ve "Usuarios"
  const { mode, toggle } = useThemeMode();
  const selected =
    MODULE_ROUTES.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.key ??
    "/";
  const densityLabel = density === "compact" ? "Usar densidad cómoda" : "Usar densidad compacta";

  // Al navegar, deja el item activo a la vista dentro del sider. No mueve el
  // scroll de la página y no anima el salto.
  useEffect(() => {
    const container = siderScrollRef.current;
    if (!container || collapsed) return;
    const active = container.querySelector<HTMLElement>(".ant-menu-item-selected");
    if (!active) return;

    const box = container.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.top >= box.top && item.bottom <= box.bottom) return;

    const top = item.top - box.top + container.scrollTop;
    container.scrollTop = Math.max(0, top - container.clientHeight / 2 + item.height / 2);
  }, [pathname, collapsed]);

  // SPA sin saltos: cada ruta nueva empieza arriba y el foco pasa al contenido.
  // En POP (Atrás/Adelante) se respeta la posición que restaura el navegador.
  // Se hace en layout effect para que el cambio ocurra antes del pintado.
  useLayoutEffect(() => {
    if (navigationType !== "POP") {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [pathname, navigationType]);

  // "/" enfoca el buscador del menú y Escape lo limpia, como en cualquier
  // paleta de comandos. No interrumpe la escritura en otros campos.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchBoxRef.current?.querySelector("input")?.focus();
      } else if (event.key === "Escape" && document.activeElement === searchBoxRef.current?.querySelector("input")) {
        setNavQuery("");
        searchBoxRef.current?.querySelector("input")?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // El reloj del header refuerza que el panel está vivo sin recargar nada.
  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Ajustes de accesibilidad para componentes AntD en DOM.
  useEffect(() => {
    const mark = () => {
      const tables = Array.from(
        document.querySelectorAll<HTMLElement>(".ant-table-content")
      ).filter((el) => el.scrollWidth > el.clientWidth + 1);
      tables.forEach((el, i) => {
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
        if (!el.getAttribute("role")) el.setAttribute("role", "region");
        if (!el.getAttribute("aria-label")) {
          el.setAttribute(
            "aria-label",
            tables.length > 1 ? `Tabla desplazable ${i + 1}` : "Tabla desplazable"
          );
        }
      });

      // AntD coloca el botón "más" dentro del tablist; el rol debe estar en la lista de pestañas.
      document.querySelectorAll<HTMLElement>('.ant-tabs-nav[role="tablist"]').forEach((nav) => {
        const list = nav.querySelector<HTMLElement>(".ant-tabs-nav-list");
        if (!list) return;
        list.setAttribute("role", "tablist");
        list.setAttribute("aria-orientation", nav.getAttribute("aria-orientation") || "horizontal");
        nav.removeAttribute("role");
        nav.removeAttribute("aria-orientation");
        list.querySelectorAll<HTMLElement>(".ant-tabs-ink-bar").forEach((ink) => {
          if (!ink.getAttribute("role")) ink.setAttribute("role", "presentation");
        });
      });
    };
    mark();
    const obs = new MutationObserver(mark);
    obs.observe(document.body, { childList: true, subtree: true });
    const t = window.setTimeout(() => obs.disconnect(), 2000);
    return () => {
      window.clearTimeout(t);
      obs.disconnect();
    };
  }, [pathname]);

  // El menú móvil se cierra también con Escape, además de al tocar el overlay.
  useEffect(() => {
    if (!isMobile || collapsed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCollapsed(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobile, collapsed]);

  const items: MenuProps["items"] = [
    {
      type: "group",
      key: "group-01",
      label: navLabel("01", "Operación"),
      children: [
        { key: "/", icon: <DashboardOutlined />, label: "Inicio" },
        // El aviso de stock se concentra en el header: repetirlo en el menú
        // estorbaba la lectura de la navegación (MEJ-004, ajuste Fase A).
        { key: "/products", icon: <ShoppingOutlined />, label: "Productos" },
        { key: "/cotizaciones", icon: <FileTextOutlined />, label: "Cotizaciones" },
        { key: "/facturas", icon: <FileDoneOutlined />, label: "Facturas" },
        { key: "/terceros", icon: <ContactsOutlined />, label: "Terceros" },
      ],
    },
    ...(canAccessFinance(user?.rol)
      ? [
          {
            type: "group" as const,
            key: "group-02",
            label: navLabel("02", "Finanzas"),
            children: [
              { key: "/finanzas", icon: <FundOutlined />, label: "Resumen" },
              { key: "/finanzas/resultados", icon: <BarChartOutlined />, label: "Reportes" },
              { key: "/finanzas/transacciones", icon: <SlidersOutlined />, label: "Gestión" },
            ],
          },
        ]
      : []),
    {
      type: "group",
      key: "group-03",
      label: navLabel("03", "Sistema"),
      children: [
        ...(user?.rol === "admin"
          ? [
              { key: "/empresa", icon: <ShopOutlined />, label: "Empresa" },
              { key: "/users", icon: <TeamOutlined />, label: "Usuarios" },
            ]
          : []),
        ...(user?.rol === "admin" || user?.rol === "contador"
          ? [{ key: "/correo/bandeja", icon: <MailOutlined />, label: "Bandeja de correo" }]
          : []),
        { key: "/perfil", icon: <UserOutlined />, label: "Mi perfil" },
      ],
    },
  ];

  const filteredItems = filterNavItems((items ?? []) as NavItem[], navQuery);

  const panelNotificaciones = (
    <NotificacionesPanel
      items={notificaciones}
      noLeidas={noLeidas}
      cargando={cargando}
      error={errorNotificaciones}
      preferencias={preferencias}
      onRecargar={() => void recargar()}
      onMarcarLeido={marcarLeido}
      onMarcarTodas={marcarTodas}
      onGuardarPreferencias={guardarPreferencias}
      onIrA={(href) => {
        setNavQuery("");
        setNotificacionesOpen(false);
        navigate(href);
        if (isMobile) setCollapsed(true);
      }}
    />
  );

  const botonCampana = (
    <Tooltip title={noLeidas ? `Notificaciones: ${noLeidas} sin leer` : "Notificaciones"}>
      <Badge count={noLeidas} overflowCount={99} size="small">
        <Button
          type="text"
          icon={<BellOutlined />}
          aria-label={`Notificaciones: ${noLeidas} sin leer`}
          aria-expanded={notificacionesOpen}
          onClick={isMobile ? () => setNotificacionesOpen(true) : undefined}
        />
      </Badge>
    </Tooltip>
  );

  return (
    <Layout className="ui-app-shell" style={{ minHeight: "100vh" }}>
      <div className="ui-ambient-layer" aria-hidden="true" />
      <a className="ui-skip-link" href="#main-content">
        Saltar al contenido
      </a>

      {isMobile && !collapsed && (
        <div
          aria-hidden="true"
          onClick={() => setCollapsed(true)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(6, 14, 13, 0.62)",
            backdropFilter: "blur(2px)",
            zIndex: 19,
          }}
        />
      )}

      <Sider
        breakpoint="lg"
        width={228}
        collapsedWidth={isMobile ? 0 : 72}
        collapsed={collapsed}
        onBreakpoint={(broken) => {
          setIsMobile(broken);
          setCollapsed(broken);
        }}
        trigger={null}
        className="ui-grid-bg ui-app-sider"
        style={{
          position: isMobile ? "fixed" : "sticky",
          top: 0,
          left: 0,
          alignSelf: "flex-start",
          height: "100vh",
          overflow: "hidden",
          zIndex: isMobile ? 20 : undefined,
          borderRight: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <div className="ui-sider-scroll" ref={siderScrollRef}>
          <div
            className="ui-sider-brand"
            style={{ display: "flex", flexDirection: "column", minHeight: 60, padding: "12px 14px 8px" }}
          >
            <div style={{ color: signal.onBrand }}>
              <AppLogo size={26} tone="light" showText={!collapsed} textSize={17} />
            </div>
            {!collapsed && (
              <span className="ui-nav-label" style={{ marginTop: 6, paddingLeft: 2 }}>
                Control de operaciones
              </span>
            )}
          </div>
          {!collapsed && (
            <div className="ui-sider-search" ref={searchBoxRef}>
              <Input
                allowClear
                size="small"
                prefix={<SearchOutlined />}
                suffix={!navQuery ? <kbd className="ui-nav-kbd">/</kbd> : undefined}
                placeholder="Buscar en el menú"
                value={navQuery}
                onChange={(event) => setNavQuery(event.target.value)}
                aria-label="Buscar en la navegación"
              />
            </div>
          )}
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[selected]}
            items={filteredItems}
            aria-label="Navegación principal"
            // Finanzas son tres hojas planas; la navegación entre hojas vive
            // en las pestañas contextuales del contenido.
            motion={{ motionName: "" }}
            inlineIndent={16}
            onClick={({ key }) => {
              if (typeof key === "string" && key.startsWith("/")) {
                setNavQuery("");
                navigate(key);
                if (isMobile) setCollapsed(true);
              }
            }}
          />
          {navQuery.trim() && filteredItems.length === 0 && (
            <p className="ui-nav-empty">Sin secciones para «{navQuery}»</p>
          )}
        </div>
        {!collapsed && (
          <div className="ui-sider-foot" aria-hidden="true">
            <span className="ui-nav-label">Signal · Control</span>
            <span className="ui-nav-index">OPS</span>
          </div>
        )}
      </Sider>

      <Layout>
        <Header
          className="ui-app-header"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            padding: isMobile ? "0 12px" : "0 24px",
          }}
        >
          <Space size="middle">
            <Tooltip title={collapsed ? "Mostrar el menú" : "Ocultar el menú"}>
              <Button
                type="text"
                className="ui-nav-toggle"
                icon={<MenuOutlined />}
                onClick={() => setCollapsed(!collapsed)}
                aria-label="Mostrar u ocultar el menú"
              />
            </Tooltip>
            {!isMobile && (
              <Tooltip title="Sistema operativo · hora local">
                <div className="ui-status">
                  <span className="ui-signal" aria-hidden="true" />
                  <span className="ui-status__text">
                    En vivo · {clock.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </Tooltip>
            )}
          </Space>

          <Space size={isMobile ? "small" : "middle"}>
            <span className="ui-visually-hidden" role="status">
              {noLeidas === 0
                ? "No hay notificaciones sin leer"
                : `${noLeidas} ${noLeidas === 1 ? "notificación sin leer" : "notificaciones sin leer"}`}
            </span>
            {isMobile ? (
              <>
                {botonCampana}
                <Drawer
                  title="Notificaciones"
                  placement="right"
                  size="min(420px, 100vw)"
                  open={notificacionesOpen}
                  onClose={() => setNotificacionesOpen(false)}
                  classNames={{ root: "ui-noti-drawer" }}
                >
                  {panelNotificaciones}
                </Drawer>
              </>
            ) : (
              <Popover
                trigger="click"
                placement="bottomRight"
                rootClassName="ui-noti-popover ui-glass-panel"
                open={notificacionesOpen}
                onOpenChange={setNotificacionesOpen}
                content={panelNotificaciones}
              >
                {botonCampana}
              </Popover>
            )}
            <Tooltip title={densityLabel}>
              <Button
                type="text"
                icon={density === "compact" ? <ExpandOutlined /> : <CompressOutlined />}
                onClick={toggleDensity}
                aria-label="Densidad compacta"
                aria-pressed={density === "compact"}
              />
            </Tooltip>
            <Tooltip title="Cambiar entre tema claro y oscuro">
              <Switch
                checked={mode === "dark"}
                onChange={toggle}
                checkedChildren={<MoonOutlined />}
                unCheckedChildren={<SunOutlined />}
                aria-label="Cambiar entre tema claro y oscuro"
              />
            </Tooltip>
            <Dropdown
              trigger={["click"]}
              menu={{
                items: [
                  {
                    key: "password",
                    icon: <KeyOutlined />,
                    label: "Cambiar contraseña",
                    onClick: () => setPasswordOpen(true),
                  },
                  { type: "divider" },
                  {
                    key: "logout",
                    icon: <LogoutOutlined />,
                    label: "Cerrar sesión",
                    danger: true,
                    onClick: signOut,
                  },
                ],
              }}
            >
              <Space className="ui-user-menu" style={{ cursor: "pointer" }}>
                <Avatar className="ui-avatar" style={{ background: token.colorPrimary }}>
                  {user?.nombre?.[0]?.toUpperCase()}
                </Avatar>
                {!isMobile && (
                  <div style={{ lineHeight: 1.2 }}>
                    <div>{user?.nombre}</div>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {user ? roleLabel(user.rol) : ""}
                    </Typography.Text>
                  </div>
                )}
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content
          id="main-content"
          className="ui-app-content"
          tabIndex={-1}
          style={{ margin: isMobile ? 12 : 24, minWidth: 0, outline: "none" }}
        >
          <CompanyProvider>
            <ErrorBoundary key={pathname}>
              <div className="ui-page-enter" key={pathname}>
                <Outlet />
              </div>
            </ErrorBoundary>
            {contextHolder}
            {passwordOpen && (
              <ChangePasswordModal
                onClose={() => setPasswordOpen(false)}
                onSaved={() => {
                  setPasswordOpen(false);
                  messageApi.success("Contraseña actualizada");
                }}
              />
            )}
          </CompanyProvider>
        </Content>
      </Layout>
    </Layout>
  );
}
