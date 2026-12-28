import React, { useState, useMemo } from 'react';
import { 
  Target, Clock, ShieldCheck, CheckCircle2, AlertTriangle, 
  Layers, ArrowUpRight, TrendingUp, Sparkles, Filter, 
  Droplets, Microscope, Download, Eye, ExternalLink,
  ChevronRight, RefreshCw, BarChart2, Zap, Activity
} from 'lucide-react';
import { SolicitudColcha, KpiMetrics } from '../../types';
import { UsuarioSTF } from '../../services/authService';
import { SubNavTabs } from '../Navigation/SubNavTabs';
import { TabType } from '../Navigation';
import { isOpEnAlertaSla } from '../../services/slaCalculator';
import { 
  calculateCumplimientoMetrics, 
  filterSolicitudesByRange, 
  TimeRangeFilter,
  FaseCumplimientoStats
} from '../../services/cumplimientoService';
import { SectorType } from '../../types';
import { buildCumplimientoAnalytics } from '../../services/cumplimientoAnalyticsService';
import { AreaRendimientoPanel } from './AreaRendimientoPanel';

interface CumplimientoViewProps {
  solicitudes: SolicitudColcha[];
  metrics: KpiMetrics;
  currentUser?: UsuarioSTF | null;
  onNavigateTab: (tab: TabType) => void;
  onViewDetail?: (solicitud: SolicitudColcha) => void;
}

