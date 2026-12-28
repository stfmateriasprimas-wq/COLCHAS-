import { SectorType, SolicitudColcha } from '../types';
import { getAdminParameters } from './adminParametersService';
import { calculateCumplimientoMetrics, TimeRangeFilter } from './cumplimientoService';
import {
  isEstadoExentoDeAlertas,
  isOpEnAlertaSla,
  parseColombianDate,
} from './slaCalculator';

export const PRODUCCION_STAGE_ORDER: SectorType[] = [
  'PRE_SOLICITUD',
  'SOLICITADO',
  'LAVANDERIA',
  'CALIDAD',
  'EVALUADO',
  'FINALIZADO',
];

export interface AreaMeta {
  estado: SectorType;
  code: string;
  label: string;
  shortLabel: string;
  nextAreaLabel: string;
  accentHex: string;
  badgeClass: string;
}

export const AREA_ANALYTICS_META: Record<SectorType, AreaMeta> = {
  PRE_SOLICITUD: {
    estado: 'PRE_SOLICITUD',
    code: '01',
    label: '01. PRESOLICITUD ZF',
    shortLabel: 'Presolicitud ZF',
    nextAreaLabel: '02. Solicitado / Despacho',
    accentHex: '#06b6d4',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
  },
  SOLICITADO: {
    estado: 'SOLICITADO',
    code: '02',
    label: '02. SOLICITADO',
    shortLabel: 'Solicitado',
    nextAreaLabel: '03. ColFactory / Lavandería',
    accentHex: '#f59e0b',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  LAVANDERIA: {
    estado: 'LAVANDERIA',
    code: '03',
    label: '03. COLFACTORY',
    shortLabel: 'ColFactory',
    nextAreaLabel: '04. Laboratorio Calidad',
    accentHex: '#0ea5e9',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  },
  CALIDAD: {
    estado: 'CALIDAD',
    code: '04',
    label: '04. LABORATORIO',
    shortLabel: 'Laboratorio',
    nextAreaLabel: '05. Evaluado / Liberado',
    accentHex: '#10b981',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  EVALUADO: {
    estado: 'EVALUADO',
    code: '05',
    label: '05. EVALUADO',
    shortLabel: 'Evaluado',
    nextAreaLabel: '06. Liberados Final',
    accentHex: '#8b5cf6',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
  },
  FINALIZADO: {
    estado: 'FINALIZADO',
    code: '06',
    label: '06. LIBERADOS',
    shortLabel: 'Liberados',
    nextAreaLabel: 'Cierre de Circuito',
    accentHex: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
};

export type PerformanceStatusLevel = 'ÓPTIMO' | 'PRECAUCIÓN' | 'CRÍTICO' | 'SIN DATOS';

export interface AreaPerformanceSnapshot {
  estado: SectorType | 'ALL';
  label: string;
  shortLabel: string;
  nextAreaLabel: string;
  isAlertExempt: boolean;
  totalInWindow: number;
  onTimeCount: number;
  alertCount: number;
  evacuatedCount: number;
  reachedCount: number;
  pctCumplimientoCola: number;
  pctRendimientoFlujo: number;
  impactoAlertasPct: number;
  avgDiasHabiles: number;
  avgHorasHabiles: number;
  slaLimitDias: number;
  slaTargetHoras: number;
  maxDiasExceso: number;
  metros: number;
  rollos: number;
  pctCalidad: number;
  aprobados: number;
  rechazados: number;
  statusLevel: PerformanceStatusLevel;
  topBottlenecks: SolicitudColcha[];
}

export interface TrendBucket {
  key: string;
  label: string;
  subLabel: string;
  totalOps: number;
  aTiempoOps: number;
  enAlertaOps: number;
  metros: number;
  pctCumplimiento: number | null;
  avgDiasHabiles: number;
  isCurrentBucket: boolean;
}

export interface CumplimientoAnalyticsResult {
  timeRange: TimeRangeFilter;
  timeRangeLabel: string;
  stageFilter: string;
  totalPlantAlertsInWindow: number;
  totalHistoricalAlerts: number;
  selectedArea: AreaPerformanceSnapshot;
  areasComparison: AreaPerformanceSnapshot[];
  trendSeries: TrendBucket[];
  trendSubtitle: string;
  metaCumplimientoSlaPct: number;
}

const MONTH_SHORT_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

const WEEKDAY_SHORT_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function getTimeRangeLabel(range: TimeRangeFilter): string {
  switch (range) {
    case '7D':
      return 'Últimos 7 Días';
    case '15D':
      return 'Últimos 15 Días';
    case '30D':
      return 'Últimos 30 Días';
    default:
      return 'Histórico Completo';
  }
}

function getStageTargetHoras(estado: SectorType | 'ALL'): number {
  const params = getAdminParameters();
  switch (estado) {
    case 'PRE_SOLICITUD':
      return params.slasTiempo.preSolToSolicitadoHoras;
    case 'SOLICITADO':
      return params.slasTiempo.solicitadoToLavaderoHoras;
    case 'LAVANDERIA':
      return params.slasTiempo.lavaderoToEnviadoStfHoras;
    case 'CALIDAD':
    case 'EVALUADO':
      return params.slasTiempo.enviadoToFinalizadoHoras;
    default:
      return (params.slasTiempo.slaTotalMaxDias || 3) * 12;
  }
}

function resolveStatusLevel(
  hasData: boolean,
  alertCount: number,
  pctCola: number,
  pctFlujo: number,
  metaSlaPct: number
): PerformanceStatusLevel {
  if (!hasData) return 'SIN DATOS';
  if (alertCount === 0) return 'ÓPTIMO';
  if (pctCola >= metaSlaPct) return 'ÓPTIMO';
  if (pctCola >= 70 || pctFlujo >= 88) return 'PRECAUCIÓN';
  return 'CRÍTICO';
}

function computeSnapshotForStage(
  rangeOps: SolicitudColcha[],
  stage: SectorType | 'ALL',
  totalPlantAlertsInWindow: number
): AreaPerformanceSnapshot {
  const params = getAdminParameters();
  const slaLimitDias = params.slasTiempo.slaTotalMaxDias || 3;
  const metaSlaPct = params.rendimiento.metaCumplimientoSlaPct || 92;
  const slaTargetHoras = getStageTargetHoras(stage);

  if (stage === 'ALL') {
    const kpis = calculateCumplimientoMetrics(rangeOps);
    const alertOps = rangeOps.filter(isOpEnAlertaSla);
    const alertCount = alertOps.length;
    const totalInWindow = rangeOps.length;
    const onTimeCount = Math.max(0, totalInWindow - alertCount);
    const evacuatedCount = rangeOps.filter(
      s => s.estado === 'FINALIZADO' || s.estado === 'EVALUADO'
    ).length;

    const pctCumplimientoCola =
      totalInWindow > 0 ? round1((onTimeCount / totalInWindow) * 100) : 0;
    const pctRendimientoFlujo = pctCumplimientoCola;
    const maxDiasExceso = alertOps.reduce(
      (max, s) => Math.max(max, Math.max(0, (s.diasHabiles || 0) - slaLimitDias)),
      0
    );

    const topBottlenecks = [...alertOps]
      .sort((a, b) => (b.diasHabiles || 0) - (a.diasHabiles || 0))
      .slice(0, 5);

    return {
      estado: 'ALL',
      label: 'CONSOLIDADO DE PLANTA (6 ÁREAS)',
      shortLabel: 'Consolidado Planta',
      nextAreaLabel: 'Circuito Integral STF',
      isAlertExempt: false,
      totalInWindow,
      onTimeCount,
      alertCount,
      evacuatedCount,
      reachedCount: totalInWindow,
      pctCumplimientoCola,
      pctRendimientoFlujo,
      impactoAlertasPct: alertCount > 0 ? 100 : 0,
      avgDiasHabiles: kpis.leadTimePromedioDias,
      avgHorasHabiles: round1(kpis.leadTimePromedioDias * 12),
      slaLimitDias,
      slaTargetHoras,
      maxDiasExceso,
      metros: kpis.totalMetros,
      rollos: kpis.totalRollos,
      pctCalidad: kpis.pctCalidadAprobacion,
      aprobados: kpis.aprobados,
      rechazados: kpis.rechazados,
      statusLevel: resolveStatusLevel(
        totalInWindow > 0,
        alertCount,
        pctCumplimientoCola,
        pctRendimientoFlujo,
        metaSlaPct
      ),
      topBottlenecks,
    };
  }

  const meta = AREA_ANALYTICS_META[stage];
  const isExempt = isEstadoExentoDeAlertas(stage);
  const stageIdx = PRODUCCION_STAGE_ORDER.indexOf(stage);
  const stageOps = rangeOps.filter(s => s.estado === stage);
  const stageKpis = calculateCumplimientoMetrics(stageOps);

  const alertOps = stageOps.filter(isOpEnAlertaSla);
  const alertCount = alertOps.length;
  const totalInWindow = stageOps.length;
  const onTimeCount = Math.max(0, totalInWindow - alertCount);

  const downstreamOps = rangeOps.filter(
    s => PRODUCCION_STAGE_ORDER.indexOf(s.estado) > stageIdx
  );
  const evacuatedCount = stage === 'FINALIZADO' ? totalInWindow : downstreamOps.length;
  const reachedCount =
    stage === 'FINALIZADO' ? rangeOps.length : totalInWindow + evacuatedCount;

  const pctCumplimientoCola = isExempt
    ? totalInWindow > 0
      ? 100
      : 0
    : totalInWindow > 0
    ? round1((onTimeCount / totalInWindow) * 100)
    : evacuatedCount > 0
    ? 100
    : 0;

  let pctRendimientoFlujo = 0;
  if (stage === 'FINALIZADO') {
    pctRendimientoFlujo =
      rangeOps.length > 0 ? round1((totalInWindow / rangeOps.length) * 100) : 0;
  } else if (stage === 'EVALUADO') {
    pctRendimientoFlujo =
      reachedCount > 0 ? round1((evacuatedCount / reachedCount) * 100) : 0;
  } else {
    pctRendimientoFlujo =
      reachedCount > 0
        ? round1(((reachedCount - alertCount) / reachedCount) * 100)
        : 0;
  }

  const avgDiasHabiles =
    totalInWindow > 0
      ? round1(
          stageOps.reduce((acc, s) => acc + Math.max(0, s.diasHabiles || 0), 0) /
            totalInWindow
        )
      : 0;

  const avgHorasHabiles =
    totalInWindow > 0
      ? round1(
          stageOps.reduce(
            (acc, s) => acc + Math.max(0, s.horasEnProceso || (s.diasHabiles || 0) * 12),
            0
          ) / totalInWindow
        )
      : 0;

  const maxDiasExceso = alertOps.reduce(
    (max, s) => Math.max(max, Math.max(0, (s.diasHabiles || 0) - slaLimitDias)),
    0
  );

  const impactoAlertasPct =
    totalPlantAlertsInWindow > 0
      ? round1((alertCount / totalPlantAlertsInWindow) * 100)
      : 0;

  const hasData = totalInWindow > 0 || evacuatedCount > 0;

  const topBottlenecks = [...alertOps]
    .sort((a, b) => (b.diasHabiles || 0) - (a.diasHabiles || 0))
    .slice(0, 5);

  return {
    estado: stage,
    label: meta.label,
    shortLabel: meta.shortLabel,
    nextAreaLabel: meta.nextAreaLabel,
    isAlertExempt: isExempt,
    totalInWindow,
    onTimeCount,
    alertCount,
    evacuatedCount,
    reachedCount,
    pctCumplimientoCola,
    pctRendimientoFlujo,
    impactoAlertasPct,
    avgDiasHabiles,
    avgHorasHabiles,
    slaLimitDias,
    slaTargetHoras,
    maxDiasExceso,
    metros: stageKpis.totalMetros,
    rollos: stageKpis.totalRollos,
    pctCalidad: stageKpis.pctCalidadAprobacion,
    aprobados: stageKpis.aprobados,
    rechazados: stageKpis.rechazados,
    statusLevel: resolveStatusLevel(
      hasData,
      alertCount,
      pctCumplimientoCola,
      pctRendimientoFlujo,
      metaSlaPct
    ),
    topBottlenecks,
  };
}

function toLocalYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function summarizeBucket(
  key: string,
  label: string,
  subLabel: string,
  ops: SolicitudColcha[],
  isCurrentBucket: boolean
): TrendBucket {
  const totalOps = ops.length;
  const enAlertaOps = ops.filter(isOpEnAlertaSla).length;
  const aTiempoOps = Math.max(0, totalOps - enAlertaOps);
  const metrics = calculateCumplimientoMetrics(ops);
  const avgDiasHabiles =
    totalOps > 0
      ? round1(
          ops.reduce((acc, s) => acc + Math.max(0, s.diasHabiles || 0), 0) / totalOps
        )
      : 0;

  return {
    key,
    label,
    subLabel,
    totalOps,
    aTiempoOps,
    enAlertaOps,
    metros: metrics.totalMetros,
    pctCumplimiento: totalOps > 0 ? round1((aTiempoOps / totalOps) * 100) : null,
    avgDiasHabiles,
    isCurrentBucket,
  };
}

function buildTrendSeries(
  allSolicitudes: SolicitudColcha[],
  timeRange: TimeRangeFilter,
  stageFilter: string
): { series: TrendBucket[]; subtitle: string } {
  const targetOps =
    stageFilter !== 'ALL'
      ? allSolicitudes.filter(s => s.estado === stageFilter)
      : allSolicitudes;

  const datedOps: Array<{ op: SolicitudColcha; date: Date; ymd: string; ym: string }> = [];
  for (const op of targetOps) {
    if (!op.fechaCreacion || !op.fechaCreacion.trim()) continue;
    const d = parseColombianDate(op.fechaCreacion);
    if (isNaN(d.getTime()) || d.getTime() === 0 || d.getFullYear() < 2024) continue;
    datedOps.push({
      op,
      date: d,
      ymd: toLocalYMD(d),
      ym: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
    });
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  if (timeRange === '7D' || timeRange === '15D') {
    const daysCount = timeRange === '7D' ? 7 : 15;
    const series: TrendBucket[] = [];
    for (let offset = daysCount - 1; offset >= 0; offset--) {
      const day = new Date(now);
      day.setDate(now.getDate() - offset);
      const ymd = toLocalYMD(day);
      const bucketOps = datedOps.filter(item => item.ymd === ymd).map(i => i.op);
      const dd = String(day.getDate()).padStart(2, '0');
      const mm = String(day.getMonth() + 1).padStart(2, '0');
      const label =
        timeRange === '7D'
          ? `${WEEKDAY_SHORT_ES[day.getDay()]} ${dd}`
          : `${dd}/${mm}`;
      const subLabel =
        timeRange === '7D' ? `${dd}/${mm}` : WEEKDAY_SHORT_ES[day.getDay()];
      series.push(summarizeBucket(ymd, label, subLabel, bucketOps, offset === 0));
    }
    return {
      series,
      subtitle:
        timeRange === '7D'
          ? 'Desglose diario real de los últimos 7 días calendario'
          : 'Desglose diario real de los últimos 15 días calendario',
    };
  }

  if (timeRange === '30D') {
    // 10 bloques continuos de 3 días (30 días exactos hasta hoy)
    const series: TrendBucket[] = [];
    for (let blockIdx = 0; blockIdx < 10; blockIdx++) {
      const startOffset = 29 - blockIdx * 3;
      const endOffset = startOffset - 2;
      const startDate = new Date(now);
      startDate.setDate(now.getDate() - startOffset);
      const endDate = new Date(now);
      endDate.setDate(now.getDate() - endOffset);

      const startTime = startDate.getTime();
      const endTime = endDate.getTime() + 86399999;

      const bucketOps = datedOps
        .filter(item => {
          const t = item.date.getTime();
          return t >= startTime && t <= endTime;
        })
        .map(i => i.op);

      const sd = String(startDate.getDate()).padStart(2, '0');
      const ed = String(endDate.getDate()).padStart(2, '0');
      const em = MONTH_SHORT_ES[endDate.getMonth()];
      series.push(
        summarizeBucket(
          `b30-${blockIdx}`,
          `${sd}-${ed}`,
          em,
          bucketOps,
          blockIdx === 9
        )
      );
    }
    return {
      series,
      subtitle: 'Agrupación real en 10 tramos de 3 días (últimos 30 días)',
    };
  }

  // ALL (Histórico): todos los meses reales presentes en las OPs de destino (orden cronológico)
  const monthMap = new Map<string, SolicitudColcha[]>();
  for (const item of datedOps) {
    const arr = monthMap.get(item.ym) || [];
    arr.push(item.op);
    monthMap.set(item.ym, arr);
  }

  const sortedKeys = Array.from(monthMap.keys()).sort();
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const series = sortedKeys.map(ym => {
    const [yearStr, monthStr] = ym.split('-');
    const mIdx = Math.max(0, Math.min(11, parseInt(monthStr, 10) - 1));
    const bucketOps = monthMap.get(ym) || [];
    return summarizeBucket(
      ym,
      MONTH_SHORT_ES[mIdx],
      yearStr.slice(2),
      bucketOps,
      ym === currentYm
    );
  });

  return {
    series,
    subtitle:
      series.length > 0
        ? `Evolución mensual real (${series[0].label} '${series[0].subLabel} – ${series[series.length - 1].label} '${series[series.length - 1].subLabel})`
        : 'Evolución mensual histórica',
  };
}

/**
 * Calcula analítica 100% real por área y ventana temporal (7D, 15D, 30D, Histórico),
 * enlazada directamente con las alertas activas SLA (> 3 días hábiles).
 */
export function buildCumplimientoAnalytics(
  allSolicitudes: SolicitudColcha[],
  rangeOps: SolicitudColcha[],
  timeRange: TimeRangeFilter,
  stageFilter: string
): CumplimientoAnalyticsResult {
  const params = getAdminParameters();
  const totalPlantAlertsInWindow = rangeOps.filter(isOpEnAlertaSla).length;
  const totalHistoricalAlerts = allSolicitudes.filter(isOpEnAlertaSla).length;

  const areasComparison = PRODUCCION_STAGE_ORDER.map(stage =>
    computeSnapshotForStage(rangeOps, stage, totalPlantAlertsInWindow)
  );

  const normalizedStage: SectorType | 'ALL' =
    stageFilter !== 'ALL' &&
    PRODUCCION_STAGE_ORDER.includes(stageFilter as SectorType)
      ? (stageFilter as SectorType)
      : 'ALL';

  const selectedArea =
    normalizedStage === 'ALL'
      ? computeSnapshotForStage(rangeOps, 'ALL', totalPlantAlertsInWindow)
      : areasComparison.find(a => a.estado === normalizedStage) ||
        computeSnapshotForStage(rangeOps, 'ALL', totalPlantAlertsInWindow);

  const { series, subtitle } = buildTrendSeries(
    allSolicitudes,
    timeRange,
    normalizedStage
  );

  return {
    timeRange,
    timeRangeLabel: getTimeRangeLabel(timeRange),
    stageFilter: normalizedStage,
    totalPlantAlertsInWindow,
    totalHistoricalAlerts,
    selectedArea,
    areasComparison,
    trendSeries: series,
    trendSubtitle: subtitle,
    metaCumplimientoSlaPct: params.rendimiento.metaCumplimientoSlaPct || 92,
  };
}
