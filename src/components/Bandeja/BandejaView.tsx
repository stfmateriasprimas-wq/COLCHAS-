import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, ArrowUpDown, Clock, Zap, BarChart3, Send, Droplets, 
  Microscope, CheckCircle2, Sparkles, X, Tag, Calendar, Layers,
  ChevronDown, ArrowUp, ArrowDown, AlertTriangle, ClipboardCheck, QrCode
} from 'lucide-react';
import { SolicitudColcha, SectorType, DictamenType, KpiMetrics } from '../../types';
import { SolicitudCard } from './SolicitudCard';
import { SubNavTabs } from '../Navigation/SubNavTabs';
import { FloatingScrollPill } from '../Common/FloatingScrollPill';
import { TabType } from '../Navigation';
import { getOpChronologicalTimestamp } from '../../services/slaCalculator';
import { UsuarioSTF, isAdminUser, canViewEvaluadoSection } from '../../services/authService';
import { notificationService } from '../../services/notificationService';
import { AdminSlaAlertBanner } from '../Alertas/AdminSlaAlertBanner';

interface BandejaViewProps {
  solicitudes: SolicitudColcha[];
  metrics: KpiMetrics;
  currentUser?: UsuarioSTF | null;
  initialStageFilter?: StageFilterType;
  initialSearchQuery?: string;
  onTransfer: (solicitud: SolicitudColcha) => void;
  onDirectTransfer?: (solicitudId: string, nuevoEstado: SectorType, observacion: string, dictamen?: DictamenType, fotoCalidad?: string) => void;
  onViewDetail: (solicitud: SolicitudColcha) => void;
  onPrint: (solicitud: SolicitudColcha) => void;
  onDelete?: (solicitud: SolicitudColcha) => void;
  onFinalizar?: (solicitud: SolicitudColcha, customDictamen?: DictamenType, customObs?: string) => void;
  onUpdateOp?: (updated: SolicitudColcha) => void;
  onOpenQrScanner?: () => void;
  onNavigateTab: (tab: TabType) => void;
}

export type StageFilterType = 'ALL' | 'EN_PROCESO' | SectorType;
export type SortOrderType = 'recientes' | 'antiguos' | 'sla';

