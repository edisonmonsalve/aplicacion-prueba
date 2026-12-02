import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { App, Button, Card, Col, Row, Select, Space, Table, Tag, Tooltip, Typography, Alert } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { deleteFinanceAccount, getFinanceSummary, getFinanceAccounts, getSuggestions, getTrends } from "@/services/financeService";
import { useAuth } from "@/context/AuthContext";
import { canWriteFinance } from "@/utils/roles";
import { getErrorMessage } from "@/utils/errors";
import { fmtDate, fmtPct, money } from "./FinanceUtils";
import type {
  FinanceAccount,
  FinanceCategoryTipo,
  FinanceSummary,
  Suggestion,
  TrendMonth,
  TrendsReport,
} from "@/types";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import PageHeader from "@/components/PageHeader";
import FinanceSectionTabs from "@/components/FinanceSectionTabs";
import PeriodRangePicker from "@/components/PeriodRangePicker";
import StatCard from "@/components/StatCard";
import AnimatedNumber from "@/components/AnimatedNumber";
import EmptyState from "@/components/EmptyState";
import ReportExport from "@/components/ReportExport";
import LoadError from "@/components/LoadError";
import SuggestionList from "@/components/SuggestionList";
import Sparkline from "@/components/Sparkline";
import { useDateRange, type RangoFechas } from "@/hooks/useDateRange";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import useLatestRequest from "@/hooks/useLatestRequest";
import { exportReportCsv, printReport, type ReportDocument } from "@/utils/reportExport";
import AccountFormModal from "./AccountFormModal";

const TIPO_LABEL: Record<FinanceCategoryTipo, string> = {
  ingreso: "Ingreso",
  gasto: "Gasto",
  activo: "Activo",
  pasivo: "Pasivo",
};

/** Variación porcentual contra el periodo inmediatamente anterior. */
function variacion(actual: number | undefined, anterior: number | undefined | null) {
  if (actual === undefined || anterior === undefined || anterior === null) return null;
  if (anterior === 0) return null;
  return ((actual - anterior) / Math.abs(anterior)) * 100;
}

function Variacion({
  actual,
  anterior,
  inverso = false,
  comparacion = "Periodo anterior",
}: {
  actual: number | undefined;
  anterior: number | undefined | null;
  /** En egresos/compras, subir no es buena noticia. */
  inverso?: boolean;
  /** Etiqueta del periodo de referencia: anterior o año anterior. */
  comparacion?: string;
}) {
  const pct = variacion(actual, anterior);
  if (pct === null) {
    return anterior === 0 ? (
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        Sin base de comparación
      </Typography.Text>
    ) : null;
  }
  const sube = pct >= 0;
  const bueno = inverso ? !sube : sube;
  return (
    <Tooltip title={`${comparacion}: ${money(Number(anterior))} · ${bueno ? "evolución favorable" : "evolución desfavorable"}`}>
      <span
        className={`ui-delta ${bueno ? "ui-delta--up" : "ui-delta--down"}`}
        style={{ cursor: "help" }}
      >
        {sube ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}%
      </span>
    </Tooltip>
  );
}

interface CuentasTotales {
  saldo_inicial: number;
  ingresos: number;
  egresos: number;
  saldo_actual: number;
}

