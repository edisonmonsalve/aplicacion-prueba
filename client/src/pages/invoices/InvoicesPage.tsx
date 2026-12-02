import { useEffect, useState } from "react";
import { Button, Card, Input, Select, Space, Table, Tag, Tooltip, Typography, message } from "antd";
import { DownloadOutlined, ImportOutlined, MailOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useNavigate, useSearchParams } from "react-router-dom";
import { listInvoices } from "@/services/invoicesService";
import type { Invoice, InvoiceEstado, InvoiceSortKey, InvoiceSummary, InvoiceTipo } from "@/types";
import { ESTADO_OPTIONS, InvoiceEstadoTag, InvoiceTipoTag, TIPO_OPTIONS, money } from "./InvoiceUtils";
import TableSkeleton from "@/components/TableSkeleton";
import PageHeader from "@/components/PageHeader";
import RelativeTime from "@/components/RelativeTime";
import FilterBar, { FilterField } from "@/components/FilterBar";
import PeriodRangePicker from "@/components/PeriodRangePicker";
import EmptyState from "@/components/EmptyState";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useDateRange } from "@/hooks/useDateRange";
import { useAuth } from "@/context/AuthContext";
import { downloadCsv, fetchAllPages } from "@/utils/csv";
import ImportarXmlModal from "./ImportarXmlModal";
import ImportarCorreoModal from "./ImportarCorreoModal";

const SORT_KEYS: InvoiceSortKey[] = [
  "numero",
  "tipo",
  "contraparte",
  "estado",
  "fecha",
  "total",
  "creador",
];

const SORT_BY_FIELD: Record<string, InvoiceSortKey> = {
  numero: "numero",
  tipo: "tipo",
  contraparte: "contraparte",
  estado: "estado",
  fecha: "fecha",
  total: "total",
  creador: "creador",
};

const TIPO_LABEL: Record<InvoiceTipo, string> = { venta: "Ventas", compra: "Compras" };
const TIPO_COLOR: Record<InvoiceTipo, string> = { venta: "blue", compra: "orange" };
const ESTADO_LABEL: Record<InvoiceEstado, string> = {
  borrador: "Borradores",
  confirmada: "Confirmadas",
  anulada: "Anuladas",
};
const ESTADO_COLOR: Record<InvoiceEstado, string> = {
  borrador: "default",
  confirmada: "green",
  anulada: "red",
};