export const BandejaView: React.FC<BandejaViewProps> = ({
  solicitudes,
  metrics,
  currentUser,
  initialStageFilter,
  initialSearchQuery,
  onTransfer,
  onDirectTransfer,
  onViewDetail,
  onPrint,
  onDelete,
  onFinalizar,
  onUpdateOp,
  onOpenQrScanner,
  onNavigateTab
}) => {
  const showEvaluado = canViewEvaluadoSection(currentUser);

  // Stage filter: default 'EN_PROCESO' or 'SOLICITADO'
  const [selectedStage, setSelectedStage] = useState<StageFilterType>(() => {
    if (initialStageFilter === 'EVALUADO' && !canViewEvaluadoSection(currentUser)) {
      return 'EN_PROCESO';
    }
    return initialStageFilter || 'EN_PROCESO';
  });
  const [search, setSearch] = useState(initialSearchQuery || '');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrderType>('recientes');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);

  useEffect(() => {
    if (initialStageFilter) {
      if (initialStageFilter === 'EVALUADO' && !showEvaluado) {
        setSelectedStage('EN_PROCESO');
      } else {
        setSelectedStage(initialStageFilter);
      }
    }
  }, [initialStageFilter, showEvaluado]);

  useEffect(() => {
    if (!showEvaluado && selectedStage === 'EVALUADO') {
      setSelectedStage('EN_PROCESO');
    }
  }, [showEvaluado, selectedStage]);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearch(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
        setIsSortDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Dynamic delay counts per stage from actual database
  const delaysPreSol = solicitudes.filter(s => s.estado === 'PRE_SOLICITUD' && s.tieneRetraso).length;
  const delaysSol = solicitudes.filter(s => s.estado === 'SOLICITADO' && s.tieneRetraso).length;
  const delaysLav = solicitudes.filter(s => s.estado === 'LAVANDERIA' && s.tieneRetraso).length;
  const delaysCal = solicitudes.filter(s => s.estado === 'CALIDAD' && s.tieneRetraso).length;
  const delaysEval = solicitudes.filter(s => s.estado === 'EVALUADO' && s.tieneRetraso).length;
  const alertCount = solicitudes.filter(s => s.tieneRetraso && s.estado !== 'FINALIZADO').length;

  /**
   * Helper de Búsqueda Inteligente Multicriterio (Bloque 1)
   * Detecta coincidencias por OP, REFERENCIA, NOMBRE DE TELA, COLOR, FECHA, MT/ROLLOS, INSPECTOR
   */
  const getSearchMatchInfo = (item: SolicitudColcha, q: string): { matched: boolean; field: string; highlight: string } => {
    if (!q) return { matched: true, field: '', highlight: '' };
    const query = q.toLowerCase().trim();
    const queryDigits = query.replace(/\D/g, '');

    // 1. OP Match
    if (item.op.toLowerCase().includes(query) || (queryDigits.length >= 2 && item.op.replace(/\D/g, '').includes(queryDigits))) {
      return { matched: true, field: 'OP', highlight: item.op };
    }
    // 2. Referencia Match
    if (item.referencia.toLowerCase().includes(query)) {
      return { matched: true, field: 'REFERENCIA', highlight: item.referencia };
    }
    // 3. Nombre de Tela Match
    if (item.tela.toLowerCase().includes(query)) {
      return { matched: true, field: 'TELA', highlight: item.tela };
    }
    // 4. Color Match
    if (item.color.toLowerCase().includes(query)) {
      return { matched: true, field: 'COLOR', highlight: item.color };
    }
    // 5. Fecha Match
    if (item.fechaCreacion.toLowerCase().includes(query)) {
      return { matched: true, field: 'FECHA', highlight: item.fechaCreacion };
    }
    // 6. MT / Rollos / Metros Match
    const metros = item.rollos * 85;
    const metrosStr = `${metros} mt`;
    const rollosStr = `${item.rollos} rollos`;
    if (
      item.codigoMt.toLowerCase().includes(query) ||
      metrosStr.includes(query) ||
      rollosStr.includes(query) ||
      (queryDigits && (metros.toString().includes(queryDigits) || item.rollos.toString() === queryDigits))
    ) {
      return { matched: true, field: 'METROS / ROLLOS', highlight: `${item.rollos} rollos (${metros} Mt)` };
    }
    // 7. Inspector / Área Match
    if (item.inspector.toLowerCase().includes(query) || item.areaActual.toLowerCase().includes(query)) {
      return { matched: true, field: 'INSPECTOR / ÁREA', highlight: item.inspector };
    }

    return { matched: false, field: '', highlight: '' };
  };

  // Smart suggestions for autocomplete dropdown
  const suggestions = search.trim().length > 0 
    ? solicitudes
        .map(item => ({ item, match: getSearchMatchInfo(item, search) }))
        .filter(res => res.match.matched)
        .slice(0, 8)
    : [];

  const isSearching = search.trim().length > 0;

  // Filter list based on selected stage and search query
  const filteredList = solicitudes
    .filter(item => {
      const matchSearch = getSearchMatchInfo(item, search).matched;
      if (!matchSearch) return false;

      // Si el usuario está buscando activamente un término (ej: número de OP, referencia, etc.),
      // no ocultar el resultado por filtro de etapa, a menos que el usuario esté específicamente en FINALIZADO
      if (isSearching) {
        if (selectedStage === 'FINALIZADO') {
          return item.estado === 'FINALIZADO';
        }
        return true;
      }

      if (selectedStage === 'EN_PROCESO') {
        return item.estado !== 'FINALIZADO';
      } else if (selectedStage !== 'ALL') {
        return item.estado === selectedStage;
      }

      return true;
    })
    .sort((a, b) => {
      // Bloque 2 & 3: Ordenamiento
      if (sortOrder === 'antiguos') {
        const diff = getOpChronologicalTimestamp(a) - getOpChronologicalTimestamp(b);
        if (diff !== 0) return diff;
        const numA = parseInt((a.op || '').replace(/\D/g, ''), 10) || 0;
        const numB = parseInt((b.op || '').replace(/\D/g, ''), 10) || 0;
        return numA - numB;
      }
      if (sortOrder === 'sla') {
        const diff = b.diasHabiles - a.diasHabiles;
        if (diff !== 0) return diff;
        return getOpChronologicalTimestamp(b) - getOpChronologicalTimestamp(a);
      }
      // Por defecto: Más Recientes Arriba
      const diff = getOpChronologicalTimestamp(b) - getOpChronologicalTimestamp(a);
      if (diff !== 0) return diff;
      const numB = parseInt((b.op || '').replace(/\D/g, ''), 10) || 0;
      const numA = parseInt((a.op || '').replace(/\D/g, ''), 10) || 0;
      return numB - numA;
    });

  // Handler when clicking a smart suggestion item
  const handleSelectSuggestion = (item: SolicitudColcha) => {
    setSearch(item.op);
    setIsSearchFocused(false);
    // Si la OP seleccionada no está visible en la etapa actual, cambiar a EN_PROCESO o ALL
    if (selectedStage !== 'ALL' && selectedStage !== 'EN_PROCESO' && item.estado !== selectedStage) {
      setSelectedStage(item.estado === 'FINALIZADO' ? 'ALL' : 'EN_PROCESO');
    }
  };

  // State badge styling helper
  const getSectorBadgeStyle = (estado: SectorType) => {
    switch (estado) {
      case 'PRE_SOLICITUD': return 'bg-cyan-50 text-cyan-800 border-cyan-300 dark:bg-cyan-950 dark:text-cyan-400 dark:border-cyan-500/40';
      case 'SOLICITADO': return 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-500/40';
      case 'LAVANDERIA': return 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950 dark:text-sky-400 dark:border-sky-500/40';
      case 'CALIDAD': return 'bg-purple-50 text-purple-800 border-purple-300 dark:bg-purple-950 dark:text-purple-400 dark:border-purple-500/40';
      case 'EVALUADO': return 'bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-950 dark:text-teal-400 dark:border-teal-500/40';
      case 'FINALIZADO': return 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-500/40';
      default: return 'bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200 select-none pb-12 relative">
      
      {/* 0. CENTRAL DE ALERTAS DE RETRASO (SLA > 3 DÍAS) - EXCLUSIVO ADMINISTRADOR (EDIAZ) */}
      {isAdminUser(currentUser) && (
        <AdminSlaAlertBanner
          solicitudes={solicitudes}
          currentUser={currentUser}
          onViewDetail={onViewDetail}
        />
      )}

      {/* 2. SEARCH BAR & SORT SELECTOR (BLOQUES 1 Y 2) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 relative z-30" ref={searchContainerRef}>
        
        {/* BLOQUE 1: INPUT DE BÚSQUEDA INTELIGENTE + BOTÓN ESCÁNER QR */}
        <div className="relative flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => {
                setSearch(e.target.value);
                setIsSearchFocused(true);
              }}
              placeholder="Buscar por OP, Referencia, Nombre de Tela, Color, Fecha o Mt..."
              className="w-full bg-white dark:bg-[#12161f] border border-zinc-200 dark:border-zinc-700 focus:border-amber-500/70 rounded-2xl pl-10 pr-10 py-3 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-amber-500/40 shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-xl transition font-sans"
            />
            <Search className="w-4 h-4 text-amber-500 absolute left-3.5 top-3.5" />
            
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setIsSearchFocused(false);
                }}
                className="absolute right-3.5 top-3 text-zinc-400 hover:text-zinc-900 dark:hover:text-white p-1 rounded-full text-xs cursor-pointer"
                title="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* BOTÓN RÁPIDO DE ESCÁNER QR EN LA BANDEJA (SOLO EN MÓVIL, OCULTO EN COMPUTADOR / PC) */}
          {onOpenQrScanner && (
            <button
              type="button"
              onClick={onOpenQrScanner}
              className="flex sm:hidden px-3.5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white font-mono font-bold text-xs items-center justify-center gap-2 shadow-[0_4px_16px_rgba(16,185,129,0.25)] hover:scale-105 active:scale-95 transition cursor-pointer shrink-0 border border-emerald-400/40"
              title="Escanear Código QR de OP física con la cámara del dispositivo"
            >
              <QrCode className="w-4 h-4 text-emerald-100 animate-pulse" />
              <span>ESCANEAR QR</span>
            </button>
          )}

          {/* DROPDOWN DE SUGERENCIAS INTELIGENTES EN TIEMPO REAL */}
          {isSearchFocused && search.trim().length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 dark:bg-[#080d17] border border-amber-500/40 rounded-3xl p-3 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-xl ring-1 ring-amber-500/20 max-h-96 overflow-y-auto custom-scroll">
              <div className="flex items-center justify-between px-2 pb-2 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[11px] font-black uppercase tracking-wider font-mono text-zinc-900 dark:text-white">
                    Sugerencias Inteligentes ({suggestions.length})
                  </span>
                </div>
                <span className="text-[9.5px] font-mono text-zinc-500 dark:text-zinc-400">
                  Filtro por: OP, Ref, Tela, Color, Fecha, Mt
                </span>
              </div>

              {suggestions.length === 0 ? (
                <div className="p-6 text-center text-zinc-500 font-mono text-xs">
                  No se encontraron coincidencias para "{search}".
                </div>
              ) : (
                <div className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 mt-1">
                  {suggestions.map(({ item, match }) => (
                    <div
                      key={item.id}
                      onClick={() => handleSelectSuggestion(item)}
                      className="p-2.5 rounded-2xl hover:bg-zinc-100 dark:hover:bg-zinc-900/90 transition cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-black text-amber-600 dark:text-amber-400 text-xs tracking-wider group-hover:text-amber-500">
                            {item.op}
                          </span>
                          <span className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-300 font-mono">
                            / REF - {item.referencia}
                          </span>
                          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full font-black border uppercase bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40">
                            {match.field}
                          </span>
                        </div>

                        <div className="text-[11px] text-zinc-600 dark:text-zinc-300 truncate flex items-center gap-2">
                          <span className="font-medium text-zinc-900 dark:text-white">{item.tela}</span>
                          <span className="text-zinc-400">•</span>
                          <span className="text-zinc-500 dark:text-zinc-400 uppercase font-mono">{item.color}</span>
                          <span className="text-zinc-400">•</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{item.rollos} rollos ({item.rollos * 85} Mt)</span>
                        </div>

                        <div className="flex items-center gap-2 text-[9.5px] text-zinc-500 font-mono">
                          <span>📅 {item.fechaCreacion}</span>
                          <span>•</span>
                          <span>{item.inspector}</span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`text-[9px] font-mono font-black px-2.5 py-0.5 rounded-full border uppercase ${getSectorBadgeStyle(item.estado)}`}>
                          {item.estado}
                        </span>
                        {item.tieneRetraso && item.estado !== 'FINALIZADO' && (
                          <span className="text-[9px] font-mono font-bold text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            +{item.diasHabiles}d retraso
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* BLOQUE 2: BOTÓN Y SELECTOR DE ORDENAMIENTO (MÁS RECIENTES / MÁS ANTIGUOS) */}
        <div className="relative shrink-0 w-full sm:w-auto">
          <div className="flex items-center gap-1 sm:gap-1.5 bg-white dark:bg-[#12161f] border border-zinc-200 dark:border-zinc-700 rounded-2xl p-1 shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-xl w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setSortOrder('recientes')}
              className={`flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold font-mono flex items-center gap-1.5 transition cursor-pointer ${
                sortOrder === 'recientes'
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black font-black shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
              title="Mostrar las OPs creadas más recientemente en la parte superior"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Más Recientes</span>
            </button>

            <button
              type="button"
              onClick={() => setSortOrder('antiguos')}
              className={`flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold font-mono flex items-center gap-1.5 transition cursor-pointer ${
                sortOrder === 'antiguos'
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black font-black shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
              title="Mostrar las OPs más antiguas sin finalizar en la parte superior para darles prioridad"
            >
              <ArrowDown className="w-3.5 h-3.5" />
              <span>Más Antiguos</span>
            </button>
          </div>
        </div>

      </div>

      {/* 3. ROW OF STAGE FILTER CARDS (GLASS BENTO TECH · MODO CLARO FUTURISTA) */}
      {(() => {
        const totalBase = Math.max(metrics.totalHistorico, 1);
        const activeBase = Math.max(metrics.totalEnProceso, 1);
        const pct = (val: number, base: number) =>
          Math.min(100, Math.max(val > 0 ? 4 : 0, Math.round((val / base) * 100)));

        const stageCards: Array<{
          key: 'ALL' | 'EN_PROCESO' | SectorType;
          label: string;
          subtitle: string;
          value: number;
          sharePct: number;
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
          activeClass: string;
          hoverClass: string;
          badgeStyle: string;
          cardTint?: string;
        }> = [
          {
            key: 'ALL',
            label: 'TOTAL',
            subtitle: 'HISTÓRICO',
            value: metrics.totalHistorico,
            sharePct: 100,
            icon: <BarChart3 className="w-3.5 h-3.5" />,
            accentTop: 'from-slate-400 via-indigo-400 to-slate-300',
            auraBg: 'bg-indigo-400/25',
            labelColor: 'text-slate-600 dark:text-slate-300',
            subtitleColor: 'text-slate-500 dark:text-slate-400',
            iconBox: 'bg-slate-100/90 text-slate-700 border-slate-200/90 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700',
            barGradient: 'from-slate-500 to-indigo-500',
            activeClass: 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-[0_12px_28px_-8px_rgba(99,102,241,0.28)] dark:border-indigo-400 dark:ring-indigo-400/25',
            hoverClass: 'hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:shadow-[0_12px_28px_-10px_rgba(99,102,241,0.22)]',
            badgeStyle: 'bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
          },
          {
            key: 'EN_PROCESO',
            label: 'EN PROCESO',
            subtitle: 'FLUJO ACTIVO',
            value: metrics.totalEnProceso,
            sharePct: pct(metrics.totalEnProceso, totalBase),
            liveDot: true,
            icon: <Zap className="w-3.5 h-3.5" />,
            accentTop: 'from-amber-400 via-orange-400 to-amber-300',
            auraBg: 'bg-amber-400/30',
            labelColor: 'text-amber-700 dark:text-amber-400',
            subtitleColor: 'text-amber-600 dark:text-amber-400',
            iconBox: 'bg-amber-50/90 text-amber-600 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/70',
            barGradient: 'from-amber-400 to-orange-500',
            activeClass: 'border-amber-500 ring-2 ring-amber-500/25 shadow-[0_12px_28px_-8px_rgba(245,158,11,0.32)] dark:border-amber-400 dark:ring-amber-400/30',
            hoverClass: 'hover:border-amber-400/80 dark:hover:border-amber-400/70 hover:shadow-[0_12px_28px_-10px_rgba(245,158,11,0.26)]',
            badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
          },
          {
            key: 'PRE_SOLICITUD',
            label: 'PRE-SOLICITUD',
            subtitle: 'ATELIER ZF',
            value: metrics.preSolicitud,
            sharePct: pct(metrics.preSolicitud, activeBase),
            delays: delaysPreSol,
            badgeText: 'ZF ATELIER',
            icon: <Clock className="w-3.5 h-3.5" />,
            accentTop: 'from-cyan-400 via-sky-400 to-cyan-300',
            auraBg: 'bg-cyan-400/30',
            labelColor: 'text-cyan-700 dark:text-cyan-400',
            subtitleColor: 'text-slate-500 dark:text-slate-400',
            iconBox: 'bg-cyan-50/90 text-cyan-600 border-cyan-200/80 dark:bg-cyan-950/60 dark:text-cyan-400 dark:border-cyan-800/70',
            barGradient: 'from-cyan-400 to-sky-500',
            activeClass: 'border-cyan-500 ring-2 ring-cyan-500/25 shadow-[0_12px_28px_-8px_rgba(6,182,212,0.30)] dark:border-cyan-400 dark:ring-cyan-400/30',
            hoverClass: 'hover:border-cyan-400/80 dark:hover:border-cyan-400/70 hover:shadow-[0_12px_28px_-10px_rgba(6,182,212,0.25)]',
            badgeStyle: 'bg-cyan-50/90 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800'
          },
          {
            key: 'SOLICITADO',
            label: 'SOLICITADOS',
            subtitle: 'POR DESPACHAR',
            value: metrics.solicitados,
            sharePct: pct(metrics.solicitados, activeBase),
            delays: delaysSol,
            badgeText: 'DESPACHO',
            icon: <Send className="w-3.5 h-3.5" />,
            accentTop: 'from-orange-400 via-amber-400 to-yellow-300',
            auraBg: 'bg-orange-400/25',
            labelColor: 'text-orange-600 dark:text-amber-400',
            subtitleColor: 'text-slate-500 dark:text-slate-400',
            iconBox: 'bg-orange-50/90 text-orange-600 border-orange-200/80 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/70',
            barGradient: 'from-orange-400 to-amber-500',
            activeClass: 'border-orange-500 ring-2 ring-orange-500/25 shadow-[0_12px_28px_-8px_rgba(249,115,22,0.30)] dark:border-amber-400 dark:ring-amber-400/30',
            hoverClass: 'hover:border-orange-400/80 dark:hover:border-amber-400/70 hover:shadow-[0_12px_28px_-10px_rgba(249,115,22,0.25)]',
            badgeStyle: 'bg-orange-50/90 text-orange-700 border-orange-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
          },
          {
            key: 'LAVANDERIA',
            label: 'LAVANDERÍA',
            subtitle: 'EN LAVADO',
            value: metrics.lavanderia,
            sharePct: pct(metrics.lavanderia, activeBase),
            delays: delaysLav,
            badgeText: 'PLANTA',
            icon: <Droplets className="w-3.5 h-3.5" />,
            accentTop: 'from-sky-400 via-blue-500 to-sky-300',
            auraBg: 'bg-sky-400/30',
            labelColor: 'text-sky-700 dark:text-sky-400',
            subtitleColor: 'text-slate-500 dark:text-slate-400',
            iconBox: 'bg-sky-50/90 text-sky-600 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-400 dark:border-sky-800/70',
            barGradient: 'from-sky-400 to-blue-500',
            activeClass: 'border-sky-500 ring-2 ring-sky-500/25 shadow-[0_12px_28px_-8px_rgba(14,165,233,0.30)] dark:border-sky-400 dark:ring-sky-400/30',
            hoverClass: 'hover:border-sky-400/80 dark:hover:border-sky-400/70 hover:shadow-[0_12px_28px_-10px_rgba(14,165,233,0.25)]',
            badgeStyle: 'bg-sky-50/90 text-sky-700 border-sky-200/80 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800'
          },
          {
            key: 'CALIDAD',
            label: 'CALIDAD',
            subtitle: 'EN AUDITORÍA',
            value: metrics.calidad,
            sharePct: pct(metrics.calidad, activeBase),
            delays: delaysCal,
            badgeText: 'LAB STF',
            icon: <Microscope className="w-3.5 h-3.5" />,
            accentTop: 'from-violet-500 via-purple-500 to-fuchsia-400',
            auraBg: 'bg-purple-400/25',
            labelColor: 'text-purple-700 dark:text-purple-400',
            subtitleColor: 'text-slate-500 dark:text-slate-400',
            iconBox: 'bg-purple-50/90 text-purple-600 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-400 dark:border-purple-800/70',
            barGradient: 'from-violet-500 to-purple-500',
            activeClass: 'border-purple-500 ring-2 ring-purple-500/25 shadow-[0_12px_28px_-8px_rgba(168,85,247,0.30)] dark:border-purple-400 dark:ring-purple-400/30',
            hoverClass: 'hover:border-purple-400/80 dark:hover:border-purple-400/70 hover:shadow-[0_12px_28px_-10px_rgba(168,85,247,0.25)]',
            badgeStyle: 'bg-purple-50/90 text-purple-700 border-purple-200/80 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800'
          },
          ...(showEvaluado
            ? [
                {
                  key: 'EVALUADO' as const,
                  label: 'EVALUADO',
                  subtitle: 'COLFACTORY',
                  value: metrics.evaluado || 0,
                  sharePct: pct(metrics.evaluado || 0, activeBase),
                  delays: delaysEval,
                  badgeText: 'FACTORY',
                  icon: <ClipboardCheck className="w-3.5 h-3.5" />,
                  accentTop: 'from-teal-400 via-emerald-400 to-cyan-300',
                  auraBg: 'bg-teal-400/25',
                  labelColor: 'text-teal-700 dark:text-teal-400',
                  subtitleColor: 'text-slate-500 dark:text-slate-400',
                  iconBox: 'bg-teal-50/90 text-teal-600 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-400 dark:border-teal-800/70',
                  barGradient: 'from-teal-400 to-emerald-500',
                  activeClass: 'border-teal-500 ring-2 ring-teal-500/25 shadow-[0_12px_28px_-8px_rgba(20,184,166,0.30)] dark:border-teal-400 dark:ring-teal-400/30',
                  hoverClass: 'hover:border-teal-400/80 dark:hover:border-teal-400/70 hover:shadow-[0_12px_28px_-10px_rgba(20,184,166,0.25)]',
                  badgeStyle: 'bg-teal-50/90 text-teal-700 border-teal-200/80 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800'
                }
              ]
            : []),
          {
            key: 'FINALIZADO',
            label: 'FINALIZADOS',
            subtitle: 'LIBERADAS',
            value: metrics.finalizados,
            sharePct: pct(metrics.finalizados, totalBase),
            badgeText: 'CONFORME',
            icon: <CheckCircle2 className="w-3.5 h-3.5" />,
            accentTop: 'from-emerald-400 via-teal-400 to-emerald-500',
            auraBg: 'bg-emerald-400/30',
            labelColor: 'text-emerald-700 dark:text-emerald-400',
            subtitleColor: 'text-emerald-600 dark:text-emerald-400',
            iconBox: 'bg-emerald-50/95 text-emerald-600 border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/70',
            barGradient: 'from-emerald-400 to-teal-500',
            activeClass: 'border-emerald-500 ring-2 ring-emerald-500/25 shadow-[0_12px_28px_-8px_rgba(16,185,129,0.32)] dark:border-emerald-400 dark:ring-emerald-400/30',
            hoverClass: 'hover:border-emerald-400 dark:hover:border-emerald-400 hover:shadow-[0_12px_28px_-10px_rgba(16,185,129,0.28)]',
            badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
            cardTint: 'bg-gradient-to-b from-white via-emerald-50/25 to-emerald-50/45 border-emerald-200/90 dark:from-[#0c1412] dark:via-[#0c1017] dark:to-[#0a0f0e] dark:border-emerald-500/40'
          }
        ];

        return (
          <div className={`grid grid-cols-2 sm:grid-cols-4 ${showEvaluado ? 'lg:grid-cols-8' : 'lg:grid-cols-7'} gap-2 sm:gap-2.5`}>
            {stageCards.map((card) => {
              const isSelected = selectedStage === card.key;
              const hasDelays = Boolean(card.delays && card.delays > 0);
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => setSelectedStage(card.key)}
                  className={`relative overflow-hidden text-left rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between cursor-pointer group transition-all duration-300 ease-out hover:-translate-y-0.5 active:scale-[0.985] border ${
                    card.cardTint
                      ? card.cardTint
                      : 'bg-gradient-to-b from-white via-white to-slate-50/90 border-slate-200/85 dark:from-[#0f141f] dark:via-[#0c1017] dark:to-[#090d14] dark:border-zinc-800/90'
                  } ${
                    isSelected
                      ? `${card.activeClass} -translate-y-0.5`
                      : `shadow-[0_2px_12px_rgba(15,23,42,0.045),0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)] ${card.hoverClass}`
                  }`}
                >
                  {/* Barra luminosa superior */}
                  <div
                    className={`pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r ${card.accentTop} transition-opacity duration-300 ${
                      isSelected ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
                    }`}
                  />

                  {/* Halo radial suave */}
                  <div
                    className={`pointer-events-none absolute -top-9 -right-9 w-24 h-24 rounded-full blur-2xl ${card.auraBg} transition-all duration-500 ${
                      isSelected ? 'opacity-85 scale-110' : 'opacity-40 group-hover:opacity-75 group-hover:scale-110'
                    }`}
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
                      className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs transition-transform duration-300 ${
                        isSelected ? 'scale-105' : 'group-hover:scale-110'
                      } ${card.iconBox}`}
                    >
                      {card.icon}
                    </span>
                  </div>

                  {/* Cuerpo: Cifra protagonista + Píldora de estado / alerta SLA */}
                  <div className="relative z-10 mt-3.5 flex items-end justify-between gap-1.5 w-full">
                    <div className="flex items-baseline gap-1 min-w-0">
                      <span
                        style={{ fontFamily: 'var(--font-sans)' }}
                        className="text-[26px] xl:text-[28px] leading-none font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white"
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
                        {(card.liveDot || isSelected) && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full animate-pulse shrink-0 ${
                              card.liveDot ? 'bg-amber-500' : 'bg-current'
                            }`}
                          />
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
        );
      })()}

      {/* 4. OP CARDS LIST */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <div className="bg-white dark:bg-black/80 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 sm:p-12 text-center text-zinc-600 dark:text-zinc-400 text-xs shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-xl space-y-4">
            <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-300">
              No se encontraron órdenes de producción en la sección seleccionada ({selectedStage}).
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
              {selectedStage !== 'EN_PROCESO' && (
                <button
                  type="button"
                  onClick={() => setSelectedStage('EN_PROCESO')}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs rounded-xl transition cursor-pointer shadow-md"
                >
                  ⚡ Ver Todas en Proceso ({metrics.totalEnProceso})
                </button>
              )}
              {selectedStage !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedStage('ALL')}
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-mono font-bold text-xs rounded-xl transition cursor-pointer border border-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                >
                  📊 Ver Total Histórico ({metrics.totalHistorico})
                </button>
              )}
              {selectedStage !== 'SOLICITADO' && metrics.solicitados > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedStage('SOLICITADO')}
                  className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 dark:text-amber-300 font-mono font-bold text-xs rounded-xl transition cursor-pointer border border-amber-300 dark:border-amber-500/40"
                >
                  📦 Solicitados ({metrics.solicitados})
                </button>
              )}
              {selectedStage !== 'CALIDAD' && metrics.calidad > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedStage('CALIDAD')}
                  className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 dark:text-purple-300 font-mono font-bold text-xs rounded-xl transition cursor-pointer border border-purple-300 dark:border-purple-500/40"
                >
                  🔬 Calidad ({metrics.calidad})
                </button>
              )}
            </div>
          </div>
        ) : (
          filteredList.map(colcha => (
            <SolicitudCard
              key={colcha.id}
              solicitud={colcha}
              onTransfer={onTransfer}
              onDirectTransfer={onDirectTransfer}
              onViewDetail={onViewDetail}
              onPrint={onPrint}
              onDelete={onDelete}
              onFinalizar={onFinalizar}
              onUpdateOp={onUpdateOp}
              currentUser={currentUser}
            />
          ))
        )}
      </div>

      {/* 5. FLOATING QUICK SCROLL PILL */}
      <FloatingScrollPill totalOpsCount={metrics.totalHistorico} />

    </div>
  );
};