function buildReportDoc(
  s: FinanceSummary,
  cuentas: FinanceAccount[],
  totales: CuentasTotales,
  comparacion: string
): ReportDocument {
  return {
    title: "Resumen financiero",
    subtitle: `Periodo: ${fmtDate(s.desde)} — ${fmtDate(s.hasta)}`,
    meta: [
      { label: "Ingresos de caja", value: money(s.ingresos) },
      { label: "Egresos de caja", value: money(s.egresos) },
      { label: "Capital disponible", value: money(s.capital_disponible) },
      { label: "Utilidad", value: money(s.utilidad) },
    ],
    sections: [
      {
        title: "Indicadores",
        columns: [{ header: "Concepto" }, { header: "Valor", format: "money" }],
        rows: [
          ["Ingresos de caja", s.ingresos],
          ["Egresos de caja", s.egresos],
          ["Compras de inventario", s.compras_inventario],
          ["Capital disponible", s.capital_disponible],
          ["Utilidad", s.utilidad],
          ["Costo de ventas", s.costo_ventas],
          ["Margen bruto", s.margen_bruto],
          ["Margen bruto %", `${s.margen_bruto_pct} %`],
          ["IVA por pagar", s.iva_por_pagar],
          ["IVA descontable", s.iva_descontable],
          ["IVA neto", s.iva_neto],
        ],
      },
      {
        title: "Cuentas",
        columns: [
          { header: "Cuenta" },
          { header: "Tipo" },
          { header: "Saldo inicial", format: "money" },
          { header: "Ingresos", format: "money" },
          { header: "Egresos", format: "money" },
          { header: "Saldo actual", format: "money" },
        ],
        rows: [
          ...cuentas.map((c) => [
            c.nombre,
            c.tipo === "banco" ? "Banco" : "Caja",
            c.saldo_inicial,
            c.ingresos,
            c.egresos,
            c.saldo_actual,
          ]),
          [
            "Totales",
            "",
            totales.saldo_inicial,
            totales.ingresos,
            totales.egresos,
            totales.saldo_actual,
          ],
        ],
      },
      {
        title: "Por categoría",
        columns: [
          { header: "Categoría" },
          { header: "Tipo" },
          { header: "Afecta caja" },
          { header: "Total", format: "money" },
        ],
        rows: s.por_categoria.map((c) => [
          c.nombre,
          TIPO_LABEL[c.tipo],
          c.afecta_caja === 1 ? "Sí" : "No",
          c.total,
        ]),
      },
    ],
    notes: [comparacion],
  };
}