export default function InvoicesPage() {
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const { canOperate, user } = useAuth();

  const q = sp.get("q") ?? "";
  const tipo = (sp.get("tipo") as InvoiceTipo | null) ?? undefined;
  const estado = (sp.get("estado") as InvoiceEstado | null) ?? undefined;
  const desde = sp.get("desde") ?? undefined;
  const hasta = sp.get("hasta") ?? undefined;
  const {
    range,
    periodo,
    changeRange,
    selectPeriodo,
    shiftPeriodo,
    enPeriodoActual,
  } = useDateRange({ allowClear: true, resetPage: true });
  const rawSort = sp.get("sort");
  const sort = SORT_KEYS.includes(rawSort as InvoiceSortKey)
    ? (rawSort as InvoiceSortKey)
    : undefined;
  const rawOrder = sp.get("order");
  const order = rawOrder === "asc" || rawOrder === "desc" ? rawOrder : undefined;
  const page = Number(sp.get("page") ?? 1);
  const pageSize = Number(sp.get("pageSize") ?? 10);

  const [rows, setRows] = useState<Invoice[]>([]);
  const [total, setTotal] = useState(0);
  const [resumen, setResumen] = useState<InvoiceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importCorreoOpen, setImportCorreoOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [text, setText] = useState(q);

  useDocumentTitle("Facturas");

  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() !== q) update({ q: text.trim() || undefined });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    // F1: la búsqueda viaja al servidor, así el total y la paginación cubren todo el historial.
    listInvoices({
      q: q || undefined,
      tipo,
      estado,
      desde,
      hasta,
      sort,
      order: sort ? order : undefined,
      page,
      pageSize,
    })
      .then((r) => {
        if (cancelled) return;
        setRows(r.data);
        setTotal(r.total);
        setResumen(r.resumen);
      })
      .catch(() => message.error("No se pudieron cargar las facturas"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q, tipo, estado, desde, hasta, sort, order, page, pageSize, refreshKey]);

  const update = (changes: Record<string, string | undefined>, resetPage = true) =>
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        if (resetPage) next.delete("page");
        return next;
      },
      { replace: true }
    );

  const sortOrderFor = (key: InvoiceSortKey): "ascend" | "descend" | null =>
    sort === key ? (order === "desc" ? "descend" : "ascend") : null;

  // F5: exporta todas las páginas del filtro actual, no solo la visible.
  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await fetchAllPages<Invoice>((p) =>
        listInvoices({
          q: q || undefined,
          tipo,
          estado,
          desde,
          hasta,
          sort,
          order: sort ? order : undefined,
          page: p,
          pageSize: 100,
        })
      );
      downloadCsv(
        `facturas-${dayjs().format("YYYY-MM-DD")}.csv`,
        [
          { header: "Número", value: (r) => r.numero },
          { header: "Tipo", value: (r) => TIPO_LABEL[r.tipo] },
          { header: "Contraparte", value: (r) => r.contraparte },
          { header: "Estado", value: (r) => ESTADO_LABEL[r.estado] },
          { header: "Fecha", value: (r) => r.fecha },
          { header: "Subtotal", value: (r) => r.subtotal },
          { header: "Descuento", value: (r) => r.descuento_total },
          { header: "IVA", value: (r) => r.impuesto_total },
          {
            header: "Retenciones",
            value: (r) => r.retencion_fuente + r.retencion_iva + r.retencion_ica,
          },
          { header: "Total", value: (r) => r.total },
          { header: "Total neto", value: (r) => r.total_neto },
          { header: "Creado por", value: (r) => r.creador },
        ],
        all
      );
      message.success(`${all.length} factura(s) exportadas`);
    } catch {
      message.error("No se pudieron exportar las facturas");
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = !!(q || tipo || estado || desde || hasta);
  const firstLoad = loading && rows.length === 0;

  return (
    <>
      <PageHeader
        title="Facturas"
        description="Registra compras y ventas, confirma para actualizar stock y finanzas."
        extra={
          <Space wrap>
            <Tooltip title="Exporta todas las facturas que cumplen los filtros, no solo la página visible.">
              <Button icon={<DownloadOutlined />} loading={exporting} onClick={exportCsv}>
                Exportar CSV
              </Button>
            </Tooltip>
            {user && ["admin", "contador", "operador"].includes(user.rol) && (
              <>
                <Button icon={<ImportOutlined />} onClick={() => setImportOpen(true)}>
                  Importar XML
                </Button>
                <Button icon={<MailOutlined />} onClick={() => setImportCorreoOpen(true)}>
                  Importar correo
                </Button>
              </>
            )}
            {canOperate && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/facturas/nuevo")}>
                Nueva
              </Button>
            )}
          </Space>
        }
      />

      <Card size="small" style={{ marginBottom: 16 }}>
        <PeriodRangePicker
          range={range}
          periodo={periodo}
          onChange={changeRange}
          onSelectPeriodo={selectPeriodo}
          onShift={shiftPeriodo}
          enPeriodoActual={enPeriodoActual}
          allowClear
          size="small"
        />
      </Card>

      <FilterBar
        hasFilters={hasFilters}
        onClear={() => {
          setText("");
          setSp({}, { replace: true });
        }}
      >
        <FilterField label="Buscar" width={240}>
          <Input.Search
            allowClear
            placeholder="Número o contraparte"
            value={text}
            onChange={(e) => setText(e.target.value)}
            style={{ width: "100%" }}
          />
        </FilterField>
        <FilterField label="Tipo" width={140}>
          <Select
            allowClear
            placeholder="Todos"
            style={{ width: "100%" }}
            value={tipo}
            options={TIPO_OPTIONS}
            onChange={(v) => update({ tipo: v })}
          />
        </FilterField>
        <FilterField label="Estado" width={150}>
          <Select
            allowClear
            placeholder="Todos"
            style={{ width: "100%" }}
            value={estado}
            options={ESTADO_OPTIONS}
            onChange={(v) => update({ estado: v })}
          />
        </FilterField>
      </FilterBar>

      {resumen && (resumen.por_tipo.length > 0 || resumen.por_estado.length > 0) && (
        <Space size={[8, 8]} wrap style={{ marginBottom: 16 }}>
          <Typography.Text type="secondary">Totales del filtro:</Typography.Text>
          {resumen.por_tipo.map((r) => (
            <Tag key={`tipo-${r.tipo}`} color={TIPO_COLOR[r.tipo]}>
              {TIPO_LABEL[r.tipo]}: {r.documentos} · {money(r.total)}
            </Tag>
          ))}
          {resumen.por_estado.map((r) => (
            <Tag key={`estado-${r.estado}`} color={ESTADO_COLOR[r.estado]}>
              {ESTADO_LABEL[r.estado]}: {r.documentos} · {money(r.total)}
            </Tag>
          ))}
        </Space>
      )}

      {firstLoad ? (
        <TableSkeleton />
      ) : (
        <Table<Invoice>
          rowKey="id"
          loading={loading}
          dataSource={rows}
          scroll={{ x: "max-content" }}
          onRow={(r) => ({ onClick: () => navigate(`/facturas/${r.id}`), style: { cursor: "pointer" } })}
          locale={{
            emptyText: (
              <EmptyState
                variant="inline"
                eyebrow="Facturación"
                title={hasFilters ? "Sin resultados" : "Aún no hay facturas"}
                description={
                  hasFilters
                    ? "Ninguna factura coincide con los filtros."
                    : "Emite la primera para registrar ventas, compras y su saldo."
                }
                action={
                  hasFilters ? (
                    <Button
                      onClick={() => {
                        setText("");
                        setSp({}, { replace: true });
                      }}
                    >
                      Limpiar filtros
                    </Button>
                  ) : (
                    canOperate && (
                      <Button type="primary" onClick={() => navigate("/facturas/nuevo")}>
                        Crear la primera
                      </Button>
                    )
                  )
                }
              />
            ),
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `${t} facturas`,
          }}
          onChange={(pagination, _filters, sorter, extra) => {
            if (extra.action === "sort") {
              const s = Array.isArray(sorter) ? sorter[0] : sorter;
              const nextSort = s?.order ? SORT_BY_FIELD[String(s.field)] : undefined;
              // Al cambiar el orden se vuelve a la primera página.
              update(
                {
                  sort: nextSort,
                  order: nextSort
                    ? s?.order === "descend"
                      ? "desc"
                      : "asc"
                    : undefined,
                  pageSize: pagination.pageSize ? String(pagination.pageSize) : undefined,
                },
                true
              );
              return;
            }
            // Paginar conserva el orden vigente.
            update(
              {
                page: String(pagination.current ?? 1),
                pageSize: pagination.pageSize ? String(pagination.pageSize) : undefined,
              },
              false
            );
          }}
          columns={[
            { title: "Número", dataIndex: "numero", sorter: true, sortOrder: sortOrderFor("numero") },
            {
              title: "Tipo",
              dataIndex: "tipo",
              sorter: true,
              sortOrder: sortOrderFor("tipo"),
              render: (t: InvoiceTipo) => <InvoiceTipoTag tipo={t} />,
            },
            {
              title: "Contraparte",
              dataIndex: "contraparte",
              sorter: true,
              sortOrder: sortOrderFor("contraparte"),
            },
            {
              title: "Estado",
              dataIndex: "estado",
              sorter: true,
              sortOrder: sortOrderFor("estado"),
              render: (e: InvoiceEstado) => <InvoiceEstadoTag estado={e} />,
            },
            {
              title: "Fecha",
              dataIndex: "fecha",
              sorter: true,
              sortOrder: sortOrderFor("fecha"),
              render: (v: string) => <RelativeTime value={v} dateOnlyRelative />,
            },
            {
              title: <Tooltip title="Total de la factura">Total</Tooltip>,
              dataIndex: "total",
              align: "right",
              sorter: true,
              sortOrder: sortOrderFor("total"),
              render: (v: number) => <strong>{money(v)}</strong>,
            },
            {
              title: "Creado por",
              dataIndex: "creador",
              responsive: ["lg"],
              sorter: true,
              sortOrder: sortOrderFor("creador"),
            },
          ]}
        />
      )}

      <ImportarXmlModal
        open={importOpen}
        onCancel={() => setImportOpen(false)}
        onImported={() => setRefreshKey((k) => k + 1)}
      />
      <ImportarCorreoModal
        open={importCorreoOpen}
        onCancel={() => setImportCorreoOpen(false)}
        onImported={() => setRefreshKey((k) => k + 1)}
      />
    </>
  );
}
