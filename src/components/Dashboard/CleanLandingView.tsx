import React from 'react';
import { 
  PlusCircle, ClipboardList, BarChart3, Zap, 
  Clock, Send, Droplets, Microscope, CheckCircle2, ChevronRight, Activity, ShieldCheck, ClipboardCheck, Target, FileText 
} from 'lucide-react';
import { TabType } from '../Navigation';
import { KpiMetrics, SectorType, SolicitudColcha } from '../../types';
import { UsuarioSTF, isLavanderiaUser, isSoporteUser, isAdminUser, canViewEvaluadoSection } from '../../services/authService';

interface CleanLandingViewProps {
  metrics: KpiMetrics;
  solicitudes: SolicitudColcha[];
  currentUser?: UsuarioSTF | null;
  onNavigate: (tab: TabType) => void;
  onSelectArea: (areaKey: SectorType | 'TOTAL' | 'EN_PROCESO') => void;
  onOpenKpiReport?: () => void;
}

export const CleanLandingView: React.FC<CleanLandingViewProps> = ({
  metrics,
  solicitudes,
  currentUser,
  onNavigate,
  onSelectArea,
  onOpenKpiReport
}) => {
  const isLavanderia = isLavanderiaUser(currentUser);
  const showEvaluado = canViewEvaluadoSection(currentUser);

  // Real-time delay calculations
  const delaysPreSol = solicitudes.filter(s => s.estado === 'PRE_SOLICITUD' && s.tieneRetraso).length;
  const delaysSol = solicitudes.filter(s => s.estado === 'SOLICITADO' && s.tieneRetraso).length;
  const delaysLav = solicitudes.filter(s => s.estado === 'LAVANDERIA' && s.tieneRetraso).length;
  const delaysCal = solicitudes.filter(s => s.estado === 'CALIDAD' && s.tieneRetraso).length;
  const delaysEval = solicitudes.filter(s => s.estado === 'EVALUADO' && s.tieneRetraso).length;

  const totalBase = Math.max(metrics.totalHistorico, 1);
  const activeBase = Math.max(metrics.totalEnProceso, 1);
  const pct = (val: number, base: number) => Math.min(100, Math.max(val > 0 ? 4 : 0, Math.round((val / base) * 100)));

  const kpiCards: Array<{
    key: SectorType | 'TOTAL' | 'EN_PROCESO';
    label: string;
    subtitle: string;
    value: number;
    sharePct: number;
    tooltip: string;
    delays?: number;
    badgeText?: string;
    liveDot?: boolean;
    icon: React.ReactNode;
    accentTop: string;
    auraBg: string;
    labelColor: string;
    subtitleColor: string;
    iconBox: string;
    barGradient: string;
    borderHover: string;
    badgeStyle: string;
    cardTint?: string;
  }> = [
    {
      key: 'TOTAL',
      label: 'TOTAL',
      subtitle: 'HISTÓRICO',
      value: metrics.totalHistorico,
      sharePct: 100,
      tooltip: 'Clic para ver todas las OPs',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
      accentTop: 'from-slate-400 via-indigo-400 to-slate-300',
      auraBg: 'bg-indigo-400/25',
      labelColor: 'text-slate-600 dark:text-slate-300',
      subtitleColor: 'text-slate-500 dark:text-slate-400',
      iconBox: 'bg-slate-100/90 text-slate-700 border-slate-200/90 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700',
      barGradient: 'from-slate-500 to-indigo-500',
      borderHover: 'hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:shadow-[0_12px_28px_-10px_rgba(99,102,241,0.22)]',
      badgeStyle: 'bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
    },
    {
      key: 'EN_PROCESO',
      label: 'EN PROCESO',
      subtitle: 'FLUJO ACTIVO',
      value: metrics.totalEnProceso,
      sharePct: pct(metrics.totalEnProceso, totalBase),
      tooltip: 'Clic para ver OPs en proceso',
      liveDot: true,
      icon: <Zap className="w-3.5 h-3.5" />,
      accentTop: 'from-amber-400 via-orange-400 to-amber-300',
      auraBg: 'bg-amber-400/30',
      labelColor: 'text-amber-700 dark:text-amber-400',
      subtitleColor: 'text-amber-600 dark:text-amber-400',
      iconBox: 'bg-amber-50/90 text-amber-600 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/70',
      barGradient: 'from-amber-400 to-orange-500',
      borderHover: 'hover:border-amber-400/80 dark:hover:border-amber-400/70 hover:shadow-[0_12px_28px_-10px_rgba(245,158,11,0.28)]',
      badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
    },
    {
      key: 'PRE_SOLICITUD',
      label: 'PRE-SOLICITUD',
      subtitle: 'ZONA FRANCA',
      value: metrics.preSolicitud,
      sharePct: pct(metrics.preSolicitud, activeBase),
      tooltip: 'Clic para ver OPs en Pre-Solicitud',
      delays: delaysPreSol,
      badgeText: 'ZF ATELIER',
      icon: <Clock className="w-3.5 h-3.5" />,
      accentTop: 'from-cyan-400 via-sky-400 to-cyan-300',
      auraBg: 'bg-cyan-400/30',
      labelColor: 'text-cyan-700 dark:text-cyan-400',
      subtitleColor: 'text-slate-500 dark:text-slate-400',
      iconBox: 'bg-cyan-50/90 text-cyan-600 border-cyan-200/80 dark:bg-cyan-950/60 dark:text-cyan-400 dark:border-cyan-800/70',
      barGradient: 'from-cyan-400 to-sky-500',
      borderHover: 'hover:border-cyan-400/80 dark:hover:border-cyan-400/70 hover:shadow-[0_12px_28px_-10px_rgba(6,182,212,0.26)]',
      badgeStyle: 'bg-cyan-50/90 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800'
    },
    {
      key: 'SOLICITADO',
      label: 'SOLICITADOS',
      subtitle: 'POR DESPACHAR',
      value: metrics.solicitados,
      sharePct: pct(metrics.solicitados, activeBase),
      tooltip: 'Clic para ver OPs Solicitadas',
      delays: delaysSol,
      badgeText: 'DESPACHO',
      icon: <Send className="w-3.5 h-3.5" />,
      accentTop: 'from-orange-400 via-amber-400 to-yellow-300',
      auraBg: 'bg-orange-400/25',
      labelColor: 'text-orange-600 dark:text-amber-400',
      subtitleColor: 'text-slate-500 dark:text-slate-400',
      iconBox: 'bg-orange-50/90 text-orange-600 border-orange-200/80 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/70',
      barGradient: 'from-orange-400 to-amber-500',
      borderHover: 'hover:border-orange-400/80 dark:hover:border-amber-400/70 hover:shadow-[0_12px_28px_-10px_rgba(249,115,22,0.26)]',
      badgeStyle: 'bg-orange-50/90 text-orange-700 border-orange-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
    },
    {
      key: 'LAVANDERIA',
      label: 'LAVANDERÍA',
      subtitle: 'EN LAVADO',
      value: metrics.lavanderia,
      sharePct: pct(metrics.lavanderia, activeBase),
      tooltip: 'Clic para ver OPs en Lavandería',
      delays: delaysLav,
      badgeText: 'PLANTA',
      icon: <Droplets className="w-3.5 h-3.5" />,
      accentTop: 'from-sky-400 via-blue-500 to-sky-300',
      auraBg: 'bg-sky-400/30',
      labelColor: 'text-sky-700 dark:text-sky-400',
      subtitleColor: 'text-slate-500 dark:text-slate-400',
      iconBox: 'bg-sky-50/90 text-sky-600 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-400 dark:border-sky-800/70',
      barGradient: 'from-sky-400 to-blue-500',
      borderHover: 'hover:border-sky-400/80 dark:hover:border-sky-400/70 hover:shadow-[0_12px_28px_-10px_rgba(14,165,233,0.26)]',
      badgeStyle: 'bg-sky-50/90 text-sky-700 border-sky-200/80 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800'
    },
    {
      key: 'CALIDAD',
      label: 'CALIDAD',
      subtitle: 'EN AUDITORÍA',
      value: metrics.calidad,
      sharePct: pct(metrics.calidad, activeBase),
      tooltip: 'Clic para ver OPs en Calidad',
      delays: delaysCal,
      badgeText: 'LAB STF',
      icon: <Microscope className="w-3.5 h-3.5" />,
      accentTop: 'from-violet-500 via-purple-500 to-fuchsia-400',
      auraBg: 'bg-purple-400/25',
      labelColor: 'text-purple-700 dark:text-purple-400',
      subtitleColor: 'text-slate-500 dark:text-slate-400',
      iconBox: 'bg-purple-50/90 text-purple-600 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-400 dark:border-purple-800/70',
      barGradient: 'from-violet-500 to-purple-500',
      borderHover: 'hover:border-purple-400/80 dark:hover:border-purple-400/70 hover:shadow-[0_12px_28px_-10px_rgba(168,85,247,0.26)]',
      badgeStyle: 'bg-purple-50/90 text-purple-700 border-purple-200/80 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800'
    },
    ...(showEvaluado
      ? [
          {
            key: 'EVALUADO' as const,
            label: 'EVALUADO',
            subtitle: 'ESPERA FACTORY',
            value: metrics.evaluado || 0,
            sharePct: pct(metrics.evaluado || 0, activeBase),
            tooltip: 'Clic para ver OPs Evaluadas (Espera Colfactory)',
            delays: delaysEval,
            badgeText: 'FACTORY',
            icon: <ClipboardCheck className="w-3.5 h-3.5" />,
            accentTop: 'from-teal-400 via-emerald-400 to-cyan-300',
            auraBg: 'bg-teal-400/25',
            labelColor: 'text-teal-700 dark:text-teal-400',
            subtitleColor: 'text-slate-500 dark:text-slate-400',
            iconBox: 'bg-teal-50/90 text-teal-600 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-400 dark:border-teal-800/70',
            barGradient: 'from-teal-400 to-emerald-500',
            borderHover: 'hover:border-teal-400/80 dark:hover:border-teal-400/70 hover:shadow-[0_12px_28px_-10px_rgba(20,184,166,0.26)]',
            badgeStyle: 'bg-teal-50/90 text-teal-700 border-teal-200/80 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800'
          }
        ]
      : []),
    {
      key: 'FINALIZADO',
      label: 'FINALIZADOS',
      subtitle: 'CONFORME',
      value: metrics.finalizados,
      sharePct: pct(metrics.finalizados, totalBase),
      tooltip: 'Clic para ver OPs Finalizadas',
      badgeText: 'LIBERADAS',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      accentTop: 'from-emerald-400 via-teal-400 to-emerald-500',
      auraBg: 'bg-emerald-400/30',
      labelColor: 'text-emerald-700 dark:text-emerald-400',
      subtitleColor: 'text-emerald-600 dark:text-emerald-400',
      iconBox: 'bg-emerald-50/95 text-emerald-600 border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/70',
      barGradient: 'from-emerald-400 to-teal-500',
      borderHover: 'hover:border-emerald-400 dark:hover:border-emerald-400 hover:shadow-[0_12px_28px_-10px_rgba(16,185,129,0.28)]',
      badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
      cardTint: 'border-emerald-200/90 bg-gradient-to-b from-white via-emerald-50/25 to-emerald-50/45 dark:from-[#0c1412] dark:via-[#0c1017] dark:to-[#0a0f0e] dark:border-emerald-500/40'
    }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 select-none pb-8">
      
      {/* 1. CENTRAL ACTION CARD (MAIN BUTTONS) */}
      <div className="flex justify-center pt-1 sm:pt-2">
        <div className="w-full max-w-[440px] bg-white border border-zinc-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.08)] space-y-2.5 sm:space-y-3.5 transition-colors text-zinc-950 dark:bg-[#0c1017] dark:border-zinc-800 dark:text-white dark:shadow-[0_4px_25px_rgba(255,255,255,0.06)]">
          
          {/* BUTTON 1: + NUEVA SOLICITUD (OCULTO PARA PERFILES DE LAVANDERÍA) */}
          {!isLavanderia && (
            <button
              type="button"
              onClick={() => onNavigate('nueva-solicitud')}
              className="w-full bg-zinc-950 text-white hover:bg-zinc-800 active:scale-[0.99] py-3 sm:py-3.5 px-4 sm:px-6 rounded-2xl font-black uppercase text-xs sm:text-sm tracking-wider transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer shadow-md dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <PlusCircle className="w-4 h-4 sm:w-5 sm:h-5 text-current" />
              <span>NUEVA SOLICITUD</span>
            </button>
          )}

          {/* BUTTON 2: BANDEJA DE SOLICITUDES */}
          <button
            type="button"
            onClick={() => onNavigate('solicitudes')}
            className="w-full bg-zinc-100 hover:bg-zinc-200/80 text-zinc-900 border border-zinc-300/80 py-3 sm:py-3.5 px-4 sm:px-6 rounded-2xl font-black uppercase text-xs sm:text-sm tracking-wider transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer shadow-sm dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-white dark:border-zinc-700"
          >
            <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-700 dark:text-zinc-300" />
            <span>BANDEJA DE SOLICITUDES</span>
          </button>

          {/* BUTTON 3: EXCLUSIVO ADMINISTRADOR - REPORTE DE KPI GERENCIAL (PDF) */}
          {isAdminUser(currentUser) && onOpenKpiReport && (
            <button
              type="button"
              onClick={onOpenKpiReport}
              className="w-full bg-gradient-to-r from-blue-700 via-indigo-600 to-emerald-600 hover:from-blue-600 hover:to-emerald-500 text-white border border-indigo-400/50 py-3 sm:py-3.5 px-4 sm:px-6 rounded-2xl font-black uppercase text-xs sm:text-sm tracking-wider transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 active:scale-[0.99] group"
              title="Generar y Exportar Reporte Ejecutivo de KPIs en PDF / Excel (Exclusivo Administrador)"
            >
              <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-200 group-hover:scale-110 transition-transform" />
              <span>REPORTE DE KPI (PDF / EXCEL)</span>
            </button>
          )}

          {/* BUTTON 3: EXCLUSIVO SOPORTE TÉCNICO - AUDITORÍA & HISTORIAL */}
          {isSoporteUser(currentUser) && (
            <button
              type="button"
              onClick={() => onNavigate('soporte-auditoria')}
              className="w-full bg-gradient-to-r from-[#021f33] via-[#053d61] to-[#021f33] hover:from-[#032d4a] hover:to-[#032d4a] text-cyan-300 border-2 border-cyan-400 py-3 sm:py-3.5 px-4 sm:px-6 rounded-2xl font-black uppercase text-xs sm:text-sm tracking-wider transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer shadow-[0_0_20px_rgba(6,182,212,0.35)] hover:shadow-[0_0_30px_rgba(6,182,212,0.6)] active:scale-[0.99] group"
            >
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400 animate-pulse" />
              <span>AUDITORÍA & HISTORIAL (EXCLUSIVO)</span>
            </button>
          )}

        </div>
      </div>

      {/* 2. ROW OF KPI CARDS IN REAL TIME (GLASS BENTO TECH · MODO CLARO FUTURISTA) */}
      <div className={`grid grid-cols-2 sm:grid-cols-4 ${showEvaluado ? 'lg:grid-cols-8' : 'lg:grid-cols-7'} gap-2.5 sm:gap-3`}>
        {kpiCards.map((card) => {
          const hasDelays = Boolean(card.delays && card.delays > 0);
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onSelectArea(card.key)}
              title={card.tooltip}
              className={`relative overflow-hidden text-left rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between cursor-pointer group transition-all duration-300 ease-out hover:-translate-y-1 active:scale-[0.985] shadow-[0_2px_12px_rgba(15,23,42,0.045),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)] border ${
                card.cardTint
                  ? card.cardTint
                  : 'bg-gradient-to-b from-white via-white to-slate-50/90 border-slate-200/85 dark:from-[#0f141f] dark:via-[#0c1017] dark:to-[#090d14] dark:border-zinc-800/90'
              } ${card.borderHover}`}
            >
              {/* Barra luminosa superior */}
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r ${card.accentTop} opacity-75 group-hover:opacity-100 transition-opacity duration-300`}
              />

              {/* Halo radial suave en esquina superior derecha */}
              <div
                className={`pointer-events-none absolute -top-9 -right-9 w-24 h-24 rounded-full blur-2xl ${card.auraBg} opacity-45 group-hover:opacity-80 group-hover:scale-110 transition-all duration-500`}
              />

              {/* Cabecera: Etiqueta + Cápsula de ícono */}
              <div className="relative z-10 flex items-center justify-between gap-1.5 w-full">
                <span
                  style={{ fontFamily: 'var(--font-sans)' }}
                  className={`text-[10px] font-extrabold uppercase tracking-[0.07em] leading-tight truncate ${card.labelColor}`}
                >
                  {card.label}
                </span>
                <span
                  className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs transition-transform duration-300 group-hover:scale-110 ${card.iconBox}`}
                >
                  {card.icon}
                </span>
              </div>

              {/* Cuerpo: Cifra protagonista + Píldora de estado / alerta SLA */}
              <div className="relative z-10 mt-3.5 flex items-end justify-between gap-1.5 w-full">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span
                    style={{ fontFamily: 'var(--font-sans)' }}
                    className="text-[26px] xl:text-[29px] leading-none font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white"
                  >
                    {card.value}
                  </span>
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    OP
                  </span>
                </div>

                {hasDelays ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-50/95 text-rose-600 border border-rose-200/90 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800/80 text-[8.5px] font-extrabold tabular-nums shrink-0 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                    <span>{card.delays} &gt;3D</span>
                  </span>
                ) : card.badgeText ? (
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded-full border text-[8.5px] font-bold uppercase tracking-wider shrink-0 ${card.badgeStyle}`}
                  >
                    {card.badgeText}
                  </span>
                ) : null}
              </div>

              {/* Pie: Micro-barra de telemetría + Subtítulo y porcentaje */}
              <div className="relative z-10 mt-3 pt-2.5 border-t border-slate-100/90 dark:border-zinc-800/70 w-full space-y-1.5">
                <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-zinc-800/90 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${card.barGradient} transition-all duration-700 ease-out`}
                    style={{ width: `${card.sharePct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`inline-flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-[0.06em] truncate ${card.subtitleColor}`}
                  >
                    {card.liveDot && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                    )}
                    <span className="truncate">{card.subtitle}</span>
                  </span>
                  <span className="text-[8.5px] font-bold tabular-nums text-slate-400 dark:text-zinc-500 shrink-0">
                    {card.sharePct}%
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. SECTION: RENDIMIENTO Y TIEMPOS DE PROCESO POR ÁREA (TELEMETRÍA EN VIVO) */}
      <div className="bg-white border border-zinc-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-[0_10px_30px_rgba(0,0,0,0.07)] text-zinc-950 space-y-4 sm:space-y-6 dark:bg-[#0c1017] dark:border-zinc-800 dark:text-white dark:shadow-[0_4px_25px_rgba(255,255,255,0.06)]">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 bg-zinc-100 text-zinc-900 rounded-2xl dark:bg-zinc-900 dark:text-white">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-zinc-950 dark:text-white">
                RENDIMIENTO Y TIEMPOS DE PROCESO POR ÁREA
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Monitoreo de cumplimiento de SLA y tasa de aprobación de muestras por etapa
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse-subtle"></span>
            <span>TELEMETRÍA EN VIVO</span>
          </div>
        </div>

        {/* 4 Area Telemetry Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Pre-Solicitud */}
          <div className="bg-zinc-50/70 border border-zinc-200/80 rounded-2xl p-4 space-y-3 text-zinc-950 shadow-sm dark:bg-zinc-900/80 dark:border-zinc-800 dark:text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-cyan-100 text-cyan-800 dark:bg-cyan-950/80 dark:text-cyan-300">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-zinc-950 dark:text-white block">Pre-Solicitud</span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono block">ZF / ATELIER</span>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold bg-zinc-200/80 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 px-2 py-0.5 rounded">
                SLA 48h
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-zinc-500 dark:text-zinc-400 uppercase text-[10px]">RENDIMIENTO</span>
                <span className="text-zinc-950 dark:text-white font-mono">92.8%</span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-950 rounded-full h-1.5 overflow-hidden">
                <div className="bg-cyan-500 h-full rounded-full" style={{ width: '92.8%' }}></div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono font-bold pt-1 border-t border-zinc-200 dark:border-zinc-800">
              <span className="text-emerald-600 dark:text-emerald-400">APR: 99.5%</span>
              <span className="text-rose-600 dark:text-rose-400">RECH: 0.5%</span>
            </div>
          </div>

          {/* Card 2: Solicitados */}
          <div className="bg-zinc-50/70 border border-zinc-200/80 rounded-2xl p-4 space-y-3 text-zinc-950 shadow-sm dark:bg-zinc-900/80 dark:border-zinc-800 dark:text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                  <Send className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-zinc-950 dark:text-white block">Solicitados</span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono block">DESPACHO</span>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold bg-zinc-200/80 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 px-2 py-0.5 rounded">
                SLA 72h
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-zinc-500 dark:text-zinc-400 uppercase text-[10px]">RENDIMIENTO</span>
                <span className="text-zinc-950 dark:text-white font-mono">88.4%</span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-950 rounded-full h-1.5 overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: '88.4%' }}></div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono font-bold pt-1 border-t border-zinc-200 dark:border-zinc-800">
              <span className="text-emerald-600 dark:text-emerald-400">APR: 98.2%</span>
              <span className="text-rose-600 dark:text-rose-400">RECH: 1.8%</span>
            </div>
          </div>

          {/* Card 3: Lavandería */}
          <div className="bg-zinc-50/70 border border-zinc-200/80 rounded-2xl p-4 space-y-3 text-zinc-950 shadow-sm dark:bg-zinc-900/80 dark:border-zinc-800 dark:text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300">
                  <Droplets className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-zinc-950 dark:text-white block">Lavandería</span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono block">PLANTA</span>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold bg-zinc-200/80 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 px-2 py-0.5 rounded">
                SLA 96h
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-zinc-500 dark:text-zinc-400 uppercase text-[10px]">RENDIMIENTO</span>
                <span className="text-zinc-950 dark:text-white font-mono">86.2%</span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-950 rounded-full h-1.5 overflow-hidden">
                <div className="bg-sky-500 h-full rounded-full" style={{ width: '86.2%' }}></div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono font-bold pt-1 border-t border-zinc-200 dark:border-zinc-800">
              <span className="text-emerald-600 dark:text-emerald-400">APR: 96.8%</span>
              <span className="text-rose-600 dark:text-rose-400">RECH: 3.2%</span>
            </div>
          </div>

          {/* Card 4: Calidad */}
          <div className="bg-zinc-50/70 border border-zinc-200/80 rounded-2xl p-4 space-y-3 text-zinc-950 shadow-sm dark:bg-zinc-900/80 dark:border-zinc-800 dark:text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300">
                  <Microscope className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-zinc-950 dark:text-white block">Calidad</span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono block">LAB STF</span>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold bg-zinc-200/80 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 px-2 py-0.5 rounded">
                SLA 24h
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-zinc-500 dark:text-zinc-400 uppercase text-[10px]">RENDIMIENTO</span>
                <span className="text-zinc-950 dark:text-white font-mono">95.0%</span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-950 rounded-full h-1.5 overflow-hidden">
                <div className="bg-purple-500 h-full rounded-full" style={{ width: '95%' }}></div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono font-bold pt-1 border-t border-zinc-200 dark:border-zinc-800">
              <span className="text-emerald-600 dark:text-emerald-400">APR: 97.4%</span>
              <span className="text-rose-600 dark:text-rose-400">RECH: 2.6%</span>
            </div>
          </div>

        </div>

      </div>

      {/* 4. FAST ACTION TILES TO REMAINING MODULES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        
        {/* Tile 1: Base de Datos Maestra */}
        <div
          onClick={() => onNavigate('base-datos')}
          className="bg-white border border-zinc-200/90 hover:border-zinc-400 p-4 sm:p-5 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] flex items-center justify-between cursor-pointer transition-all duration-150 transform hover:-translate-y-0.5 text-zinc-950 dark:bg-[#0c1017] dark:border-zinc-800 dark:text-white dark:shadow-[0_4px_20px_rgba(255,255,255,0.05)] hover:dark:shadow-[0_8px_25px_rgba(255,255,255,0.08)] hover:dark:border-zinc-600 group"
        >
          <div>
            <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide block">REGISTRO MAESTRO</span>
            <h4 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">Base de Datos Maestra</h4>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-1">Historial completo y Google Sheets</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-700 group-hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:group-hover:bg-zinc-800 flex items-center justify-center shrink-0 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>

        {/* Tile 2: Alertas */}
        <div
          onClick={() => onNavigate('alertas')}
          className="bg-white border border-zinc-200/90 hover:border-zinc-400 p-4 sm:p-5 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] flex items-center justify-between cursor-pointer transition-all duration-150 transform hover:-translate-y-0.5 text-zinc-950 dark:bg-[#0c1017] dark:border-zinc-800 dark:text-white dark:shadow-[0_4px_20px_rgba(255,255,255,0.05)] hover:dark:shadow-[0_8px_25px_rgba(255,255,255,0.08)] hover:dark:border-zinc-600 group"
        >
          <div>
            <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide block">GESTIÓN DE RIESGOS</span>
            <h4 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">Alertas y Retrasos Críticos</h4>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-1">Revisión de OPs fuera de SLA</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-700 group-hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:group-hover:bg-zinc-800 flex items-center justify-center shrink-0 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>

        {/* Tile 3: Línea de Tiempo */}
        <div
          onClick={() => onNavigate('timeline')}
          className="bg-white border border-zinc-200/90 hover:border-zinc-400 p-4 sm:p-5 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] flex items-center justify-between cursor-pointer transition-all duration-150 transform hover:-translate-y-0.5 text-zinc-950 dark:bg-[#0c1017] dark:border-zinc-800 dark:text-white dark:shadow-[0_4px_20px_rgba(255,255,255,0.05)] hover:dark:shadow-[0_8px_25px_rgba(255,255,255,0.08)] hover:dark:border-zinc-600 group"
        >
          <div>
            <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide block">AUDITORÍA</span>
            <h4 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">Línea del Tiempo OP</h4>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-1">Evaluación de proceso por colcha</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-700 group-hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:group-hover:bg-zinc-800 flex items-center justify-center shrink-0 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>

        {/* Tile 4: Estadísticas */}
        <div
          onClick={() => onNavigate('estadisticas')}
          className="bg-white border border-zinc-200/90 hover:border-zinc-400 p-4 sm:p-5 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] flex items-center justify-between cursor-pointer transition-all duration-150 transform hover:-translate-y-0.5 text-zinc-950 dark:bg-[#0c1017] dark:border-zinc-800 dark:text-white dark:shadow-[0_4px_20px_rgba(255,255,255,0.05)] hover:dark:shadow-[0_8px_25px_rgba(255,255,255,0.08)] hover:dark:border-zinc-600 group"
        >
          <div>
            <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide block">INTELIGENCIA DE DATOS</span>
            <h4 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">Métricas y Estadísticas</h4>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-1">Productividad, operarios y rendimiento</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-700 group-hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:group-hover:bg-zinc-800 flex items-center justify-center shrink-0 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>

        {/* Tile 5: Cumplimiento & Cobertura */}
        <div
          onClick={() => onNavigate('cumplimiento')}
          className="bg-white border border-zinc-200/90 hover:border-cyan-400 p-4 sm:p-5 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_24px_rgba(6,182,212,0.15)] flex items-center justify-between cursor-pointer transition-all duration-150 transform hover:-translate-y-0.5 text-zinc-950 dark:bg-[#0c1017] dark:border-zinc-800 dark:text-white dark:shadow-[0_4px_20px_rgba(255,255,255,0.05)] hover:dark:shadow-[0_8px_25px_rgba(6,182,212,0.15)] hover:dark:border-cyan-500/50 group"
        >
          <div>
            <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wide block">EFICIENCIA & SLA</span>
            <h4 className="text-sm font-bold text-zinc-950 dark:text-white mt-0.5">Cumplimiento & Cobertura</h4>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-1">SLA ≤ 3 días, calidad y flujo textil</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-cyan-50 text-cyan-600 group-hover:bg-cyan-500 group-hover:text-black dark:bg-cyan-950/60 dark:text-cyan-300 dark:group-hover:bg-cyan-400 dark:group-hover:text-black flex items-center justify-center shrink-0 transition-colors">
            <Target className="w-4 h-4" />
          </div>
        </div>

        {/* TILE EXCLUSIVO: AUDITORÍA & HISTORIAL INTELIGENTE (SOLO PERFIL SOPORTE TEC.) */}
        {isSoporteUser(currentUser) && (
          <div
            onClick={() => onNavigate('soporte-auditoria')}
            className="col-span-1 sm:col-span-2 lg:col-span-4 bg-gradient-to-r from-zinc-950 via-[#031d2e] to-zinc-950 border-2 border-cyan-400 p-5 rounded-3xl shadow-[0_0_30px_rgba(6,182,212,0.3)] hover:shadow-[0_0_45px_rgba(6,182,212,0.5)] flex items-center justify-between cursor-pointer transition-all duration-200 transform hover:-translate-y-0.5 text-white group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0 shadow-lg">
                <ShieldCheck className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold uppercase tracking-wider mb-1 border border-cyan-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                  <span>MÓDULO EXCLUSIVO SOPORTE TÉCNICO</span>
                </div>
                <h4 className="text-base sm:text-lg font-extrabold text-white">
                  Auditoría de Ingresos & Historial Forense en Tiempo Real
                </h4>
                <span className="text-xs sm:text-sm text-zinc-300 block">
                  Control de ingresos día/mes de cada usuario y apartado Historial de cambios con fecha y hora exacta
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-300 group-hover:bg-cyan-500 group-hover:text-black flex items-center justify-center shrink-0 transition-all font-mono font-bold ml-2">
              <ChevronRight className="w-5 h-5" />
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
