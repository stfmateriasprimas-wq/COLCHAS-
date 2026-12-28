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

  const maxBucketOps = Math.max(
    1,
    ...trendSeries.map(b => b.totalOps)
  );
  const totalOpsInTrend = trendSeries.reduce((acc, b) => acc + b.totalOps, 0);
  const totalAlertsInTrend = trendSeries.reduce((acc, b) => acc + b.enAlertaOps, 0);
  const totalOnTimeInTrend = trendSeries.reduce((acc, b) => acc + b.aTiempoOps, 0);

  const activeBucket =
    hoveredBucket ||
    [...trendSeries].reverse().find(b => b.totalOps > 0) ||
    trendSeries[trendSeries.length - 1] ||
    null;

  const isGlobal = selectedArea.estado === 'ALL';

  return (
    <div className="bg-white dark:bg-[#0c1017] rounded-[24px] p-5 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-5">
      {/* Header Automatizado Enlazado a Área + Ventana */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800/80 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800">
              <Activity className="w-3.5 h-3.5" />
              Rendimiento Automatizado · Datos Reales
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusStyles.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyles.dot}`} />
              Estado: {selectedArea.statusLevel}
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700">
              Ventana: {analytics.timeRangeLabel}
            </span>
          </div>

          <h3 className="text-sm sm:text-base font-black text-zinc-950 dark:text-white tracking-tight flex flex-wrap items-center gap-2 pt-0.5">
            <span>EVALUACIÓN DE RENDIMIENTO:</span>
            <span className="text-indigo-600 dark:text-indigo-400">
              {selectedArea.label}
            </span>
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Cálculo automático enlazado al listado oficial de alertas activas (SLA &gt;{' '}
            {selectedArea.slaLimitDias} días hábiles) y flujo real hacia{' '}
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
              Ver Histórico Completo ({analytics.totalHistoricalAlerts} alertas)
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* 1. OPs en Área */}
        <div className="p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span>OPs en Área ({analytics.timeRange === 'ALL' ? 'Hist.' : analytics.timeRange})</span>
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <div className="text-2xl font-black font-mono text-zinc-950 dark:text-white">
            {selectedArea.totalInWindow}
            <span className="text-xs font-bold text-zinc-500 ml-1">OPs</span>
          </div>
          <div className="text-[10.5px] font-medium text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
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
        <div className="p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span>Cumplimiento SLA Cola</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div
            className={`text-2xl font-black font-mono ${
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
          <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
            {selectedArea.isAlertExempt
              ? 'Etapa exenta de alertas SLA'
              : `Meta configurada: ≥ ${analytics.metaCumplimientoSlaPct}%`}
          </div>
        </div>

        {/* 3. Rendimiento de Flujo / Evacuación */}
        <div className="p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span>Rendimiento de Flujo</span>
            <TrendingUp className="w-3.5 h-3.5 text-cyan-500" />
          </div>
          <div className="text-2xl font-black font-mono text-cyan-600 dark:text-cyan-400">
            {selectedArea.reachedCount === 0 ? '—' : `${selectedArea.pctRendimientoFlujo}%`}
          </div>
          <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate">
            {selectedArea.estado === 'FINALIZADO'
              ? `${selectedArea.totalInWindow} de ${selectedArea.reachedCount} OPs liberadas`
              : `${selectedArea.evacuatedCount} OPs avanzadas de ${selectedArea.reachedCount}`}
          </div>
        </div>

        {/* 4. Alertas Reales e Impacto */}
        <div className="p-3.5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400">
            <span>Alertas Activas SLA</span>
            <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
            {selectedArea.alertCount}
            <span className="text-xs font-bold text-rose-500/80 ml-1">
              / {analytics.totalPlantAlertsInWindow}
            </span>
          </div>
          <div className="text-[10.5px] font-semibold text-rose-700/80 dark:text-rose-300">
            {selectedArea.isAlertExempt
              ? '0% impacto en Central de Alertas'
              : `${selectedArea.impactoAlertasPct}% de las alertas del rango`}
          </div>
        </div>

        {/* 5. Estadía Real vs Límite */}
        <div className="p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
            <span>Tiempo Promedio Real</span>
            <Clock className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <div className="text-2xl font-black font-mono text-zinc-950 dark:text-white">
            {selectedArea.totalInWindow > 0 ? `${selectedArea.avgDiasHabiles}d` : '—'}
            {selectedArea.totalInWindow > 0 && (
              <span className="text-xs font-bold text-zinc-500 ml-1">
                ({selectedArea.avgHorasHabiles}h)
              </span>
            )}
          </div>
          <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
            Límite: ≤{selectedArea.slaLimitDias}d · Exceso máx:{' '}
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

      {/* Gráficos Interactivos Enlazados */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Gráfico 1: Evolución Temporal en Ventana (7D / 15D / 30D / Histórico) */}
        <div className="lg:col-span-7 bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h4 className="text-xs sm:text-sm font-black text-zinc-950 dark:text-white uppercase tracking-tight flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-500" />
                <span>
                  Evolución {selectedArea.shortLabel} · {analytics.timeRangeLabel}
                </span>
              </h4>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                {trendSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 text-[10px] font-bold">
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

          {/* Inspector de Barra Activa */}
          {activeBucket && totalOpsInTrend > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[11px]">
              <div className="font-black text-zinc-900 dark:text-white">
                Tramo: {activeBucket.label}{' '}
                <span className="font-normal text-zinc-500">({activeBucket.subLabel})</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono font-bold">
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

          {/* Área de Barras Reales */}
          {totalOpsInTrend === 0 ? (
            <div className="h-52 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 flex flex-col items-center justify-center text-center p-4 space-y-2">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
              <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                Sin OPs registradas en {selectedArea.label} durante {analytics.timeRangeLabel}
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-md">
                Todas las OPs actualmente activas o en alerta de esta área tienen fecha de creación anterior a esta ventana.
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
            <div className="pt-2">
              <div className="h-52 flex items-end gap-1.5 sm:gap-2 px-1 border-b border-zinc-200 dark:border-zinc-800 pb-2">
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
                      className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer min-w-[16px]"
                    >
                      {/* Valor total encima de la barra */}
                      <div
                        className={`text-[10px] font-mono font-black mb-1 transition ${
                          bucket.totalOps > 0
                            ? isHovered
                              ? 'text-indigo-600 dark:text-indigo-400 scale-110'
                              : 'text-zinc-600 dark:text-zinc-400'
                            : 'text-zinc-300 dark:text-zinc-700'
                        }`}
                      >
                        {bucket.totalOps > 0 ? bucket.totalOps : '·'}
                      </div>

                      {/* Columna apilada (Alerta arriba en rojo + A Tiempo abajo en verde) */}
                      <div
                        className={`w-full max-w-[38px] rounded-t-lg overflow-hidden flex flex-col justify-end transition-all duration-300 ${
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
                  );
                })}
              </div>

              {/* Etiquetas eje X */}
              <div className="flex items-start gap-1.5 sm:gap-2 px-1 pt-2">
                {trendSeries.map((bucket, idx) => {
                  const showEvery =
                    trendSeries.length > 12 ? idx % 2 === 0 || idx === trendSeries.length - 1 : true;
                  return (
                    <div key={bucket.key} className="flex-1 text-center min-w-[16px]">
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
          )}
        </div>

        {/* Gráfico 2: Comparativa de Rendimiento y Alertas por las 6 Áreas */}
        <div className="lg:col-span-5 bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-xs sm:text-sm font-black text-zinc-950 dark:text-white uppercase tracking-tight">
                Rendimiento Comparativo por Área
              </h4>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Haz clic en una barra para auditar esa área en{' '}
                <span className="font-bold">{analytics.timeRangeLabel}</span>
              </p>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800">
              {analytics.totalPlantAlertsInWindow} alertas
            </span>
          </div>

          <div className="space-y-2.5">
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
                    <div className="flex items-center gap-2 shrink-0 font-mono">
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
                          width: `${Math.max(area.totalInWindow > 0 || area.reachedCount > 0 ? 4 : 0, Math.min(100, barPct))}%`,
                        }}
                      />
                    </div>
                    <span className="w-12 text-right font-mono text-[10.5px] font-black text-zinc-700 dark:text-zinc-300">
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
        <div className="pt-1 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Principales OPs con Alerta de Retraso en {selectedArea.label} ({analytics.timeRangeLabel})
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