export default function FinanceOverviewPage() {
  const { message, modal } = App.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const canWrite = canWriteFinance(user?.rol);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [previousSummary, setPreviousSummary] = useState<FinanceSummary | null>(null);
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { start, isCurrent } = useLatestRequest();
  // El rango vive en la URL: sobrevive a recargas y se puede compartir.
  const {
    range,
    periodo,
    desde,
    hasta,
    previousRange,
    query: reportQuery,
    changeRange,
    selectPeriodo,
    shiftPeriodo,
    enPeriodoActual,
  } = useDateRange();
  const { get, update } = useUrlFilters();
  const rawComparar = get("comparar");
  const comparar: "anterior" | "anio" | "ninguno" =
    rawComparar === "anio" || rawComparar === "ninguno" ? rawComparar : "anterior";
  const comparacionLabel = comparar === "anio" ? "Año anterior" : "Periodo anterior";
  const [trends, setTrends] = useState<TrendsReport | null>(null);
  const comparisonRange = useMemo<RangoFechas | null>(() => {
    if (comparar === "ninguno") return null;
    if (comparar === "anio") {
      return [range[0].subtract(1, "year"), range[1].subtract(1, "year")];
    }
    return previousRange;
  }, [comparar, previousRange, range]);
  // Los últimos 6 periodos cierran en el mes del rango elegido, no siempre en
  // hoy: así la tendencia acompaña al periodo que se está leyendo.
  const sparkRange = useMemo(() => {
    const fin = range[1].endOf("month");
    return {
      desde: fin.subtract(5, "month").startOf("month").format("YYYY-MM-DD"),
      hasta: fin.format("YYYY-MM-DD"),
    };
  }, [range]);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<FinanceAccount | undefined>();

  useDocumentTitle("Finanzas");

  const load = async () => {
    const requestId = start();
    setLoading(true);
    setError(null);
    try {
      const prevRequest = comparisonRange
        ? getFinanceSummary({
            desde: comparisonRange[0].format("YYYY-MM-DD"),
            hasta: comparisonRange[1].format("YYYY-MM-DD"),
          }).catch(() => null)
        : Promise.resolve(null);
      const trendRequest = getTrends(sparkRange).catch(() => null);
      const [s, a, sg, prev, tr] = await Promise.all([
        getFinanceSummary({ desde, hasta }),
        getFinanceAccounts(),
        getSuggestions(),
        prevRequest,
        trendRequest,
      ]);
      if (!isCurrent(requestId)) return;
      setSummary(s);
      setAccounts(a);
      setSuggestions(sg);
      setPreviousSummary(prev);
      setTrends(tr);
    } catch (err) {
      if (!isCurrent(requestId)) return;
      // Evita que un rango anterior siga visible bajo el nuevo selector.
      setSummary(null);
      setPreviousSummary(null);
      setTrends(null);
      setError(getErrorMessage(err, "No se pudo cargar el resumen financiero"));
    } finally {
      if (isCurrent(requestId)) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, periodo, comparar]);

  const openNewAccount = () => {
    setEditingAccount(undefined);
    setAccountModalOpen(true);
  };

  const openEditAccount = (account: FinanceAccount) => {
    setEditingAccount(account);
    setAccountModalOpen(true);
  };

  const doDeleteAccount = (account: FinanceAccount) => {
    modal.confirm({
      title: `Eliminar cuenta "${account.nombre}"`,
      content:
        "Solo se puede eliminar una cuenta sin transacciones. Si tiene movimientos, desactívala para conservar el histórico.",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteFinanceAccount(account.id);
          message.success("Cuenta eliminada");
          await load();
        } catch (err) {
          message.error(getErrorMessage(err));
        }
      },
    });
  };

  const s = summary;

  const totalesCuentas = accounts.reduce(
    (acc, a) => ({
      saldo_inicial: acc.saldo_inicial + Number(a.saldo_inicial),
      ingresos: acc.ingresos + Number(a.ingresos),
      egresos: acc.egresos + Number(a.egresos),
      saldo_actual: acc.saldo_actual + Number(a.saldo_actual),
    }),
    { saldo_inicial: 0, ingresos: 0, egresos: 0, saldo_actual: 0 }
  );

  const serie = trends?.serie ?? [];
  const sparkFor = (pick: (mes: TrendMonth) => number) =>
    serie.length > 1 ? (
      <Tooltip title="Últimos 6 meses hasta el cierre del periodo">
        <span>
          <Sparkline values={serie.map(pick)} />
        </span>
      </Tooltip>
    ) : undefined;

  const deltaFor = (
    actual: number | undefined,
    anterior: number | undefined | null,
    inverso = false
  ) =>
    comparar === "ninguno" ? undefined : (
      <Variacion
        actual={actual}
        anterior={anterior}
        inverso={inverso}
        comparacion={comparacionLabel}
      />
    );

  const reportDoc = (): ReportDocument | null => {
    if (!s) return null;
    const nota =
      comparar === "ninguno"
        ? "Sin comparación: solo se muestran los valores del periodo."
        : `Comparación contra ${comparacionLabel.toLowerCase()}: ${
            comparisonRange
              ? `${comparisonRange[0].format("DD/MM/YYYY")} — ${comparisonRange[1].format("DD/MM/YYYY")}`
              : "sin rango"
          }.`;
    return buildReportDoc(s, accounts, totalesCuentas, nota);
  };

  const exportCsv = () => {
    const doc = reportDoc();
    if (!doc || !s) return;
    exportReportCsv(`resumen-financiero-${s.desde}-a-${s.hasta}.csv`, doc);
  };

  const exportPdf = (target?: Window | null) => {
    const doc = reportDoc();
    if (!doc) return;
    printReport(doc, target);
  };

  return (
    <div>
      <PageHeader
        title="Resumen financiero"
        description="Consulta ingresos, egresos, utilidad y capital por día, semana, mes o año, con comparación contra el periodo anterior o el año anterior."
      />

      <FinanceSectionTabs section="resumen" />

      <Card size="small" style={{ marginBottom: 16 }}>
        <PeriodRangePicker
          range={range}
          periodo={periodo}
          onChange={changeRange}
          onSelectPeriodo={selectPeriodo}
          onShift={shiftPeriodo}
          enPeriodoActual={enPeriodoActual}
          extra={
            <Space wrap size={8}>
              <Tooltip title="Elige contra qué periodo se calculan las variaciones">
                <Select
                  size="small"
                  aria-label="Comparación de periodos"
                  value={comparar}
                  onChange={(value) =>
                    update({ comparar: value === "anterior" ? undefined : value })
                  }
                  style={{ minWidth: 178 }}
                  options={[
                    { value: "anterior", label: "Comparar: anterior" },
                    { value: "anio", label: "Comparar: año anterior" },
                    { value: "ninguno", label: "Sin comparación" },
                  ]}
                />
              </Tooltip>
              <ReportExport
                disabled={!s || loading || !!error}
                onCsv={exportCsv}
                onPdf={exportPdf}
              />
            </Space>
          }
          footer={
            <Space wrap size={4}>
              <Typography.Text type="secondary">Ver en:</Typography.Text>
              <Button size="small" type="link" onClick={() => navigate(`/finanzas/resultados?${reportQuery}`)}>
                Resultados
              </Button>
              <Button size="small" type="link" onClick={() => navigate(`/finanzas/flujo-caja?${reportQuery}`)}>
                Flujo de caja
              </Button>
              <Button size="small" type="link" onClick={() => navigate(`/finanzas/tendencias?${reportQuery}`)}>
                Tendencias
              </Button>
              <Button size="small" type="link" onClick={() => navigate(`/finanzas/transacciones?${reportQuery}`)}>
                Transacciones
              </Button>
            </Space>
          }
        />
      </Card>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title="Caja vs. contabilidad"
        description="La compra de inventario es salida de caja y se registra como activo: no reduce la utilidad. El costo de ventas reduce la utilidad y el margen, pero no mueve caja. El capital disponible y los egresos de caja solo consideran asientos que afectan caja o bancos."
      />

      {error && (
        <LoadError
          message="No se pudo cargar el resumen financiero"
          description={error}
          onRetry={load}
        />
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={12}>
          <div style={{ marginBottom: 12 }}>
            <span className="ui-eyebrow">03 / Liquidez</span>
            <Typography.Title level={2} style={{ margin: "2px 0 0", fontSize: 20 }}>
              Caja y bancos
            </Typography.Title>
          </div>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Ingresos que entran a caja o bancos en el periodo">Ingresos</Tooltip>}
                value={<AnimatedNumber value={s?.ingresos ?? 0} format={money} />}
                tone="income"
                delta={deltaFor(s?.ingresos, previousSummary?.ingresos)}
                sparkline={sparkFor((m) => m.entradas)}
                onClick={() => navigate(`/finanzas/transacciones?${reportQuery}&flujo=entrada`)}
              />
            </Col>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Salidas reales de caja o bancos: gastos de operación y compras de inventario. No incluye asientos informativos como el costo de ventas.">Egresos de caja</Tooltip>}
                value={<AnimatedNumber value={s?.egresos ?? 0} format={money} />}
                tone="expense"
                delta={deltaFor(s?.egresos, previousSummary?.egresos, true)}
                sparkline={sparkFor((m) => m.salidas)}
                onClick={() => navigate(`/finanzas/transacciones?${reportQuery}&flujo=salida`)}
              />
            </Col>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Saldo acumulado de caja y bancos hasta la fecha final: saldo inicial + ingresos de caja - egresos de caja. No incluye costo de ventas ni IVA.">Capital disponible</Tooltip>}
                value={<AnimatedNumber value={s?.capital_disponible ?? 0} format={money} />}
                tone="primary"
                hint="Acumulado a la fecha final"
                sparkline={sparkFor((m) => m.saldo_caja)}
              />
            </Col>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Compras de inventario del periodo: salen de caja y quedan como activo. No reducen la utilidad.">Compras de inventario</Tooltip>}
                value={<AnimatedNumber value={s?.compras_inventario ?? 0} format={money} />}
                tone="outflow"
                delta={deltaFor(s?.compras_inventario, previousSummary?.compras_inventario, true)}
                onClick={() => navigate(`/finanzas/inventario?${reportQuery}`)}
              />
            </Col>
          </Row>
        </Col>

        <Col xs={24} lg={12}>
          <div style={{ marginBottom: 12 }}>
            <span className="ui-eyebrow">04 / Rentabilidad</span>
            <Typography.Title level={2} style={{ margin: "2px 0 0", fontSize: 20 }}>
              Resultado
            </Typography.Title>
          </div>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Ingresos menos todos los gastos, incluido el costo de ventas">Utilidad</Tooltip>}
                value={<AnimatedNumber value={s?.utilidad ?? 0} format={money} />}
                tone={(s?.utilidad ?? 0) >= 0 ? "income" : "expense"}
                delta={deltaFor(s?.utilidad, previousSummary?.utilidad)}
                sparkline={sparkFor((m) => m.utilidad)}
                onClick={() => navigate(`/finanzas/resultados?${reportQuery}`)}
              />
            </Col>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Costo de los productos vendidos. Asiento informativo: reduce utilidad y margen, no afecta caja.">Costo de ventas</Tooltip>}
                value={<AnimatedNumber value={s?.costo_ventas ?? 0} format={money} />}
                tone="expense"
                delta={deltaFor(s?.costo_ventas, previousSummary?.costo_ventas, true)}
                sparkline={sparkFor((m) => m.costo_ventas)}
              />
            </Col>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Ingresos menos costo de ventas">Margen bruto</Tooltip>}
                value={<AnimatedNumber value={s?.margen_bruto ?? 0} format={money} />}
                tone="primary"
                delta={deltaFor(s?.margen_bruto, previousSummary?.margen_bruto)}
                sparkline={sparkFor((m) => m.margen)}
              />
            </Col>
            <Col xs={24} sm={12}>
              <StatCard
                loading={loading}
                label={<Tooltip title="Margen bruto como porcentaje de los ingresos">Margen bruto %</Tooltip>}
                value={<AnimatedNumber value={s?.margen_bruto_pct ?? 0} format={fmtPct} />}
                tone="info"
                hint="Sobre ingresos del periodo"
              />
            </Col>
          </Row>
        </Col>
      </Row>

      <div style={{ marginBottom: 12 }}>
        <span className="ui-eyebrow">05 / Fiscal</span>
        <Typography.Title level={2} style={{ margin: "2px 0 0", fontSize: 20 }}>
          Impuestos
        </Typography.Title>
      </div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={8}>
          <StatCard
            loading={loading}
            label={<Tooltip title="IVA generado en ventas (pasivo). No es dinero disponible.">IVA por pagar</Tooltip>}
            value={<AnimatedNumber value={s?.iva_por_pagar ?? 0} format={money} />}
            tone="primary"
          />
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <StatCard
            loading={loading}
            label={<Tooltip title="IVA pagado en compras (activo). No es dinero disponible.">IVA descontable</Tooltip>}
            value={<AnimatedNumber value={s?.iva_descontable ?? 0} format={money} />}
            tone="info"
          />
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <StatCard
            loading={loading}
            label={<Tooltip title="IVA por pagar menos IVA descontable del periodo. Un valor negativo es saldo a favor.">IVA neto</Tooltip>}
            value={<AnimatedNumber value={s?.iva_neto ?? 0} format={money} />}
            tone={(s?.iva_neto ?? 0) > 0 ? "outflow" : "income"}
            hint={(s?.iva_neto ?? 0) < 0 ? "Saldo a favor" : "A cargo del periodo"}
          />
        </Col>
      </Row>

      {suggestions.length > 0 && (
        <Card
          title={
            <Tooltip title="Recomendaciones generadas a partir de la ejecución del presupuesto activo">
              <span>Sugerencias</span>
            </Tooltip>
          }
          extra={<Tag>{suggestions.length}</Tag>}
          style={{ marginBottom: 16 }}
        >
          <SuggestionList items={suggestions} />
        </Card>
      )}
      <Card
        title={
          <Tooltip title="Saldos y movimientos acumulados de cada cuenta">
            <span>Cuentas</span>
          </Tooltip>
        }
        extra={
          canWrite && (
            <Button icon={<PlusOutlined />} onClick={openNewAccount}>
              Nueva cuenta
            </Button>
          )
        }
        style={{ marginBottom: 16 }}
      >
        <Table<FinanceAccount>
          rowKey="id"
          dataSource={accounts}
          loading={loading}
          pagination={false}
          scroll={{ x: "max-content" }}
          locale={{
            emptyText: (
              <EmptyState
                variant="inline"
                eyebrow="Finanzas"
                title="Aún no hay cuentas financieras"
                description="Crea una caja o banco para empezar a mover el capital."
              />
            ),
          }}
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0}>
                <strong>Totales</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1} />
              <Table.Summary.Cell index={2} align="right">
                <strong>{money(totalesCuentas.saldo_inicial)}</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={3} align="right">
                <strong>{money(totalesCuentas.ingresos)}</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={4} align="right">
                <strong>{money(totalesCuentas.egresos)}</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={5} align="right">
                <strong>{money(totalesCuentas.saldo_actual)}</strong>
              </Table.Summary.Cell>
              {canWrite && <Table.Summary.Cell index={6} />}
            </Table.Summary.Row>
          )}
          columns={[
            {
              title: <Tooltip title="Nombre de la cuenta">Cuenta</Tooltip>,
              dataIndex: "nombre",
              sorter: (a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
              render: (v: string, a) => (
                <Space>
                  {v}
                  {a.activo !== 1 && <Tag>Inactiva</Tag>}
                </Space>
              ),
            },
            {
              title: <Tooltip title="Tipo de cuenta">Tipo</Tooltip>,
              dataIndex: "tipo",
              sorter: (a, b) => a.tipo.localeCompare(b.tipo),
              render: (v: string) => (v === "banco" ? "Banco" : "Caja"),
            },
            { title: <Tooltip title="Saldo inicial de la cuenta">Saldo inicial</Tooltip>, dataIndex: "saldo_inicial", align: "right", sorter: (a, b) => a.saldo_inicial - b.saldo_inicial, render: (v: number) => money(v) },
            { title: <Tooltip title="Ingresos que entran a la cuenta">Ingresos</Tooltip>, dataIndex: "ingresos", align: "right", sorter: (a, b) => a.ingresos - b.ingresos, render: (v: number) => money(v) },
            { title: <Tooltip title="Egresos que salen de la cuenta. No incluye asientos informativos como el costo de ventas.">Egresos de caja</Tooltip>, dataIndex: "egresos", align: "right", sorter: (a, b) => a.egresos - b.egresos, render: (v: number) => money(v) },
            { title: <Tooltip title="Saldo inicial + ingresos - egresos de caja de la cuenta">Saldo actual</Tooltip>, dataIndex: "saldo_actual", align: "right", sorter: (a, b) => a.saldo_actual - b.saldo_actual, render: (v: number) => money(v) },
            ...(canWrite
              ? [
                  {
                    title: <Tooltip title="Acciones">Acciones</Tooltip>,
                    key: "actions",
                    width: 96,
                    fixed: "right" as const,
                    render: (_: unknown, a: FinanceAccount) => (
                      <Space>
                        <Tooltip title="Editar nombre, tipo, saldo inicial o estado">
                          <Button
                            size="small"
                            icon={<EditOutlined />}
                            aria-label={`Editar cuenta ${a.nombre}`}
                            onClick={() => openEditAccount(a)}
                          />
                        </Tooltip>
                        <Tooltip title="Eliminar (solo si no tiene transacciones)">
                          <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            aria-label={`Eliminar cuenta ${a.nombre}`}
                            onClick={() => doDeleteAccount(a)}
                          />
                        </Tooltip>
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Card>

      <Card
        title={
          <Tooltip title="Totales del periodo agrupados por categoría financiera">
            <span>Por categoría</span>
          </Tooltip>
        }
      >
        <Table
          rowKey="id"
          dataSource={s?.por_categoria ?? []}
          pagination={false}
          scroll={{ x: "max-content" }}
          locale={{
            emptyText: (
              <EmptyState
                variant="inline"
                eyebrow="Resultado"
                title="No hay movimientos en el periodo"
                description="Cambia el rango o registra una transacción para ver el desglose."
              />
            ),
          }}
          columns={[
            {
              title: <Tooltip title="Categoría financiera">Categoría</Tooltip>,
              dataIndex: "nombre",
              render: (v: string, c: FinanceSummary["por_categoria"][number]) => (
                <Space size={4} wrap>
                  {v}
                  {c.afecta_caja === 0 && (
                    <Tooltip title="Asiento informativo: afecta utilidad/margen, pero no mueve caja.">
                      <Tag>No afecta caja</Tag>
                    </Tooltip>
                  )}
                </Space>
              ),
            },
            {
              title: <Tooltip title="Tipo de categoría">Tipo</Tooltip>,
              dataIndex: "tipo",
              render: (t: FinanceCategoryTipo) => {
                const color = t === "ingreso" ? "green" : t === "gasto" ? "red" : t === "activo" ? "blue" : "purple";
                return <Tag color={color}>{TIPO_LABEL[t]}</Tag>;
              },
            },
            { title: <Tooltip title="Total del periodo">Total</Tooltip>, dataIndex: "total", align: "right", render: (v: number) => money(v) },
          ]}
        />
      </Card>

      <AccountFormModal
        open={accountModalOpen}
        account={editingAccount}
        onClose={() => setAccountModalOpen(false)}
        onSaved={load}
      />
    </div>
  );
}
