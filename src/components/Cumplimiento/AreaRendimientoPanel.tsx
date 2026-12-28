import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Filter,
  Layers,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { SectorType, SolicitudColcha } from '../../types';
import { TimeRangeFilter } from '../../services/cumplimientoService';
import {
  AreaPerformanceSnapshot,
  CumplimientoAnalyticsResult,
  TrendBucket,
} from '../../services/cumplimientoAnalyticsService';

interface AreaRendimientoPanelProps {
  analytics: CumplimientoAnalyticsResult;
  onSelectStage: (stage: string) => void;
  onSelectTimeRange: (range: TimeRangeFilter) => void;
  onViewDetail?: (solicitud: SolicitudColcha) => void;
}

function getStatusStyles(status: AreaPerformanceSnapshot['statusLevel']) {
  switch (status) {
    case 'ÓPTIMO':
      return {
        badge:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
        dot: 'bg-emerald-500',
      };
    case 'PRECAUCIÓN':
      return {
        badge:
          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
        dot: 'bg-amber-500',
      };
    case 'CRÍTICO':
      return {
        badge:
          'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
        dot: 'bg-rose-500',
      };
    default:
      return {
        badge:
          'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
        dot: 'bg-zinc-400',
      };
  }
}

export const AreaRendimientoPanel: React.FC<AreaRendimientoPanelProps> = ({
  analytics,
  onSelectStage,
  onSelectTimeRange,
  onViewDetail,
}) => {
  const [hoveredBucket, setHoveredBucket] = useState<TrendBucket | null>(null);

  const { selectedArea, areasComparison, trendSeries, trendSubtitle } = analytics;
  const statusStyles = getStatusStyles(selectedArea.statusLevel);

  const maxBucketOps = Math.max(1, ...trendSeries.map(b => b.totalOps));
  const midScaleVal = maxBucketOps > 1 ? Math.ceil(maxBucketOps / 2) : null;
  const totalOpsInTrend = trendSeries.reduce((acc, b) => acc + b.totalOps, 0);
  const totalAlertsInTrend = trendSeries.reduce((acc, b) => acc + b.enAlertaOps, 0);
  const totalOnTimeInTrend = trendSeries.reduce((acc, b) => acc + b.aTiempoOps, 0);

  const activeBucket =
    (hoveredBucket && trendSeries.find(b => b.key === hoveredBucket.key)) ||
    [...trendSeries].reverse().find(b => b.totalOps > 0) ||
    trendSeries[trendSeries.length - 1] ||
    null;

  const isGlobal = selectedArea.estado === 'ALL';
  const needsHorizontalScroll = trendSeries.length > 8;

  return (
    <div className="bg-white dark:bg-[#0c1017] rounded-2xl sm:rounded-[24px] p-3.5 sm:p-5 lg:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4 sm:space-y-5">
      {/* Header Automatizado Enlazado a Área + Ventana */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800/80 pb-3.5 sm:pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800">
              <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              Rendimiento Automatizado · Real
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider border ${statusStyles.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyles.dot}`} />
              {selectedArea.statusLevel}
            </span>
            <span className="px-2.5 py-0.5 sm:py-1 rounded-full text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700">
              {analytics.timeRangeLabel}
            </span>
          </div>

          <h3 className="text-sm sm:text-base font-black text-zinc-950 dark:text-white tracking-tight flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
            <span>EVALUACIÓN DE RENDIMIENTO:</span>
            <span className="text-indigo-600 dark:text-indigo-400">
              {selectedArea.label}
            </span>
          </h3>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Enlazado a alertas activas (SLA &gt; {selectedArea.slaLimitDias} días hábiles) y flujo hacia{' '}
            <span className="font-semibold text-zinc-700 dark:text-zinc-200">
              {selectedArea.nextAreaLabel}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          {analytics.timeRange !== 'ALL' && selectedArea.totalInWindow === 0 && (
            <button
              onClick={() => onSelectTimeRange('ALL')}
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 text-[11px] font-black transition cursor-pointer"
            >
              Ver Histórico ({analytics.totalHistoricalAlerts} alertas)
            </button>
          )}
          {!isGlobal && (
            <button
              onClick={() => onSelectStage('ALL')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 text-[11px] font-black transition cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              Ver Consolidado (6 Áreas)
            </button>
          )}
        </div>
      </div>

      {/* 5 Tarjetas de Evaluación Real del Área Seleccionada */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
        {/* 1. OPs en Área */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span className="truncate">
              OPs en Área ({analytics.timeRange === 'ALL' ? 'Hist.' : analytics.timeRange})
            </span>
            <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-zinc-950 dark:text-white">
            {selectedArea.totalInWindow}
            <span className="text-[11px] sm:text-xs font-bold text-zinc-500 ml-1">OPs</span>
          </div>
          <div className="text-[10px] sm:text-[10.5px] font-medium text-zinc-600 dark:text-zinc-400 flex flex-wrap items-center gap-x-1.5">
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              {selectedArea.onTimeCount} a tiempo
            </span>
            <span>·</span>
            <span className="text-rose-600 dark:text-rose-400 font-bold">
              {selectedArea.alertCount} alerta
            </span>
          </div>
        </div>

        {/* 2. Cumplimiento SLA en Cola */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span className="truncate">Cumplimiento SLA</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          </div>
          <div
            className={`text-xl sm:text-2xl font-black font-mono ${
              selectedArea.isAlertExempt
                ? 'text-emerald-600 dark:text-emerald-400'
                : selectedArea.pctCumplimientoCola >= analytics.metaCumplimientoSlaPct
                ? 'text-emerald-600 dark:text-emerald-400'
                : selectedArea.pctCumplimientoCola >= 70
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {selectedArea.totalInWindow === 0 && selectedArea.evacuatedCount === 0
              ? '—'
              : `${selectedArea.pctCumplimientoCola}%`}
          </div>
          <div className="text-[10px] sm:text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate">
            {selectedArea.isAlertExempt
              ? 'Exenta de alertas SLA'
              : `Meta: ≥ ${analytics.metaCumplimientoSlaPct}%`}
          </div>
        </div>

        {/* 3. Rendimiento de Flujo / Evacuación */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span className="truncate">Rendimiento Flujo</span>
            <TrendingUp className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-cyan-600 dark:text-cyan-400">
            {selectedArea.reachedCount === 0 ? '—' : `${selectedArea.pctRendimientoFlujo}%`}
          </div>
          <div className="text-[10px] sm:text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate">
            {selectedArea.estado === 'FINALIZADO'
              ? `${selectedArea.totalInWindow}/${selectedArea.reachedCount} liberadas`
              : `${selectedArea.evacuatedCount}/${selectedArea.reachedCount} avanzadas`}
          </div>
        </div>

        {/* 4. Alertas Reales e Impacto */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400">
            <span className="truncate">Alertas Activas</span>
            <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
            {selectedArea.alertCount}
            <span className="text-[11px] sm:text-xs font-bold text-rose-500/80 ml-1">
              / {analytics.totalPlantAlertsInWindow}
            </span>
          </div>
          <div className="text-[10px] sm:text-[10.5px] font-semibold text-rose-700/80 dark:text-rose-300 truncate">
            {selectedArea.isAlertExempt
              ? '0% impacto en alertas'
              : `${selectedArea.impactoAlertasPct}% del rango`}
          </div>
        </div>

        {/* 5. Estadía Real vs Límite (ancho completo en móvil 2-col para simetría) */}
        <div className="col-span-2 lg:col-span-1 p-3 sm:p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span>Tiempo Promedio Real</span>
            <Clock className="w-3.5 h-3.5 text-purple-500 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between lg:block">
            <div className="text-xl sm:text-2xl font-black font-mono text-zinc-950 dark:text-white">
              {selectedArea.totalInWindow > 0 ? `${selectedArea.avgDiasHabiles}d` : '—'}
              {selectedArea.totalInWindow > 0 && (
                <span className="text-[11px] sm:text-xs font-bold text-zinc-500 ml-1">
                  ({selectedArea.avgHorasHabiles}h)
                </span>
              )}
            </div>
            <div className="text-[10px] sm:text-[10.5px] text-zinc-500 dark:text-zinc-400">
              Límite ≤{selectedArea.slaLimitDias}d · Máx:{' '}
              <span
                className={
                  selectedArea.maxDiasExceso > 0
                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                    : 'text-emerald-600 font-bold'
                }
              >
                +{selectedArea.maxDiasExceso}d
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos Interactivos Enlazados */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Gráfico 1: Evolución Temporal en Ventana (sin espacios muertos) */}
        <div className="lg:col-span-7 bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-3.5 sm:p-5 flex flex-col gap-3">
          {/* Header del Gráfico */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-black text-zinc-950 dark:text-white uppercase tracking-tight flex items-center gap-1.5 sm:gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="truncate">
                  Evolución {selectedArea.shortLabel} · {analytics.timeRangeLabel}
                </span>
              </h4>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                {trendSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 text-[10px] font-bold shrink-0">
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                A Tiempo ({totalOnTimeInTrend})
              </span>
              <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
                En Alerta ({totalAlertsInTrend})
              </span>
            </div>
          </div>

          {/* Inspector de Tramo Activo (pegado al header, cero huecos) */}
          {activeBucket && totalOpsInTrend > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[11px]">
              <div className="font-black text-zinc-900 dark:text-white">
                Tramo: {activeBucket.label}{' '}
                <span className="font-normal text-zinc-500">({activeBucket.subLabel})</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono font-bold text-[10.5px] sm:text-[11px]">
                <span className="text-zinc-700 dark:text-zinc-300">
                  {activeBucket.totalOps} OPs
                </span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {activeBucket.aTiempoOps} OK
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  {activeBucket.enAlertaOps} Alerta
                </span>
                <span className="text-indigo-600 dark:text-indigo-400">
                  {activeBucket.pctCumplimiento !== null
                    ? `${activeBucket.pctCumplimiento}% SLA`
                    : '—'}
                </span>
                <span className="text-zinc-500">
                  {activeBucket.metros.toLocaleString('es-CO')}m
                </span>
              </div>
            </div>
          )}

          {/* Lienzo de Barras Reales (ocupa el resto de la tarjeta de forma compacta y limpia) */}
          {totalOpsInTrend === 0 ? (
            <div className="flex-1 min-h-[210px] rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-zinc-950/40 flex flex-col items-center justify-center text-center p-4 space-y-2">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
              <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                Sin OPs registradas en {selectedArea.label} durante {analytics.timeRangeLabel}
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-md">
                Las OPs activas o en alerta de esta área tienen fecha de creación anterior a este rango.
              </p>
              {analytics.timeRange !== 'ALL' && (
                <button
                  onClick={() => onSelectTimeRange('ALL')}
                  className="mt-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black transition cursor-pointer"
                >
                  Cambiar a Histórico Completo
                </button>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between bg-white dark:bg-zinc-950/70 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 p-3 sm:p-4">
              <div className={needsHorizontalScroll ? 'overflow-x-auto pb-1' : ''}>
                <div className={needsHorizontalScroll ? 'min-w-[440px] sm:min-w-0' : 'w-full'}>
                  {/* Área con guías horizontales Y + barras sin recorte de etiquetas */}
                  <div className="relative h-56 sm:h-64 flex items-stretch gap-2">
                    {/* Escala vertical Y */}
                    <div className="flex flex-col justify-between items-end pr-1.5 pt-5 pb-1 text-[9.5px] font-mono font-bold text-zinc-400 dark:text-zinc-500 select-none shrink-0 w-7">
                      <span>{maxBucketOps}</span>
                      <span>{midScaleVal ?? ''}</span>
                      <span>0</span>
                    </div>

                    {/* Zona de barras + líneas guía */}
                    <div className="relative flex-1 flex items-end gap-1.5 sm:gap-2.5 border-b border-l border-zinc-200 dark:border-zinc-800 px-1.5 sm:px-3 pt-5 pb-0">
                      {/* Líneas horizontales guía */}
                      <div className="pointer-events-none absolute inset-x-0 top-5 bottom-0 flex flex-col justify-between">
                        <div className="border-t border-dashed border-zinc-200/80 dark:border-zinc-800/80 w-full" />
                        <div className="border-t border-dashed border-zinc-200/60 dark:border-zinc-800/60 w-full" />
                        <div className="w-full" />
                      </div>

                      {trendSeries.map(bucket => {
                        const totalHeightPct =
                          bucket.totalOps > 0
                            ? Math.max(8, Math.round((bucket.totalOps / maxBucketOps) * 100))
                            : 0;
                        const alertPartPct =
                          bucket.totalOps > 0
                            ? Math.round((bucket.enAlertaOps / bucket.totalOps) * 100)
                            : 0;
                        const okPartPct = Math.max(0, 100 - alertPartPct);
                        const isHovered = activeBucket?.key === bucket.key;

                        return (
                          <div
                            key={bucket.key}
                            onMouseEnter={() => setHoveredBucket(bucket)}
                            onClick={() => setHoveredBucket(bucket)}
                            className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group cursor-pointer min-w-[20px]"
                          >
                            {/* Etiqueta numérica sobre la barra (nunca se recorta) */}
                            <span
                              className={`text-[10px] sm:text-[10.5px] font-mono font-black leading-none mb-1.5 transition ${
                                bucket.totalOps > 0
                                  ? isHovered
                                    ? 'text-indigo-600 dark:text-indigo-400 scale-110'
                                    : 'text-zinc-700 dark:text-zinc-300'
                                  : 'text-zinc-300 dark:text-zinc-700'
                              }`}
                            >
                              {bucket.totalOps > 0 ? bucket.totalOps : '·'}
                            </span>

                            {/* Contenedor elástico de altura exacta para la barra */}
                            <div className="w-full max-w-[44px] flex-1 flex flex-col justify-end">
                              <div
                                className={`w-full rounded-t-lg overflow-hidden flex flex-col justify-end transition-all duration-300 ${
                                  isHovered
                                    ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-zinc-900'
                                    : ''
                                }`}
                                style={{ height: `${totalHeightPct}%` }}
                              >
                                {bucket.enAlertaOps > 0 && (
                                  <div
                                    className="w-full bg-rose-500 dark:bg-rose-500/90 transition-all"
                                    style={{ height: `${alertPartPct}%` }}
                                    title={`${bucket.enAlertaOps} OPs en Alerta SLA`}
                                  />
                                )}
                                {bucket.aTiempoOps > 0 && (
                                  <div
                                    className="w-full bg-emerald-500 dark:bg-emerald-500/90 transition-all"
                                    style={{ height: `${okPartPct}%` }}
                                    title={`${bucket.aTiempoOps} OPs A Tiempo`}
                                  />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Etiquetas eje X alineadas con el área de barras */}
                  <div className="flex items-start gap-2 pt-2">
                    <div className="w-7 shrink-0" />
                    <div className="flex-1 flex items-start gap-1.5 sm:gap-2.5 px-1.5 sm:px-3">
                      {trendSeries.map((bucket, idx) => {
                        const showEvery =
                          trendSeries.length > 12
                            ? idx % 2 === 0 || idx === trendSeries.length - 1
                            : true;
                        return (
                          <div key={bucket.key} className="flex-1 text-center min-w-[20px]">
                            <div
                              className={`text-[9.5px] font-mono font-bold truncate ${
                                bucket.isCurrentBucket
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-zinc-600 dark:text-zinc-400'
                              }`}
                            >
                              {showEvery ? bucket.label : ''}
                            </div>
                            <div className="text-[8.5px] text-zinc-400 dark:text-zinc-500 truncate">
                              {showEvery ? bucket.subLabel : ''}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pie compacto con datos reales del área */}
              <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 grid grid-cols-3 gap-2 text-center sm:text-left">
                <div>
                  <span className="text-[9px] font-bold uppercase text-zinc-400 block">
                    Metraje en Cola
                  </span>
                  <span className="text-[11px] font-mono font-black text-zinc-800 dark:text-zinc-200">
                    {selectedArea.metros.toLocaleString('es-CO')}m ({selectedArea.rollos} rollos)
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold uppercase text-zinc-400 block">
                    Estado en Ventana
                  </span>
                  <span
                    className={`text-[11px] font-bold ${
                      selectedArea.alertCount > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {selectedArea.isAlertExempt
                      ? 'Exenta de alertas'
                      : selectedArea.alertCount > 0
                      ? `${selectedArea.alertCount} OP(s) superan 3d`
                      : 'Sin retrasos SLA'}
                  </span>
                </div>
                <div className="truncate">
                  <span className="text-[9px] font-bold uppercase text-zinc-400 block">
                    Flujo Siguiente
                  </span>
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 truncate block">
                    {selectedArea.nextAreaLabel}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Gráfico 2: Comparativa de Rendimiento y Alertas por las 6 Áreas */}
        <div className="lg:col-span-5 bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-black text-zinc-950 dark:text-white uppercase tracking-tight">
                Rendimiento Comparativo por Área
              </h4>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Toca un área para auditarla en{' '}
                <span className="font-bold">{analytics.timeRangeLabel}</span>
              </p>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800 shrink-0">
              {analytics.totalPlantAlertsInWindow} alertas
            </span>
          </div>

          <div className="space-y-2">
            {areasComparison.map(area => {
              const isSelected = selectedArea.estado === area.estado;
              const barPct =
                area.estado === 'FINALIZADO' || area.estado === 'EVALUADO'
                  ? area.pctRendimientoFlujo
                  : area.totalInWindow > 0
                  ? area.pctCumplimientoCola
                  : area.reachedCount > 0
                  ? area.pctRendimientoFlujo
                  : 0;

              return (
                <button
                  key={area.estado}
                  type="button"
                  onClick={() =>
                    onSelectStage(
                      isSelected ? 'ALL' : (area.estado as SectorType)
                    )
                  }
                  className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50/90 border-indigo-400 dark:bg-indigo-950/40 dark:border-indigo-500 shadow-xs'
                      : 'bg-white/90 border-zinc-200 hover:border-zinc-300 dark:bg-zinc-950/70 dark:border-zinc-800 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-black text-zinc-900 dark:text-white truncate">
                      {area.label}
                    </span>
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 font-mono">
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        {area.totalInWindow} OPs
                      </span>
                      {area.alertCount > 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-black">
                          {area.alertCount} alerta{area.alertCount === 1 ? '' : 's'}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-black">
                          0 alertas
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          area.alertCount > 0 && area.pctCumplimientoCola < 50
                            ? 'bg-rose-500'
                            : area.pctRendimientoFlujo >= analytics.metaCumplimientoSlaPct
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                        }`}
                        style={{
                          width: `${Math.max(
                            area.totalInWindow > 0 || area.reachedCount > 0 ? 4 : 0,
                            Math.min(100, barPct)
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="w-11 text-right font-mono text-[10.5px] font-black text-zinc-700 dark:text-zinc-300 shrink-0">
                      {area.totalInWindow === 0 && area.reachedCount === 0
                        ? '—'
                        : `${barPct}%`}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                    <span>
                      Flujo sin alerta:{' '}
                      <strong className="text-zinc-700 dark:text-zinc-200">
                        {area.reachedCount > 0 ? `${area.pctRendimientoFlujo}%` : '—'}
                      </strong>
                    </span>
                    <span>
                      Estadía prom:{' '}
                      <strong className="text-zinc-700 dark:text-zinc-200">
                        {area.totalInWindow > 0 ? `${area.avgDiasHabiles}d` : '0d'}
                      </strong>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top OPs Críticas del Área y Ventana Seleccionada */}
      {selectedArea.topBottlenecks.length > 0 && (
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-[10.5px] sm:text-[11px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                Principales OPs en Alerta — {selectedArea.label} ({analytics.timeRangeLabel})
              </span>
            </span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
              Ordenadas por exceso de días hábiles SLA
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {selectedArea.topBottlenecks.map(op => {
              const exceso = Math.max(0, (op.diasHabiles || 0) - selectedArea.slaLimitDias);
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => onViewDetail && onViewDetail(op)}
                  className="p-3 rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black font-mono text-zinc-950 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      #{op.op}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9.5px] font-black font-mono">
                      +{exceso}d
                    </span>
                  </div>
                  <div className="text-[10.5px] font-semibold text-zinc-700 dark:text-zinc-300 truncate mt-1">
                    {op.tela}
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
                    <span>{op.diasHabiles}d hábiles</span>
                    <span className="inline-flex items-center gap-0.5 text-indigo-600 dark:text-indigo-400 font-bold">
                      Ficha <ArrowRight className="w-2.5 h-2.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