export const CumplimientoView: React.FC<CumplimientoViewProps> = ({
  solicitudes,
  metrics,
  currentUser,
  onNavigateTab,
  onViewDetail
}) => {
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('ALL');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [viewScope, setViewScope] = useState<'GLOBAL' | 'ACTIVO'>('GLOBAL');

  // Datos filtrados por ventana de tiempo (alimentan las 6 tarjetas comparativas por área)
  const rangeOps = useMemo(() => {
    return filterSolicitudesByRange(solicitudes, timeRange);
  }, [solicitudes, timeRange]);

  const areaKpis = useMemo(() => {
    return calculateCumplimientoMetrics(rangeOps);
  }, [rangeOps]);

  // Datos según área seleccionada (si se elige una tarjeta de área, los indicadores superiores y el radar evalúan esa área)
  const filteredOps = useMemo(() => {
    if (stageFilter !== 'ALL') {
      return rangeOps.filter(s => s.estado === stageFilter);
    }
    return rangeOps;
  }, [rangeOps, stageFilter]);

  const kpis = useMemo(() => {
    return calculateCumplimientoMetrics(filteredOps);
  }, [filteredOps]);

  const areaAnalytics = useMemo(() => {
    return buildCumplimientoAnalytics(solicitudes, rangeOps, timeRange, stageFilter);
  }, [solicitudes, rangeOps, timeRange, stageFilter]);

  const STAGE_META: Record<SectorType, string> = {
    PRE_SOLICITUD: '01. PRESOLICITUD ZF',
    SOLICITADO: '02. SOLICITADO',
    LAVANDERIA: '03. COLFACTORY',
    CALIDAD: '04. LABORATORIO',
    EVALUADO: '05. EVALUADO',
    FINALIZADO: '06. LIBERADOS'
  };
  const activeStageLabel = stageFilter !== 'ALL' ? (STAGE_META[stageFilter as SectorType] || stageFilter) : null;

  // Lista de OPs en riesgo activo en planta (coincide 100% con Central de Alertas SLA)
  const opsEnRiesgo = useMemo(() => {
    return filteredOps
      .filter(isOpEnAlertaSla)
      .sort((a, b) => (b.diasHabiles || 0) - (a.diasHabiles || 0));
  }, [filteredOps]);

  const inRetrasoCount = useMemo(() => {
    return solicitudes.filter(isOpEnAlertaSla).length;
  }, [solicitudes]);

  // Porcentaje según el alcance seleccionado (Global o Solo Activas en Planta)
  const displaySlaPct = viewScope === 'GLOBAL' ? kpis.pctCumplimientoSla : kpis.pctCumplimientoActivo;

  // Color de estado según porcentaje
  const getScoreColor = (pct: number) => {
    if (pct >= 85) return { text: 'text-emerald-500', stroke: '#10b981', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' };
    if (pct >= 70) return { text: 'text-amber-500', stroke: '#f59e0b', bg: 'bg-amber-500/10', border: 'border-amber-500/30' };
    return { text: 'text-rose-500', stroke: '#f43f5e', bg: 'bg-rose-500/10', border: 'border-rose-500/30' };
  };

  const slaTheme = getScoreColor(displaySlaPct);
  const calidadTheme = getScoreColor(kpis.pctCalidadAprobacion);
  const otifTheme = getScoreColor(kpis.pctOtif);

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200 select-none pb-12 relative font-sans">

      {/* 2. TOP BANNER: CENTRO DE CONTROL DE CUMPLIMIENTO Y COBERTURA */}
      <div className="bg-white dark:bg-[#0c1017] border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-[0_4px_25px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_30px_rgba(255,255,255,0.04)] space-y-6 text-zinc-950 dark:text-white transition-colors duration-200">
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/30">
                <Target className="w-4 h-4" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950 dark:text-white brand-title">
                INDICADOR DE CUMPLIMIENTO & COBERTURA
              </h2>
              <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-500/40 flex items-center gap-1.5 shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                TIEMPO REAL (SYNC 0 MS)
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
              Medición integrada de oportunidad operativa (<span className="font-semibold text-zinc-900 dark:text-zinc-200">SLA ≤ 3 días hábiles</span>), conformidad técnica textil (<span className="font-semibold text-zinc-900 dark:text-zinc-200">Aprobación de Calidad</span>) y tasa de cobertura de colchas STF GROUP.
            </p>
          </div>

          {/* Time range filters */}
          <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-[#121824] p-1.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shrink-0 self-start lg:self-center overflow-x-auto max-w-full">
            {(['7D', '15D', '30D', 'ALL'] as TimeRangeFilter[]).map((range) => {
              const labels: Record<TimeRangeFilter, string> = {
                '7D': '7 Días',
                '15D': '15 Días',
                '30D': '30 Días',
                'ALL': 'Histórico'
              };
              const isActive = timeRange === range;
              return (
                <button
                  key={range}
                  type="button"
                  onClick={() => setTimeRange(range)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-zinc-950 text-white shadow-sm dark:bg-zinc-800 dark:text-cyan-300 dark:border dark:border-cyan-500/40'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                  }`}
                >
                  {labels[range]}
                </button>
              );
            })}
          </div>
        </div>

        {/* SELECTOR DE ENFOQUE: CUMPLIMIENTO CONSOLIDADO VS CIRCUITO ACTIVO */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 text-xs">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-500" />
            <span className="font-bold text-zinc-700 dark:text-zinc-300">Enfoque de Medición SLA:</span>
          </div>
          <div className="inline-flex items-center gap-1 bg-white dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setViewScope('GLOBAL')}
              className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                viewScope === 'GLOBAL'
                  ? 'bg-cyan-500 text-black shadow-xs font-black'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              🏢 Consolidado Global ({kpis.totalOps} OPs)
            </button>
            <button
              type="button"
              onClick={() => setViewScope('ACTIVO')}
              className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                viewScope === 'ACTIVO'
                  ? 'bg-cyan-500 text-black shadow-xs font-black'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              ⚡ Circuito Activo en Planta ({kpis.totalActivas} OPs)
            </button>
            {activeStageLabel && (
              <button
                type="button"
                onClick={() => setStageFilter('ALL')}
                className="px-3 py-1 rounded-lg font-bold text-xs bg-indigo-600 text-white hover:bg-indigo-500 transition-all cursor-pointer flex items-center gap-1.5"
                title="Volver a ver el consolidado general de todas las áreas"
              >
                <span>Área: {activeStageLabel}</span>
                <span className="font-black">✕</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. HERO GRID: LOS 3 INDICADORES MAESTROS RADIALES */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* GAUGE 1: CUMPLIMIENTO OPERATIVO SLA (TIEMPOS) */}
          <div className="relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-zinc-50 to-white dark:from-[#0d121c] dark:to-[#080b12] border border-zinc-200/90 dark:border-zinc-800/90 shadow-sm flex flex-col justify-between group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-500" />
                {activeStageLabel
                  ? `CUMPLIMIENTO SLA · ${activeStageLabel}`
                  : (viewScope === 'GLOBAL' ? 'CUMPLIMIENTO GLOBAL SLA' : 'SLA EN CIRCUITO ACTIVO')}
              </span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${slaTheme.bg} ${slaTheme.text} ${slaTheme.border}`}>
                {displaySlaPct >= 85 ? 'ÓPTIMO' : displaySlaPct >= 70 ? 'PRECAUCIÓN' : 'BAJO CONTROL'}
              </span>
            </div>

            {/* Gauge radial interactivo */}
            <div className="py-4 flex flex-col items-center justify-center relative">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-zinc-200 dark:text-zinc-800/60"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={slaTheme.stroke}
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - displaySlaPct / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-3xl font-black font-mono tracking-tight ${slaTheme.text}`}>
                    {displaySlaPct}%
                  </span>
                  <span className="text-[9.5px] uppercase font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {viewScope === 'GLOBAL' ? 'Cumplidas / Liberadas' : 'A Tiempo en Planta'}
                  </span>
                </div>
              </div>
            </div>

            {/* Sub-métricas */}
            <div className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800/70 grid grid-cols-2 gap-2 text-center text-xs">
              <div className="bg-white/60 dark:bg-zinc-900/40 p-2 rounded-xl">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block font-medium">
                  {viewScope === 'GLOBAL' ? 'A Tiempo / Liberadas' : 'Activas A Tiempo (≤ 3d)'}
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                  {viewScope === 'GLOBAL' ? kpis.opsATiempo : Math.max(0, kpis.totalActivas - kpis.opsConRetraso)} OPs
                </span>
              </div>
              <div className="bg-white/60 dark:bg-zinc-900/40 p-2 rounded-xl">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block font-medium">Con Retraso (&gt; 3d)</span>
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-sm">{kpis.opsConRetraso} OPs</span>
              </div>
            </div>
            <div className="mt-2 text-center space-y-1">
              <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400 block">
                Lead Time Promedio: <strong className="font-mono text-zinc-900 dark:text-white">{kpis.leadTimePromedioDias} días</strong> (~{kpis.leadTimePromedioHoras}h hábiles)
              </span>
              {kpis.opsConRetraso > 0 ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-[10px] font-mono font-bold text-rose-600 dark:text-rose-400">
                  {kpis.opsConRetraso} OPs en retraso (-{Math.round((100 - displaySlaPct) * 10) / 10}% para 100%)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  0 retrasos · Meta al 100%
                </span>
              )}
            </div>
          </div>

          {/* GAUGE 2: CALIDAD TÉCNICA (CONFORMIDAD TEXTIL) */}
          <div className="relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-zinc-50 to-white dark:from-[#0d121c] dark:to-[#080b12] border border-zinc-200/90 dark:border-zinc-800/90 shadow-sm flex flex-col justify-between group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                ÍNDICE DE CALIDAD TÉCNICA
              </span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${calidadTheme.bg} ${calidadTheme.text} ${calidadTheme.border}`}>
                {kpis.pctCalidadAprobacion >= 95 ? 'ESTÁNDAR ALTO' : 'MONITOREAR'}
              </span>
            </div>

            {/* Gauge radial interactivo */}
            <div className="py-4 flex flex-col items-center justify-center relative">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-zinc-200 dark:text-zinc-800/60"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={calidadTheme.stroke}
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - kpis.pctCalidadAprobacion / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-3xl font-black font-mono tracking-tight ${calidadTheme.text}`}>
                    {kpis.pctCalidadAprobacion}%
                  </span>
                  <span className="text-[9.5px] uppercase font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Tasa Aprobación
                  </span>
                </div>
              </div>
            </div>

            {/* Sub-métricas */}
            <div className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800/70 grid grid-cols-3 gap-1.5 text-center text-xs">
              <div className="bg-white/60 dark:bg-zinc-900/40 p-1.5 rounded-xl">
                <span className="text-[9.5px] text-zinc-500 dark:text-zinc-400 block font-medium">Aprobado</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">{kpis.aprobados}</span>
              </div>
              <div className="bg-white/60 dark:bg-zinc-900/40 p-1.5 rounded-xl">
                <span className="text-[9.5px] text-zinc-500 dark:text-zinc-400 block font-medium">En Gama</span>
                <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400 text-xs">{kpis.aprobadosEnGama}</span>
              </div>
              <div className="bg-white/60 dark:bg-zinc-900/40 p-1.5 rounded-xl">
                <span className="text-[9.5px] text-zinc-500 dark:text-zinc-400 block font-medium">Rechazo</span>
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-xs">{kpis.rechazados}</span>
              </div>
            </div>
            <div className="mt-2 text-center">
              <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                Metraje amparado: <strong className="font-mono text-zinc-900 dark:text-white">{kpis.totalMetros.toLocaleString()} m</strong> ({kpis.totalRollos} rollos)
              </span>
            </div>
          </div>

          {/* GAUGE 3: ÍNDICE INTEGRAL OTIF (ON-TIME & IN-FULL) */}
          <div className="relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-zinc-950 via-[#061424] to-[#04101c] border border-cyan-500/40 text-white shadow-xl shadow-cyan-950/20 flex flex-col justify-between group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                ÍNDICE INTEGRAL OTIF (STF)
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-950/90 text-cyan-300 border border-cyan-500/50">
                ESTÁNDAR DORADO
              </span>
            </div>

            {/* Gauge radial interactivo */}
            <div className="py-4 flex flex-col items-center justify-center relative">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-zinc-800"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - kpis.pctOtif / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(6,182,212,0.8)]"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black font-mono tracking-tight text-cyan-300">
                    {kpis.pctOtif}%
                  </span>
                  <span className="text-[9.5px] uppercase font-bold text-cyan-200/70 mt-0.5">
                    Aprobado + Cumplido
                  </span>
                </div>
              </div>
            </div>

            {/* Explicación de impacto */}
            <div className="pt-3 border-t border-cyan-900/60 text-center space-y-1">
              <p className="text-[11px] text-zinc-300">
                <strong className="text-cyan-300 font-mono">{kpis.otifCount} colchas</strong> cumplieron la doble condición: <span className="text-emerald-400 font-semibold">calidad aprobada</span> y <span className="text-cyan-300 font-semibold">ciclo de entrega sin alertas</span>.
              </p>
              <span className="text-[9.5px] text-zinc-400 block font-mono">
                Garantía de cero retraso para talleres de corte
              </span>
            </div>
          </div>

        </div>

      </div>

      {/* 4. SECCIÓN: COBERTURA Y CUMPLIMIENTO INDIVIDUAL POR LAS 6 ÁREAS DE PRODUCCIÓN */}
      <div className="bg-white dark:bg-[#0c1017] border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-sm space-y-5 text-zinc-950 dark:text-white transition-colors duration-200">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-500" />
              COBERTURA Y CUMPLIMIENTO POR ÁREA DE PRODUCCIÓN
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Evaluación individual de cumplimiento SLA, retrasos, estadía promedio y metraje por cada área. Haz clic en cualquier área para auditarla en detalle.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
            {stageFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setStageFilter('ALL')}
                className="text-xs font-mono font-bold text-white bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded-xl transition cursor-pointer shadow-xs"
              >
                Ver Todas las Áreas (General)
              </button>
            )}
            <div className="text-xs font-mono font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-300/80 dark:border-zinc-800">
              TOTAL EN CIRCUITO: <span className="text-zinc-950 dark:text-white font-black">{areaKpis.totalOps} OPs</span>
            </div>
          </div>
        </div>

        {/* 6 Stage Cards Grid — Cumplimiento medido individualmente por área */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {([
            {
              estado: 'PRE_SOLICITUD' as SectorType,
              title: '01. PRESOLICITUD ZF',
              stats: areaKpis.fases.preSolicitud,
              accentText: 'text-cyan-700 dark:text-cyan-400',
              borderBase: 'border-cyan-500/30',
              activeRing: 'ring-2 ring-cyan-500 border-cyan-500 bg-cyan-50/40 dark:bg-cyan-950/25',
              isFinal: false
            },
            {
              estado: 'SOLICITADO' as SectorType,
              title: '02. SOLICITADO',
              stats: areaKpis.fases.solicitado,
              accentText: 'text-amber-700 dark:text-amber-400',
              borderBase: 'border-amber-500/30',
              activeRing: 'ring-2 ring-amber-500 border-amber-500 bg-amber-50/40 dark:bg-amber-950/25',
              isFinal: false
            },
            {
              estado: 'LAVANDERIA' as SectorType,
              title: '03. COLFACTORY',
              stats: areaKpis.fases.lavanderia,
              accentText: 'text-sky-700 dark:text-sky-400',
              borderBase: 'border-sky-500/30',
              activeRing: 'ring-2 ring-sky-500 border-sky-500 bg-sky-50/40 dark:bg-sky-950/25',
              isFinal: false
            },
            {
              estado: 'CALIDAD' as SectorType,
              title: '04. LABORATORIO',
              stats: areaKpis.fases.calidad,
              accentText: 'text-emerald-700 dark:text-emerald-400',
              borderBase: 'border-emerald-500/30',
              activeRing: 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/25',
              isFinal: false
            },
            {
              estado: 'EVALUADO' as SectorType,
              title: '05. EVALUADO',
              stats: areaKpis.fases.evaluado,
              accentText: 'text-purple-700 dark:text-purple-400',
              borderBase: 'border-purple-500/30',
              activeRing: 'ring-2 ring-purple-500 border-purple-500 bg-purple-50/40 dark:bg-purple-950/25',
              isFinal: false
            },
            {
              estado: 'FINALIZADO' as SectorType,
              title: '06. LIBERADOS',
              stats: areaKpis.fases.finalizado,
              accentText: 'text-emerald-400',
              borderBase: 'border-zinc-900 dark:border-zinc-700',
              activeRing: 'ring-2 ring-emerald-400 border-emerald-400',
              isFinal: true
            }
          ] as Array<{
            estado: SectorType;
            title: string;
            stats: FaseCumplimientoStats;
            accentText: string;
            borderBase: string;
            activeRing: string;
            isFinal: boolean;
          }>).map((card) => {
            const isSelected = stageFilter === card.estado;
            const st = card.stats;
            const complianceColor =
              st.pctCumplimiento >= 85
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                : st.pctCumplimiento >= 70
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30';
            const barColor =
              st.pctCumplimiento >= 85
                ? 'bg-emerald-500'
                : st.pctCumplimiento >= 70
                ? 'bg-amber-500'
                : 'bg-rose-500';

            if (card.isFinal) {
              return (
                <button
                  key={card.estado}
                  type="button"
                  onClick={() => setStageFilter(isSelected ? 'ALL' : card.estado)}
                  title="Clic para evaluar indicadores específicos de 06. LIBERADOS"
                  className={`text-left bg-zinc-950 text-white dark:bg-zinc-900 border p-3.5 rounded-2xl space-y-2.5 shadow-md transition-all cursor-pointer hover:-translate-y-0.5 ${
                    isSelected ? card.activeRing : card.borderBase
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                    <span className="text-zinc-300 truncate">{card.title}</span>
                    <span className="font-mono text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 rounded-md shrink-0">
                      {areaKpis.pctEvacuacion}% Evac.
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div className="text-2xl font-black font-mono text-emerald-400">
                      {st.count} <span className="text-[10px] font-normal text-zinc-400">OPs</span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400">{st.pct}% circ.</span>
                  </div>

                  {/* Etiqueta de OPs activas en Alerta SLA del circuito */}
                  <div className="flex items-center">
                    {areaKpis.opsConRetraso > 0 ? (
                      <span className="w-full text-center font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30">
                        {areaKpis.opsConRetraso} OPs en Alerta Global
                      </span>
                    ) : (
                      <span className="w-full text-center font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        0 en Alerta · Circuito 100%
                      </span>
                    )}
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400 transition-all duration-700" style={{ width: `${areaKpis.pctEvacuacion}%` }} />
                  </div>

                  <div className="space-y-1 pt-1.5 border-t border-zinc-800 text-[10px] text-zinc-400">
                    <div className="flex justify-between font-mono">
                      <span>Metros:</span>
                      <span className="font-bold text-white">{st.metros.toLocaleString()}m</span>
                    </div>
                    <div className="flex justify-between font-mono text-emerald-400 font-bold">
                      <span>Calidad OK:</span>
                      <span>{st.pctCalidad}%</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span>Prom. Ciclo:</span>
                      <span className="font-bold text-zinc-200">{st.leadTimeDias}d</span>
                    </div>
                  </div>
                </button>
              );
            }

            const impactoGlobalPct = areaKpis.totalOps > 0
              ? Math.round((st.retrasos / areaKpis.totalOps) * 1000) / 10
              : 0;

            return (
              <button
                key={card.estado}
                type="button"
                onClick={() => setStageFilter(isSelected ? 'ALL' : card.estado)}
                title={`Clic para evaluar cumplimiento específico de ${card.title}`}
                className={`text-left bg-zinc-50 dark:bg-zinc-900/60 border p-3.5 rounded-2xl space-y-2.5 shadow-xs transition-all cursor-pointer hover:-translate-y-0.5 ${
                  isSelected ? card.activeRing : `${card.borderBase} hover:border-zinc-400 dark:hover:border-zinc-600`
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                  <span className={`truncate ${card.accentText}`}>{card.title}</span>
                  <span
                    className={`font-mono px-1.5 py-0.5 rounded-md border shrink-0 ${complianceColor}`}
                    title="Cumplimiento SLA propio del área (OPs a tiempo / Total OPs en el área)"
                  >
                    {st.pctCumplimiento}% SLA
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div className={`text-2xl font-black font-mono ${card.accentText}`}>
                    {st.count} <span className="text-[10px] font-normal text-zinc-500">OPs</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">{st.pct}% circ.</span>
                </div>

                {/* Etiqueta exacta de OPs en Alerta SLA en esta área (sincronizada 1:1 con Central de Alertas) */}
                <div className="flex items-center">
                  {card.estado === 'EVALUADO' ? (
                    <span
                      className="w-full text-center font-mono text-[9.5px] font-extrabold px-2 py-0.5 rounded-md bg-purple-500/12 text-purple-700 dark:text-purple-300 border border-purple-500/30"
                      title="Las OPs en EVALUADO Y ENVIADO están exentas del módulo oficial de Alertas SLA"
                    >
                      0 OPs en Alerta · Exenta
                    </span>
                  ) : st.retrasos > 0 ? (
                    <span
                      className="w-full text-center font-mono text-[9.5px] font-extrabold px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/30"
                      title={`Cantidad real de OPs de ${card.title} presentes actualmente en la Central de Alertas SLA`}
                    >
                      {st.retrasos} {st.retrasos === 1 ? 'OP en Alerta' : 'OPs en Alerta'}
                    </span>
                  ) : (
                    <span className="w-full text-center font-mono text-[9.5px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      0 en Alerta · Área al 100%
                    </span>
                  )}
                </div>

                <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div className={`h-full rounded-full ${barColor} transition-all duration-700`} style={{ width: `${st.pctCumplimiento}%` }} />
                </div>

                <div className="space-y-1 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/70 text-[10px] text-zinc-500 dark:text-zinc-400">
                  <div className="flex justify-between font-mono">
                    <span>A tiempo (≤3d):</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{st.aTiempo}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span>Retrasos (&gt;3d):</span>
                    <span className={`font-bold ${st.retrasos > 0 ? 'text-rose-500' : 'text-zinc-700 dark:text-zinc-300'}`}>
                      {st.retrasos}
                    </span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span>Prom. días:</span>
                    <span className="font-bold text-zinc-700 dark:text-zinc-300">{st.leadTimeDias}d</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span>Metros:</span>
                    <span className="font-bold text-zinc-700 dark:text-zinc-300">{st.metros.toLocaleString()}m</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

      </div>

      {/* 4B. SECCIÓN AUTOMATIZADA: RENDIMIENTO & GRÁFICOS REALES ENLAZADOS AL ÁREA Y VENTANA */}
      <AreaRendimientoPanel
        analytics={areaAnalytics}
        onSelectStage={setStageFilter}
        onSelectTimeRange={setTimeRange}
        onViewDetail={onViewDetail}
      />

      {/* 5. SECCIÓN: RADAR DE ACCIÓN INMEDIATA - OPS CON RETRASO EN RIESGO */}
      <div className="bg-white dark:bg-[#0c1017] border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-sm space-y-4 text-zinc-950 dark:text-white transition-colors duration-200">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 text-rose-500 animate-pulse" />
              RADAR DE OPs EN RIESGO (SUPERAN SLA MÁXIMO 3 DÍAS EN PLANTA)
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Lotes activos en planta que impactan negativamente el indicador de cumplimiento. Requieren agilización prioritaria.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40 self-start sm:self-auto">
            {opsEnRiesgo.length} OPs EN ALERTA ACTIVA
          </span>
        </div>

        {opsEnRiesgo.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">¡Cero Retrasos en este Periodo!</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Todas las colchas activas están operando dentro de los límites estándar de SLA.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="max-h-[460px] overflow-y-auto overflow-x-auto custom-scroll rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-zinc-50 dark:bg-zinc-950 shadow-2xs">
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400 font-mono">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">OP / REF</th>
                    <th className="py-2.5 px-3">TELA / COLOR</th>
                    <th className="py-2.5 px-3">ESTADO ACTUAL</th>
                    <th className="py-2.5 px-3">TIEMPO HÁBIL</th>
                    <th className="py-2.5 px-3">EXCESO SLA</th>
                    <th className="py-2.5 px-3 text-right">ACCIÓN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-medium">
                  {opsEnRiesgo.map((opItem, idx) => {
                    const exceso = Math.max(0, (opItem.diasHabiles || 0) - 3);
                    return (
                      <tr key={opItem.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                        <td className="py-2.5 px-3 font-mono text-[10px] text-zinc-400">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-bold text-zinc-900 dark:text-white block">#{opItem.op}</span>
                          <span className="text-[10px] text-zinc-500 font-mono">{opItem.referencia || 'SIN REF'}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-zinc-800 dark:text-zinc-200 block">{opItem.tela}</span>
                          <span className="text-[10px] text-zinc-500">{opItem.color || 'ESTÁNDAR'}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300/80 dark:border-zinc-700">
                            {opItem.estado}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-zinc-700 dark:text-zinc-300">
                          {opItem.diasHabiles} días hábiles
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-600 dark:text-rose-400">
                          +{exceso} días de exceso
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {onViewDetail && (
                            <button
                              type="button"
                              onClick={() => onViewDetail(opItem)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Ver Ficha</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex items-center justify-between px-1">
              <span>Mostrando todas las <strong className="text-zinc-900 dark:text-white">{opsEnRiesgo.length} OPs reales</strong> en alerta SLA {activeStageLabel ? `para ${activeStageLabel}` : 'del circuito'}</span>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
