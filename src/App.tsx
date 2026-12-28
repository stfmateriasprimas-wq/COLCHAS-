import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { Header } from './components/Header';
import { TabType } from './components/Navigation';
import { CleanLandingView } from './components/Dashboard/CleanLandingView';
import { AreaOpsModal } from './components/Dashboard/AreaOpsModal';
import { SolicitudForm } from './components/NuevaSolicitud/SolicitudForm';
import { BandejaView } from './components/Bandeja/BandejaView';
import { TransferModal } from './components/Bandeja/TransferModal';
import { OpDetailModal } from './components/Bandeja/OpDetailModal';
import { SlaAlertsList } from './components/Alertas/SlaAlertsList';
import { LoginScreen } from './components/Auth/LoginScreen';
import { UserProfileModal } from './components/Auth/UserProfileModal';
import { SplashScreen, stopIntroSoundImmediately, allowReplayIntroSound } from './components/Common/SplashScreen';
import { UsuarioSTF, syncUsuariosFromSheets, getUsuariosList, isSoporteUser, isFactoryUser } from './services/authService';
import { SolicitudColcha, MonitoreoItem, KpiMetrics, SectorType, DictamenType, ChatMessage } from './types';
import { chatService } from './services/chatService';
import { auditService } from './services/auditService';

// Carga perezosa (Lazy loading) de módulos pesados para inicio instantáneo en móvil
const ThermalPrinterModal = lazy(() => import('./components/NuevaSolicitud/ThermalPrinterModal').then(m => ({ default: m.ThermalPrinterModal })));
const PublicOpView = lazy(() => import('./components/Public/PublicOpView').then(m => ({ default: m.PublicOpView })));
const PublicAlertsView = lazy(() => import('./components/Public/PublicAlertsView').then(m => ({ default: m.PublicAlertsView })));
const MasterTable = lazy(() => import('./components/BaseDatos/MasterTable').then(m => ({ default: m.MasterTable })));
const TimelineView = lazy(() => import('./components/Timeline/TimelineView').then(m => ({ default: m.TimelineView })));
const EstadisticasView = lazy(() => import('./components/Estadisticas/EstadisticasView').then(m => ({ default: m.EstadisticasView })));
const CumplimientoView = lazy(() => import('./components/Cumplimiento/CumplimientoView').then(m => ({ default: m.CumplimientoView })));
const WhatsAppChatView = lazy(() => import('./components/Chat/WhatsAppChatView').then(m => ({ default: m.WhatsAppChatView })));
const SoporteAuditoriaView = lazy(() => import('./components/Soporte/SoporteAuditoriaView').then(m => ({ default: m.SoporteAuditoriaView })));
const SqlBackupPanel = lazy(() => import('./components/Soporte/SqlBackupPanel').then(m => ({ default: m.SqlBackupPanel })));
const QrScannerModal = lazy(() => import('./components/Scanner/QrScannerModal').then(m => ({ default: m.QrScannerModal })));
const EditarOpFinalizadaModal = lazy(() => import('./components/Bandeja/EditarOpFinalizadaModal').then(m => ({ default: m.EditarOpFinalizadaModal })));
const ReporteComiteModal = lazy(() => import('./components/Estadisticas/ReporteComiteModal').then(m => ({ default: m.ReporteComiteModal })));
const ManualUsoView = lazy(() => import('./components/Manual/ManualUsoView').then(m => ({ default: m.ManualUsoView })));
import { Sidebar } from './components/Navigation/Sidebar';
import { 
  fetchMonitoreoSheet, 
  fetchBaseDeDatosSheet, 
  pushSolicitudToSheets, 
  pushTransferToSheets, 
  pushDictamenToSheets, 
  pushOpPhotoToSheets,
  saveLocalCreatedOp,
  getLocalCreatedOps,
  removeLocalCreatedOp,
  updateLocalOpStatus,
  updateLocalOpPhoto,
  markMonitoreoOpAsConsumed,
  getConsumedMonitoreoOps,
  syncAllAlertasToSheets,
  removeOpFromAlertasSheet,
  deleteOpFromGoogleSheets,
  formatOpCode,
  isMatchingOp,
  getCachedSolicitudes,
  saveCachedSolicitudes,
  getOpPhotosFromCache,
  saveOpPhotosToCache,
  isSamePhoto,
  getOpStatusOverride,
  saveOpStatusOverride,
  INITIAL_MONITOREO_DATA, 
  INITIAL_SOLICITUDES_DATA 
} from './services/googleSheetsService';
import { notificationService } from './services/notificationService';
import { calculateWorkingDays, isOpEnAlertaSla } from './services/slaCalculator';
import { 
  addOpToDeletedHistory, 
  isOpDeleted, 
  unmarkOpAsDeleted,
  getDeletedOpNumbers 
} from './services/deletedOpsService';
import { opTimelineService } from './services/opTimelineService';
import { Trash2, CheckCircle2 } from 'lucide-react';

export function App() {
  // Theme state persisted in localStorage
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const savedTheme = localStorage.getItem('stf_colchas_theme');
    if (savedTheme) {
      return savedTheme === 'dark';
    }
    return false; // Default claro
  });

  // Apply dark class to documentElement
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('stf_colchas_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('stf_colchas_theme', 'light');
    }
  }, [isDarkMode]);

  // Public QR View State (Acceso público sin inicio de sesión)
  const [publicOpNumber, setPublicOpNumber] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const view = params.get('view');
      const op = params.get('op');
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      if (pathParts[0] === 'trazabilidad' || pathParts[0] === 'op') {
        return pathParts[1] || null;
      }
      if (view === 'public' && op) {
        return op;
      }
      // Si entra por QR y no tiene sesión iniciada
      if (op && (view === 'public' || (!params.get('user') && !localStorage.getItem('stf_colchas_user')))) {
        return op;
      }
    }
    return null;
  });

  // Public Alerts View State (Acceso público al reporte de retrasos SLA sin contraseña)
  const [isPublicAlertsView, setIsPublicAlertsView] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const view = params.get('view');
      const tab = params.get('tab');
      const op = params.get('op');
      if (view === 'alertas') return true;
      if (tab === 'alertas' && !op && !localStorage.getItem('stf_colchas_user')) {
        return true;
      }
    }
    return false;
  });

  // Helper to remove 'user' from URL without page reload
  const cleanUserUrlParam = () => {
    if (typeof window !== 'undefined' && window.location.search) {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('user')) {
          url.searchParams.delete('user');
          const newSearch = url.searchParams.toString() ? '?' + url.searchParams.toString() : '';
          window.history.replaceState(null, '', url.pathname + newSearch + url.hash);
        }
      } catch (e) {}
    }
  };

  // Authentication State: Siempre inicia desde el apartado de Login al ingresar al sistema
  const [currentUser, setCurrentUser] = useState<UsuarioSTF | null>(null);

  // Animación Intro Cinemática con sonido al acceder o recargar el aplicativo
  // NOTA TEMPORAL: Desactivada temporalmente a petición del usuario. Cambiar a true para reactivarla.
  const ENABLE_SPLASH_INTRO = false;

  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (!ENABLE_SPLASH_INTRO) return false;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      // Accesos directos por QR o vistas públicas no ejecutan splash
      if (params.get('op') || params.get('view')) return false;
    }
    return true;
  });

  const handleSplashFinish = () => {
    setShowSplash(false);
  };

  const hasProcessedUrlOpRef = React.useRef(false);

  const [activeTab, setActiveTab] = useState<TabType>('solicitudes');
  const [monitoreoList, setMonitoreoList] = useState<MonitoreoItem[]>(INITIAL_MONITOREO_DATA);
  const [solicitudes, setSolicitudes] = useState<SolicitudColcha[]>(() => getCachedSolicitudes());
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals state
  const [selectedAreaForModal, setSelectedAreaForModal] = useState<SectorType | 'TOTAL' | 'EN_PROCESO' | null>(null);
  const [selectedColchaPrinter, setSelectedColchaPrinter] = useState<SolicitudColcha | null>(null);
  const [selectedColchaTransfer, setSelectedColchaTransfer] = useState<SolicitudColcha | null>(null);
  const [selectedColchaDetail, setSelectedColchaDetail] = useState<SolicitudColcha | null>(null);
  const [isProfileDirectoryOpen, setIsProfileDirectoryOpen] = useState(false);
  const [stageFilter, setStageFilter] = useState<SectorType | 'EN_PROCESO' | 'ALL' | undefined>(undefined);
  const [chatUnreadCount, setChatUnreadCount] = useState<number>(0);
  const [showQrScanner, setShowQrScanner] = useState<boolean>(false);
  const [editingOpFinalizada, setEditingOpFinalizada] = useState<SolicitudColcha | null>(null);
  const [isReporteComiteOpen, setIsReporteComiteOpen] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('stf_colchas_sidebar_collapsed');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('stf_colchas_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Ubicar y resaltar una OP en la bandeja operativa con animación glow
  const handleLocateInBandeja = (solicitud: SolicitudColcha) => {
    setActiveTab('solicitudes');
    setStageFilter(solicitud.estado);
    setTimeout(() => {
      const digits = solicitud.op.replace(/\D/g, '') || solicitud.op;
      const el = document.getElementById(`op-card-${digits}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-4', 'ring-emerald-400', 'shadow-[0_0_30px_rgba(16,185,129,0.5)]');
        setTimeout(() => {
          el.classList.remove('ring-4', 'ring-emerald-400', 'shadow-[0_0_30px_rgba(16,185,129,0.5)]');
        }, 3500);
      }
    }, 350);
  };

  // Load from Sheets on mount, set up 15-second live polling & window focus auto-sync
  useEffect(() => {
    loadAllLiveData();
    const interval = setInterval(() => {
      loadAllLiveData(true);
    }, 15000);

    const handleWindowFocus = () => {
      loadAllLiveData(true);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleWindowFocus);
    }

    return () => {
      clearInterval(interval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWindowFocus);
      }
    };
  }, []);

  // Sync latest live data whenever user switches work sections/tabs
  useEffect(() => {
    loadAllLiveData(true);
  }, [activeTab]);

  // Nombres legibles de cada área de trabajo para la auditoría forense
  const TAB_SECTION_NAMES: Record<TabType, string> = {
    'dashboard': 'Panel de Control Principal',
    'nueva-solicitud': 'Nueva Solicitud de Colcha',
    'solicitudes': 'Bandeja de Solicitudes',
    'base-datos': 'Base de Datos Maestra',
    'alertas': 'Alertas y Monitoreo SLA',
    'timeline': 'Línea de Tiempo Operativa',
    'estadisticas': 'Módulo de Estadísticas y KPI',
    'cumplimiento': 'Indicador de Cumplimiento & Cobertura',
    'chat': 'Chat Colaborativo STF',
    'soporte-auditoria': 'Auditoría & Historial Forense',
    'sql-backup': 'Respaldo SQL (Supabase PostgreSQL)',
    'manual-uso': 'Manual de Uso & Centro de Ayuda'
  };

  // Auditoría forense en tiempo real: registro silencioso del recorrido y áreas de trabajo visitadas
  const prevTabRef = useRef<TabType | null>(null);
  useEffect(() => {
    if (!currentUser) return;
    if (prevTabRef.current !== activeTab) {
      prevTabRef.current = activeTab;
      const sectionName = TAB_SECTION_NAMES[activeTab] || activeTab;
      auditService.recordNavigation(currentUser, activeTab, sectionName).catch(() => {});
    }
  }, [activeTab, currentUser]);

  // Auditoría forense: registro cuando el colaborador consulta la Ficha Técnica de una OP
  useEffect(() => {
    if (!currentUser || !selectedColchaDetail) return;
    auditService.recordOpInspection(currentUser, selectedColchaDetail.op, {
      tela: selectedColchaDetail.tela,
      estado: selectedColchaDetail.estado,
      dictamen: selectedColchaDetail.dictamen
    }).catch(() => {});
  }, [selectedColchaDetail, currentUser]);

  // Monitoreo en tiempo real de mensajes de chat no leídos (Insignia roja en Header)
  useEffect(() => {
    if (!currentUser) {
      setChatUnreadCount(0);
      return;
    }

    let currentAllMessages: ChatMessage[] = chatService.getCachedMessages();

    const refreshCount = (msgs?: ChatMessage[]) => {
      if (msgs) currentAllMessages = msgs;
      const total = chatService.getTotalUnreadCount(currentUser.id, currentAllMessages);
      setChatUnreadCount(total);
    };

    const unsub = chatService.subscribeToMessages('ALL_CHANNELS', currentUser.id, (all) => {
      refreshCount(all);
    });

    const handleReadUpdated = () => {
      refreshCount();
    };

    window.addEventListener('stf_chat_read_updated', handleReadUpdated);

    return () => {
      unsub();
      window.removeEventListener('stf_chat_read_updated', handleReadUpdated);
    };
  }, [currentUser, activeTab]);

  // Seguridad: Si no es usuario SOPORTE TEC. y está en la pestaña soporte-auditoria, redirigir a dashboard
  useEffect(() => {
    if (activeTab === 'soporte-auditoria' && !isSoporteUser(currentUser)) {
      setActiveTab('dashboard');
    }
  }, [activeTab, currentUser]);

  // Escuchar eventos globales de fotos resueltas desde Drive para actualizar el estado central
  useEffect(() => {
    const handlePhotosUpdated = (e: Event) => {
      const customEvent = e as CustomEvent;
      const detail = customEvent.detail;
      if (!detail || !detail.op) return;
      const cleanEventOp = (detail.op || '').replace(/\D/g, '') || String(detail.op).trim().toUpperCase();
      setSolicitudes(prev => prev.map(s => {
        const cleanSOp = s.op.replace(/\D/g, '') || s.op.trim().toUpperCase();
        if (cleanSOp === cleanEventOp || s.op === detail.op) {
          let f1 = detail.foto1 !== undefined ? detail.foto1 : s.fotoMuestraUrl;
          let f2 = detail.foto2 !== undefined ? detail.foto2 : s.fotoCalidadUrl;
          if (f1 && f2 && isSamePhoto(f1, f2)) {
            f1 = undefined;
          }
          return {
            ...s,
            fotoMuestraUrl: f1,
            fotoCalidadUrl: f2,
            driveFolderUrl: detail.folderUrl || s.driveFolderUrl
          };
        }
        return s;
      }));
    };
    window.addEventListener('stf_op_photos_updated', handlePhotosUpdated);
    return () => {
      window.removeEventListener('stf_op_photos_updated', handlePhotosUpdated);
    };
  }, []);

  // Parse and handle incoming URL query parameters for Magic Auto-Login and Direct OP viewing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const userParam = urlParams.get('user');
    const opParam = urlParams.get('op');
    const tabParam = urlParams.get('tab') as TabType | null;
    const viewParam = urlParams.get('view');

    // 0. Detect Public View Mode
    if (opParam && (viewParam === 'public' || (!currentUser && !userParam && !localStorage.getItem('stf_colchas_user')))) {
      setPublicOpNumber(opParam);
    }
    if (viewParam === 'alertas' || (tabParam === 'alertas' && !opParam && !localStorage.getItem('stf_colchas_user'))) {
      setIsPublicAlertsView(true);
    }

    // Limpiar residuos de sesión previa y parámetros para garantizar siempre inicio en Login
    try {
      localStorage.removeItem('stf_colchas_user');
      sessionStorage.removeItem('stf_colchas_user');
      sessionStorage.removeItem('stf_splash_shown');
      sessionStorage.removeItem('stf_intro_sound_played');
    } catch (e) {}
    cleanUserUrlParam();

    // 2. Initial direct tab navigation
    if (tabParam && ['dashboard', 'solicitudes', 'alertas', 'basedatos', 'estadisticas', 'chat'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  // Open OP Detail Modal automatically if op param is specified in initial URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const opParam = urlParams.get('op');
    if (opParam && solicitudes.length > 0 && !hasProcessedUrlOpRef.current) {
      const match = solicitudes.find(s => isMatchingOp(s.op, opParam));
      if (match) {
        setSelectedColchaDetail(match);
        hasProcessedUrlOpRef.current = true;
        notificationService.playAlertSound('NOTIFICACION');
      }
    }
  }, [solicitudes]);

  // State for Delete & Finalize Confirmation Modals
  const [confirmDeleteOp, setConfirmDeleteOp] = useState<SolicitudColcha | null>(null);
  const [confirmFinalizarOp, setConfirmFinalizarOp] = useState<SolicitudColcha | null>(null);

  const handleManualSync = async () => {
    await loadAllLiveData(false);
  };

  const loadAllLiveData = async (isBackground: boolean = false) => {
    if (!isBackground) setIsSyncing(true);
    try {
      const [monitoreoData, baseDatosData, usuariosData] = await Promise.all([
        fetchMonitoreoSheet(),
        fetchBaseDeDatosSheet(),
        syncUsuariosFromSheets()
      ]);

      // Blindaje contra condición de carrera: asegurar que cualquier OP creada localmente nunca se pierda
      const localOps = getLocalCreatedOps().filter(loc => !isOpDeleted(loc.op));

      // BLINDAJE INDUSTRIAL INTELIGENTE:
      // OPs y firmas consumidas en esta sesión en el navegador
      const consumedOps = new Set(getConsumedMonitoreoOps().map(o => o.trim().toUpperCase()));

      // Claves compuestas de órdenes existentes (OP + Referencia + Color)
      // para no confundir colchas distintas que comparten el mismo número de orden base
      const registeredColchaSignatures = new Set<string>();
      const activePendingOpDigits = new Set<string>();

      baseDatosData.forEach(b => {
        const opDigits = (b.op || '').replace(/\D/g, '');
        const refVal = (b.referencia || '').trim().toUpperCase();
        const colorVal = (b.color || '').trim().toUpperCase();
        if (opDigits) {
          registeredColchaSignatures.add(`${opDigits}__${refVal}__${colorVal}`);
          if (refVal) registeredColchaSignatures.add(`${opDigits}__${refVal}`);
          // Si está activa (en proceso, no finalizada), registrar dígitos para evitar duplicados en curso
          if (b.estado !== 'FINALIZADO') {
            activePendingOpDigits.add(opDigits);
          }
        }
      });

      localOps.forEach(l => {
        const opDigits = (l.op || '').replace(/\D/g, '');
        const refVal = (l.referencia || '').trim().toUpperCase();
        const colorVal = (l.color || '').trim().toUpperCase();
        if (opDigits) {
          registeredColchaSignatures.add(`${opDigits}__${refVal}__${colorVal}`);
          if (refVal) registeredColchaSignatures.add(`${opDigits}__${refVal}`);
          activePendingOpDigits.add(opDigits);
        }
      });

      const cleanMonitoreo = monitoreoData.filter(item => {
        const opVal = (item.op || '').trim().toUpperCase();
        if (!opVal) return false;
        const noPrefix = opVal.replace(/^OP-?/, '');
        const digits = opVal.replace(/\D/g, '');
        const itemRef = (item.referencia || '').trim().toUpperCase();
        const itemColor = (item.color || '').trim().toUpperCase();

        // 1. Si el usuario ya la procesó en esta sesión local
        if (
          consumedOps.has(opVal) ||
          consumedOps.has(noPrefix) ||
          (digits && consumedOps.has(digits)) ||
          (digits && itemRef && consumedOps.has(`${digits}__${itemRef}`)) ||
          (digits && itemRef && itemColor && consumedOps.has(`${digits}__${itemRef}__${itemColor}`))
        ) {
          return false;
        }

        // 2. Si ya existe exactamente esta misma combinación en BASE_DE_DATOS o localOps
        if (digits && itemRef && itemColor && registeredColchaSignatures.has(`${digits}__${itemRef}__${itemColor}`)) {
          return false;
        }
        if (digits && itemRef && !itemColor && registeredColchaSignatures.has(`${digits}__${itemRef}`)) {
          return false;
        }

        // 3. Si en Monitoreo no viene referencia pero la OP ya está activa en proceso
        if (!itemRef && digits && activePendingOpDigits.has(digits)) {
          return false;
        }

        return true;
      });
      setMonitoreoList(cleanMonitoreo);

      if (baseDatosData.length > 0) {
        // Exclude OPs that have been deleted by Edwin into history
        const activeOnly = baseDatosData.filter(item => !isOpDeleted(item.op));

        // Función auxiliar para determinar si dos colchas corresponden de manera 100% inequívoca a la misma muestra
        const isExactSameColcha = (a: SolicitudColcha, b: SolicitudColcha) => {
          if (a.id && b.id && a.id === b.id) return true;
          const aOp = (a.op || '').replace(/\D/g, '') || a.op.trim().toUpperCase();
          const bOp = (b.op || '').replace(/\D/g, '') || b.op.trim().toUpperCase();
          if (aOp !== bOp) return false;

          const aRef = (a.referencia || '').trim().toUpperCase().replace(/^(N\/A|S\/R|SR)$/i, '');
          const bRef = (b.referencia || '').trim().toUpperCase().replace(/^(N\/A|S\/R|SR)$/i, '');
          const aColor = (a.color || '').trim().toUpperCase();
          const bColor = (b.color || '').trim().toUpperCase();

          if (aRef && bRef) {
            if (aRef !== bRef) return false;
            if (aColor && bColor && aColor !== bColor) return false;
            return true;
          }
          if ((aRef && !bRef) || (!aRef && bRef)) return false;

          if (a.lote && b.lote && String(a.lote).trim().toUpperCase() !== String(b.lote).trim().toUpperCase()) {
            return false;
          }

          if (b.estado === 'FINALIZADO' && a.estado !== 'FINALIZADO') return false;
          if (a.estado === 'FINALIZADO' && b.estado !== 'FINALIZADO') return false;

          return true;
        };

        // Limpiar de localStorage localOps que ya están 100% confirmadas en Sheets
        localOps.forEach(loc => {
          const isConfirmed = activeOnly.some(rem => isExactSameColcha(loc, rem));
          if (isConfirmed) {
            removeLocalCreatedOp(loc.op, loc.referencia, loc.color);
          }
        });

        // Enriquecer todas las OPs remotas con fotos cacheadas y overrides de estado para que el polling de Sheets nunca las revierta
        const enrichedRemote: SolicitudColcha[] = activeOnly.map(remote => {
          const cached = getOpPhotosFromCache(remote.op);
          const override = getOpStatusOverride(remote.op);
          let f1 = remote.fotoMuestraUrl || cached?.foto1;
          let f2 = remote.fotoCalidadUrl || cached?.foto2;
          if (f1 && f2 && isSamePhoto(f1, f2)) {
            f1 = undefined;
          }

          const effEstado = (override && override.estado) ? override.estado : remote.estado;
          const effDictamen = (override && override.dictamen) ? override.dictamen : remote.dictamen;
          const effArea = (override && override.areaActual) ? override.areaActual : remote.areaActual;
          const effObsCal = (override && override.observacionesCalidad) ? override.observacionesCalidad : remote.observacionesCalidad;

          return {
            ...remote,
            estado: effEstado,
            dictamen: effDictamen,
            areaActual: effArea,
            observacionesCalidad: effObsCal,
            tieneRetraso: effEstado === 'FINALIZADO' ? false : remote.tieneRetraso,
            esRetrasoCritico: effEstado === 'FINALIZADO' ? false : remote.esRetrasoCritico,
            fotoMuestraUrl: f1,
            fotoCalidadUrl: f2,
            driveFolderUrl: remote.driveFolderUrl || cached?.folderUrl
          };
        });

        const mergedLive: SolicitudColcha[] = [...enrichedRemote];
        localOps.forEach(loc => {
          const cleanLocOp = (loc.op || '').replace(/\D/g, '') || loc.op.trim().toUpperCase();
          const remoteIdx = mergedLive.findIndex(m => isExactSameColcha(loc, m));

          const cached = getOpPhotosFromCache(cleanLocOp) || getOpPhotosFromCache(loc.op);
          if (remoteIdx === -1) {
            let f1 = loc.fotoMuestraUrl || cached?.foto1;
            let f2 = loc.fotoCalidadUrl || cached?.foto2;
            if (f1 && f2 && isSamePhoto(f1, f2)) {
              f1 = undefined;
            }
            mergedLive.unshift({
              ...loc,
              fotoMuestraUrl: f1,
              fotoCalidadUrl: f2,
              driveFolderUrl: loc.driveFolderUrl || cached?.folderUrl
            });
          } else {
            const remote = mergedLive[remoteIdx];
            let f1 = loc.fotoMuestraUrl || remote.fotoMuestraUrl || cached?.foto1;
            let f2 = loc.fotoCalidadUrl || remote.fotoCalidadUrl || cached?.foto2;
            if (f1 && f2 && isSamePhoto(f1, f2)) {
              f1 = undefined;
            }
            mergedLive[remoteIdx] = {
              ...remote,
              fotoMuestraUrl: f1,
              fotoCalidadUrl: f2,
              driveFolderUrl: loc.driveFolderUrl || remote.driveFolderUrl || cached?.folderUrl,
              observacionesCalidad: loc.observacionesCalidad || remote.observacionesCalidad
            };
          }
        });

        // Reintento resiliente automático en segundo plano para OPs locales aún no reflejadas en Sheets
        const unconfirmedLocalOps = localOps.filter(loc => !activeOnly.some(rem => isExactSameColcha(loc, rem)));

        if (unconfirmedLocalOps.length > 0) {
          unconfirmedLocalOps.forEach(pendingOp => {
            pushSolicitudToSheets(pendingOp).catch(() => {});
          });
        }

        setSolicitudes(mergedLive);
        saveCachedSolicitudes(mergedLive);

        // Sincronización automática de alertas activas hacia la página ALERTAS de Google Sheets (excluye FINALIZADO y EVALUADO Y ENVIADO)
        const delayedOps = mergedLive.filter(isOpEnAlertaSla);
        if (mergedLive.length > 0) {
          syncAllAlertasToSheets(delayedOps);
        }
      }

      // Mantener sincronizados los datos del usuario actual SIN cambiar de perfil arbitrariamente
      if (usuariosData && usuariosData.length > 0) {
        setCurrentUser(prevUser => {
          if (!prevUser) return null;
          const fresh = usuariosData.find(u => u.id.toLowerCase() === prevUser.id.toLowerCase());
          if (fresh) {
            try {
              localStorage.setItem('stf_colchas_user', JSON.stringify(fresh));
            } catch (e) {}
            return fresh;
          }
          return prevUser;
        });
      }
    } catch (err) {
      console.error("Error sincronizando base de datos en tiempo real:", err);
    } finally {
      if (!isBackground) setIsSyncing(false);
    }
  };

  const handleDeleteOp = async (solicitud: SolicitudColcha) => {
    // Al pulsar ELIMINAR en el perfil de ediaz, se ejecuta la eliminación de forma 100% automática e inmediata
    await executeDeleteOp(solicitud);
  };

  const executeDeleteOp = async (solicitud: SolicitudColcha) => {
    if (!solicitud) return;
    setConfirmDeleteOp(null);

    const adminName = currentUser ? `${currentUser.nombre} (${currentUser.rol || 'Administrador'})` : 'Edwin Diaz (Administrador)';
    addOpToDeletedHistory(solicitud, adminName);
    
    // Registro forense para SOPORTE TEC.
    auditService.logAction(
      currentUser || { id: 'admin', nombre: adminName, rol: 'ADMINISTRADOR', area: 'CALIDAD', email: '' },
      'ELIMINACION_OP',
      `Eliminación manual de orden ${solicitud.op}`,
      solicitud.op,
      {
        tela: solicitud.tela,
        lote: solicitud.lote,
        estado: solicitud.estado,
        inspector: solicitud.inspector
      }
    );
    
    const targetCleanOp = (solicitud.op || '').replace(/^OP-+/i, '').trim().toUpperCase();
    const targetDigits = (solicitud.op || '').replace(/\D/g, '');

    // 1. Eliminar inmediatamente del estado activo en memoria en 0ms
    setSolicitudes(prev => {
      const updated = prev.filter(s => {
        const sClean = (s.op || '').replace(/^OP-+/i, '').trim().toUpperCase();
        const sDigits = (s.op || '').replace(/\D/g, '');
        const isMatch = s.id === solicitud.id || 
                        (targetDigits !== '' && sDigits === targetDigits) || 
                        (targetCleanOp !== '' && sClean === targetCleanOp) ||
                        isOpDeleted(s.op);
        return !isMatch;
      });
      // Guardar lista filtrada en caché para evitar que reaparezca al recargar
      saveCachedSolicitudes(updated);
      return updated;
    });

    // 2. Limpiar de local created ops
    try {
      removeLocalCreatedOp(solicitud.op);
      if (solicitud.id) removeLocalCreatedOp(solicitud.id);
      if (targetCleanOp) removeLocalCreatedOp(targetCleanOp);
      if (targetDigits) removeLocalCreatedOp(targetDigits);
    } catch (e) {
      console.warn('Error clearing deleted op from local storage:', e);
    }
    


    // 4. Depuración en tiempo real de Google Sheets (ALERTAS y BASE_DE_DATOS)
    try {
      removeOpFromAlertasSheet(solicitud.op);
      deleteOpFromGoogleSheets(solicitud.op).catch(() => {});
    } catch (e) {}

    // 5. Feedback sonoro de éxito
    try {
      notificationService.playAlertSound('EXITO');
    } catch (e) {}
  };

  const handleFinalizarOp = (solicitud: SolicitudColcha, customDictamen?: DictamenType, customObs?: string) => {
    // REGLA INMUTABLE: La única forma de llevar una OP a FINALIZADO es que provenga del apartado EVALUADO Y ENVIADO
    if (solicitud.estado !== 'EVALUADO') {
      alert('⚠️ Acción restringida: Una orden solo puede ser llevada a FINALIZADO desde el nuevo apartado "EVALUADO Y ENVIADO".');
      return;
    }
    // Ejecución instantánea e inmediata a 0 ms
    executeFinalizarOp(solicitud, customDictamen, customObs);
  };

  const executeFinalizarOp = async (
    solicitud: SolicitudColcha,
    customDictamen?: DictamenType,
    customObs?: string
  ) => {
    const opNumber = solicitud.op;
    const auditorName = currentUser ? currentUser.nombre : 'COLFACTORY (FACTORY)';

    const finalDictamen = (customDictamen || solicitud.dictamen || 'APROBADO') as DictamenType;
    const finalObs = (customObs || solicitud.observacionesCalidad || `Orden evaluada, finalizada y liberada por ${auditorName}`).trim();

    // 1. Inmediatamente en 0 ms: Actualizar solicitudes en memoria y caché local
    let nextSolicitudes: SolicitudColcha[] = [];
    setSolicitudes(prev => {
      nextSolicitudes = prev.map(item => {
        const itemDigits = item.op.replace(/\D/g, '');
        const targetDigits = (opNumber || '').replace(/\D/g, '');
        const isMatch = item.id === solicitud.id || 
                        item.op.trim().toUpperCase() === opNumber.trim().toUpperCase() ||
                        (targetDigits !== '' && itemDigits === targetDigits);
        if (isMatch) {
          const { diasHabiles, horasHabiles } = calculateWorkingDays(item.fechaCreacion);
          return {
            ...item,
            estado: 'FINALIZADO' as SectorType,
            areaActual: 'CALIDAD PLANTA STF',
            dictamen: finalDictamen,
            diasHabiles,
            horasEnProceso: horasHabiles,
            tieneRetraso: false,
            esRetrasoCritico: false,
            fechaActualizacion: new Date().toISOString(),
            observacionesCalidad: finalObs
          };
        }
        return item;
      });
      saveCachedSolicitudes(nextSolicitudes);
      return nextSolicitudes;
    });

    // 2. Blindar estado en localStorage para que el polling de Sheets NUNCA lo revierta
    saveOpStatusOverride(opNumber, 'FINALIZADO', 'CALIDAD PLANTA STF', finalObs, finalDictamen);
    updateLocalOpStatus(solicitud.id, 'FINALIZADO', 'CALIDAD PLANTA STF', finalObs, finalDictamen);
    if (opNumber) {
      updateLocalOpStatus(opNumber, 'FINALIZADO', 'CALIDAD PLANTA STF', finalObs, finalDictamen);
    }

    // 3. Feedback auditivo y cierre de cualquier confirmación pendiente
    try {
      notificationService.playAlertSound('EXITO');
    } catch (e) {}
    setConfirmFinalizarOp(null);

    // Registro forense para SOPORTE TEC.
    auditService.logAction(
      currentUser || { id: 'factory', nombre: auditorName, rol: 'ADMINISTRADOR', area: 'LAVANDERÍA', email: '' },
      'DICTAMEN_CALIDAD',
      `Finalización y liberación inmediata de colcha ${opNumber} con veredicto ${finalDictamen}`,
      opNumber,
      { dictamen: finalDictamen, auditor: auditorName }
    );

    // AUTOMATIZACIÓN DE LÍNEA DE TIEMPO: Registrar cierre final y cálculo de lead time oficial
    if (opNumber) {
      opTimelineService.recordStageTransition(
        opNumber,
        solicitud.estado || 'EVALUADO',
        'FINALIZADO',
        auditorName,
        'CALIDAD PLANTA STF',
        finalObs,
        finalDictamen,
        solicitud.referencia,
        solicitud.tela
      ).catch(err => console.warn('Aviso: Cierre de timeline registrado localmente:', err));
    }

    // Depuración en tiempo real de la página ALERTAS de Google Sheets
    removeOpFromAlertasSheet(opNumber);

    // 4. Apertura automática INMEDIATA del modal de etiqueta térmica en Fase 2 (Finalizado)
    const finalizedColcha: SolicitudColcha = {
      ...solicitud,
      estado: 'FINALIZADO',
      dictamen: finalDictamen,
      observacionesCalidad: finalObs,
      areaActual: 'CALIDAD PLANTA STF'
    };
    setSelectedColchaPrinter(finalizedColcha);

    // 5. Sincronización en segundo plano con Google Sheets (No bloquea la UI en 0 ms)
    if (opNumber) {
      const cachedPhoto = getOpPhotosFromCache(opNumber);
      const photoToSend = solicitud.fotoCalidadUrl || cachedPhoto?.foto2 || '';
      const colObsToSend = solicitud.observacionesLavanderia || '';
      pushDictamenToSheets(opNumber, finalDictamen, auditorName, finalObs, photoToSend, colObsToSend)
        .then(dictRes => {
          if (dictRes && (dictRes.driveUrl || dictRes.folderUrl)) {
            updateLocalOpPhoto(opNumber, dictRes.driveUrl || photoToSend, true);
          }
        })
        .catch(err => {
          console.error("Error sincronizando dictamen final a Sheets en segundo plano:", err);
        });
    }
  };

  const handleRestoreOp = (restoredSol: SolicitudColcha) => {
    unmarkOpAsDeleted(restoredSol.op);
    setSolicitudes(prev => {
      const nextList = [restoredSol, ...prev.filter(s => s.op.trim().toUpperCase() !== restoredSol.op.trim().toUpperCase())];
      saveCachedSolicitudes(nextList);
      return nextList;
    });
    saveLocalCreatedOp(restoredSol);
    pushSolicitudToSheets(restoredSol).catch(() => {});
    notificationService.playAlertSound('EXITO');

    // Registro forense para SOPORTE TEC.
    auditService.logAction(
      currentUser || { id: 'admin', nombre: 'ADMINISTRADOR', rol: 'ADMINISTRADOR', area: 'CALIDAD', email: '' },
      'RESTAURACION_OP',
      `Restauración de orden previamente eliminada ${restoredSol.op}`,
      restoredSol.op,
      { tela: restoredSol.tela, lote: restoredSol.lote, estado: restoredSol.estado }
    );
  };

  const handleLogin = (user: UsuarioSTF) => {
    stopIntroSoundImmediately();
    setShowSplash(false);
    setCurrentUser(user);
    cleanUserUrlParam();
  };

  const handleLogout = () => {
    setCurrentUser(null);
    if (activeTab === 'soporte-auditoria') {
      setActiveTab('dashboard');
    }
    try {
      localStorage.removeItem('stf_colchas_user');
      sessionStorage.removeItem('stf_colchas_user');
    } catch (e) {}
    cleanUserUrlParam();
  };

  // 100% Dynamic KPI Calculations from the real Database rows
  const metrics: KpiMetrics = {
    totalHistorico: solicitudes.length,
    totalEnProceso: solicitudes.filter(s => s.estado !== 'FINALIZADO').length,
    preSolicitud: solicitudes.filter(s => s.estado === 'PRE_SOLICITUD').length,
    solicitados: solicitudes.filter(s => s.estado === 'SOLICITADO').length,
    lavanderia: solicitudes.filter(s => s.estado === 'LAVANDERIA').length,
    calidad: solicitudes.filter(s => s.estado === 'CALIDAD').length,
    evaluado: solicitudes.filter(s => s.estado === 'EVALUADO').length,
    finalizados: solicitudes.filter(s => s.estado === 'FINALIZADO').length
  };

  // New request submission
  const handleAddNewSolicitud = (nueva: SolicitudColcha) => {
    try {
      nueva.op = formatOpCode(nueva.op);
      if (currentUser) {
        nueva.inspector = currentUser.nombre;
      }
      // Desmarcar de historial de eliminadas
      unmarkOpAsDeleted(nueva.op);

      // Registro en auditoría forense para SOPORTE TEC.
      const auditUser: UsuarioSTF = currentUser || {
        id: 'operario',
        nombre: nueva.inspector || 'OPERARIO',
        rol: 'OPERARIO',
        area: nueva.estado === 'PRE_SOLICITUD' ? 'CALIDAD ZF' : 'CALIDAD',
        email: ''
      };
      auditService.logAction(
        auditUser,
        'CREACION_OP',
        `Creación y registro de orden ${nueva.op}`,
        nueva.op,
        {
          tela: nueva.tela,
          lote: nueva.lote,
          estadoInicial: nueva.estado,
          inspector: nueva.inspector,
          area: nueva.areaActual,
          observacion: nueva.observacionesLavanderia || ''
        }
      );

      // Save to persistent storage so it survives sync and reloads
      saveLocalCreatedOp(nueva);

      // INICIO AUTOMÁTICO DE LÍNEA DE TIEMPO: Registro de fecha y hora exacta de apertura
      opTimelineService.startTimelineForNewOp(
        nueva.op,
        nueva.referencia,
        nueva.tela,
        nueva.estado,
        nueva.inspector || currentUser?.nombre || 'OPERARIO STF',
        nueva.fechaCreacion,
        nueva.observacionesOperario || nueva.observacionesLavanderia || ''
      ).catch(err => console.warn('Aviso: Inicio de timeline registrado localmente:', err));

      setSolicitudes(prev => {
        const isMatch = (s: SolicitudColcha) => {
          if (s.id && nueva.id && s.id === nueva.id) return true;
          const sOp = (s.op.replace(/\D/g, '') || s.op.trim().toUpperCase());
          const nOp = (nueva.op.replace(/\D/g, '') || nueva.op.trim().toUpperCase());
          if (sOp !== nOp) return false;

          const sRef = (s.referencia || '').trim().toUpperCase().replace(/^(N\/A|S\/R|SR)$/i, '');
          const nRef = (nueva.referencia || '').trim().toUpperCase().replace(/^(N\/A|S\/R|SR)$/i, '');
          const sColor = (s.color || '').trim().toUpperCase();
          const nColor = (nueva.color || '').trim().toUpperCase();

          if (sRef && nRef) {
            return sRef === nRef && (!sColor || !nColor || sColor === nColor);
          }
          if ((sRef && !nRef) || (!sRef && nRef)) return false;

          if (s.lote && nueva.lote && String(s.lote).trim().toUpperCase() !== String(nueva.lote).trim().toUpperCase()) {
            return false;
          }
          return s.estado === nueva.estado;
        };
        const nextList = [nueva, ...prev.filter(s => !isMatch(s))];
        saveCachedSolicitudes(nextList);
        return nextList;
      });

      // Eliminar OP de la lista de Monitoreo en tiempo real manteniendo otras colchas de la misma OP
      setMonitoreoList(prev => prev.filter(item => {
        const itemOp = (item.op || '').replace(/\D/g, '') || (item.op || '').trim().toUpperCase();
        const nOp = nueva.op.replace(/\D/g, '') || nueva.op.trim().toUpperCase();
        if (itemOp !== nOp) return true;
        const itemRef = (item.referencia || '').trim().toUpperCase();
        const nRef = (nueva.referencia || '').trim().toUpperCase();
        const itemColor = (item.color || '').trim().toUpperCase();
        const nColor = (nueva.color || '').trim().toUpperCase();
        if (itemRef && nRef && itemRef === nRef && (!itemColor || !nColor || itemColor === nColor)) {
          return false;
        }
        if (!itemRef) return false;
        return true;
      }));
      markMonitoreoOpAsConsumed(nueva.op);
      const cleanDigitsNueva = nueva.op.replace(/\D/g, '');
      if (cleanDigitsNueva && nueva.referencia) {
        markMonitoreoOpAsConsumed(`${cleanDigitsNueva}__${nueva.referencia.trim().toUpperCase()}`);
        if (nueva.color) {
          markMonitoreoOpAsConsumed(`${cleanDigitsNueva}__${nueva.referencia.trim().toUpperCase()}__${nueva.color.trim().toUpperCase()}`);
        }
      }

      // Sincronización atómica hacia Google Sheets & Drive (BASE_DE_DATOS) en segundo plano
      pushSolicitudToSheets(nueva).then(res => {
        if (res && res.success) {
          if (res.driveUrl) {
            updateLocalOpPhoto(nueva.op, res.driveUrl, false);
            setSolicitudes(prev => prev.map(s => {
              const isTarget = s.id === nueva.id || (
                (s.op.replace(/\D/g, '') || s.op.trim().toUpperCase()) === (nueva.op.replace(/\D/g, '') || nueva.op.trim().toUpperCase()) &&
                (s.referencia || '').trim().toUpperCase() === (nueva.referencia || '').trim().toUpperCase() &&
                (s.color || '').trim().toUpperCase() === (nueva.color || '').trim().toUpperCase()
              );
              if (isTarget) {
                return { ...s, fotoMuestraUrl: res.driveUrl, driveFolderUrl: res.folderUrl };
              }
              return s;
            }));
          }
        } else {
          console.warn('Advertencia al registrar en Google Sheets:', res?.message);
        }
      }).catch(err => {
        console.error('Error sincronizando nueva solicitud con Google Sheets:', err);
      });

      // Navegación inmediata a Bandeja, activación del filtro de etapa y apertura de etiqueta térmica
      setStageFilter(nueva.estado);
      setSelectedColchaPrinter(nueva);
      setActiveTab('solicitudes');

      // Alerta sonora de éxito
      notificationService.playAlertSound('EXITO');
    } catch (e) {
      console.error('Error en handleAddNewSolicitud:', e);
      setStageFilter(nueva.estado);
      setSelectedColchaPrinter(nueva);
      setActiveTab('solicitudes');
    }
  };

  // Transfer stage confirmation
  const handleConfirmTransfer = async (
    solicitudId: string,
    nuevoEstado: SectorType,
    nuevaObservacion: string,
    dictamen?: DictamenType,
    fotoCalidad?: string
  ) => {
    const targetItem = solicitudes.find(s => s.id === solicitudId);
    const opNumber = targetItem ? targetItem.op : '';

    // REGLA INMUTABLE: Solo se permite transferir a 'FINALIZADO' si la OP proviene de 'EVALUADO'
    if (nuevoEstado === 'FINALIZADO' && targetItem && targetItem.estado !== 'EVALUADO') {
      alert('⚠️ Acción restringida: La orden solo puede ser llevada a FINALIZADO desde el apartado EVALUADO Y ENVIADO.');
      return;
    }

    if (nuevoEstado === 'FINALIZADO' && currentUser && !isFactoryUser(currentUser)) {
      alert('⚠️ Acción restringida: Únicamente el personal perteneciente a Factory (Colfactory / Lavandería / Admin) tiene autorización para finalizar órdenes.');
      return;
    }

    // Registro en auditoría forense para SOPORTE TEC.
    auditService.logAction(
      currentUser || { id: 'operario', nombre: 'OPERARIO STF', rol: 'OPERARIO', area: 'CALIDAD', email: '' },
      nuevoEstado === 'FINALIZADO' ? 'DICTAMEN_CALIDAD' : 'TRANSFERENCIA',
      nuevoEstado === 'FINALIZADO' 
        ? `Finalización y liberación de OP con veredicto ${dictamen || 'APROBADO'}`
        : `Transferencia de etapa: ${targetItem?.estado || 'INICIAL'} ➔ ${nuevoEstado}`,
      opNumber,
      {
        estadoAnterior: targetItem?.estado,
        estadoNuevo: nuevoEstado,
        observacion: nuevaObservacion,
        dictamen: dictamen,
        tieneFotoCalidad: !!fotoCalidad
      }
    );

    // AUTOMATIZACIÓN DE LÍNEA DE TIEMPO: Registrar entrada automática a la nueva área y medir permanencia previa
    if (opNumber) {
      opTimelineService.recordStageTransition(
        opNumber,
        targetItem?.estado || 'INICIAL',
        nuevoEstado,
        currentUser?.nombre || 'OPERARIO STF',
        currentUser?.area || '',
        nuevaObservacion,
        dictamen,
        targetItem?.referencia,
        targetItem?.tela
      ).catch(err => console.warn('Aviso: Transición de timeline registrada localmente:', err));
    }

    const areaMap: Record<SectorType, string> = {
      PRE_SOLICITUD: 'CALIDAD 2F / ATELIER',
      SOLICITADO: 'TRÁNSITO / DESPACHO',
      LAVANDERIA: 'LAVANDERÍA COLFACTORY ZF',
      CALIDAD: 'CALIDAD STF LABORATORIO',
      EVALUADO: 'EVALUADO Y ENVIADO',
      FINALIZADO: 'CALIDAD PLANTA STF'
    };

    let nextTransList: SolicitudColcha[] = [];
    setSolicitudes(prev => {
      nextTransList = prev.map(item => {
        const itemDigits = item.op.replace(/\D/g, '');
        const targetDigits = (opNumber || '').replace(/\D/g, '');
        const isMatch = item.id === solicitudId || 
                        item.op === solicitudId || 
                        (opNumber && item.op.trim().toUpperCase() === opNumber.trim().toUpperCase()) ||
                        (targetDigits !== '' && itemDigits === targetDigits);

        if (isMatch) {
          const updated = {
            ...item,
            estado: nuevoEstado,
            areaActual: areaMap[nuevoEstado],
            dictamen: (nuevoEstado === 'FINALIZADO' || nuevoEstado === 'EVALUADO') ? (dictamen || item.dictamen || 'APROBADO') : item.dictamen,
            fotoCalidadUrl: fotoCalidad || item.fotoCalidadUrl,
            fechaActualizacion: new Date().toISOString()
          };

          if (nuevaObservacion) {
            if (item.estado === 'LAVANDERIA' || nuevoEstado === 'LAVANDERIA') {
              updated.observacionesLavanderia = nuevaObservacion;
            } else if (nuevoEstado === 'FINALIZADO' || nuevoEstado === 'CALIDAD' || nuevoEstado === 'EVALUADO') {
              updated.observacionesCalidad = nuevaObservacion;
            }
          }

          const { diasHabiles, horasHabiles, tieneRetraso, esRetrasoCritico } = calculateWorkingDays(item.fechaCreacion);
          updated.diasHabiles = diasHabiles;
          updated.horasEnProceso = horasHabiles;
          updated.tieneRetraso = nuevoEstado === 'FINALIZADO' ? false : tieneRetraso;
          updated.esRetrasoCritico = nuevoEstado === 'FINALIZADO' ? false : esRetrasoCritico;

          return updated;
        }
        return item;
      });
      saveCachedSolicitudes(nextTransList);
      return nextTransList;
    });

    if (opNumber) {
      saveOpStatusOverride(opNumber, nuevoEstado, areaMap[nuevoEstado], nuevaObservacion, dictamen);
    }
    updateLocalOpStatus(solicitudId, nuevoEstado, areaMap[nuevoEstado], nuevaObservacion, dictamen);
    if (opNumber) {
      updateLocalOpStatus(opNumber, nuevoEstado, areaMap[nuevoEstado], nuevaObservacion, dictamen);
    }
    if (fotoCalidad) {
      updateLocalOpPhoto(solicitudId, fotoCalidad, true);
      if (opNumber) {
        updateLocalOpPhoto(opNumber, fotoCalidad, true);
      }
    }
    if (nuevoEstado === 'EVALUADO' && fotoCalidad && opNumber) {
      pushOpPhotoToSheets(opNumber, fotoCalidad, true).catch(err => {
        console.warn('Error sincronizando foto en Evaluado a Sheets:', err);
      });
    }

    // Depurar de la hoja ALERTAS cuando pasa a EVALUADO Y ENVIADO o FINALIZADO
    if ((nuevoEstado === 'FINALIZADO' || nuevoEstado === 'EVALUADO') && opNumber) {
      removeOpFromAlertasSheet(opNumber);
    }

    // Alertas sonoras y sincronización con Google Sheets
    if (nuevoEstado === 'FINALIZADO') {
      try {
        notificationService.playAlertSound('EXITO');
      } catch (e) {}

      // Automatización: Abrir de inmediato el modal de impresión de la etiqueta final (Fase 2 / Finalizado) en 0 ms
      const finalizedItem = nextTransList.find(s => s.id === solicitudId || s.op === opNumber) || targetItem;
      if (finalizedItem) {
        const finalizedColcha: SolicitudColcha = {
          ...finalizedItem,
          estado: 'FINALIZADO',
          dictamen: dictamen || finalizedItem.dictamen || 'APROBADO',
          observacionesCalidad: nuevaObservacion || finalizedItem.observacionesCalidad || '',
          fotoCalidadUrl: fotoCalidad || finalizedItem.fotoCalidadUrl,
          areaActual: 'CALIDAD PLANTA STF'
        };
        setSelectedColchaPrinter(finalizedColcha);
      }

      // Sincronización en segundo plano con Google Sheets
      if (opNumber && dictamen) {
        const localOps = getLocalCreatedOps();
        const localMatch = localOps.find(l => l.id === solicitudId || l.op.replace(/\D/g, '') === opNumber.replace(/\D/g, ''));
        const photoToSend = fotoCalidad || targetItem?.fotoCalidadUrl || localMatch?.fotoCalidadUrl;
        const colObsToSend = targetItem?.observacionesLavanderia || localMatch?.observacionesLavanderia || '';
        pushDictamenToSheets(opNumber, dictamen, currentUser?.nombre || 'AUDITOR STF', nuevaObservacion, photoToSend, colObsToSend)
          .then(dictRes => {
            if (dictRes && dictRes.driveUrl) {
              updateLocalOpPhoto(opNumber, dictRes.driveUrl, true);
              setSolicitudes(prev => prev.map(s => {
                if (s.id === solicitudId || (s.op.replace(/\D/g, '') || s.op.trim().toUpperCase()) === (opNumber.replace(/\D/g, '') || opNumber.trim().toUpperCase())) {
                  return { ...s, fotoCalidadUrl: dictRes.driveUrl };
                }
                return s;
              }));
            }
          })
          .catch(err => {
            console.error("Error sincronizando dictamen a Sheets en segundo plano:", err);
          });
      }
    } else {
      notificationService.playAlertSound('TRANSFERENCIA');
      if (opNumber) {
        const isFromLav = targetItem?.estado === 'LAVANDERIA';
        const isToLav = nuevoEstado === 'LAVANDERIA';
        const colObs = (isFromLav || isToLav) ? nuevaObservacion : targetItem?.observacionesLavanderia;
        pushTransferToSheets(
          opNumber, 
          nuevoEstado, 
          currentUser?.nombre || 'OPERARIO STF', 
          nuevaObservacion,
          targetItem?.estado,
          colObs,
          dictamen,
          fotoCalidad
        ).catch(err => {
          console.warn('Error sincronizando transferencia a Sheets en segundo plano:', err);
        });
      }
    }
  };

  // Update photo handler
  const handleUpdateOpPhoto = async (solicitudId: string, photoUrl: string, isCalidad?: boolean) => {
    let targetOpNumber = '';
    const cleanIdDigits = String(solicitudId).replace(/\D/g, '');

    // 1. Actualización inmediata en memoria en 0 ms
    setSolicitudes(prev => prev.map(item => {
      const cleanItemDigits = item.op.replace(/\D/g, '');
      const isMatch = item.id === solicitudId || 
                      item.op === solicitudId || 
                      (cleanIdDigits !== '' && cleanItemDigits === cleanIdDigits);
      if (isMatch) {
        targetOpNumber = item.op;
        const updated = isCalidad
          ? { ...item, fotoCalidadUrl: photoUrl }
          : { ...item, fotoMuestraUrl: photoUrl };
        if (selectedColchaDetail && (selectedColchaDetail.id === item.id || selectedColchaDetail.op === item.op)) {
          setSelectedColchaDetail(updated);
        }
        return updated;
      }
      return item;
    }));

    if (!targetOpNumber) {
      targetOpNumber = solicitudId;
    }

    // Persistir de inmediato en caché local
    saveOpPhotosToCache(targetOpNumber, isCalidad ? { foto2: photoUrl } : { foto1: photoUrl });
    updateLocalOpPhoto(targetOpNumber, photoUrl, isCalidad);

    // Registro en auditoría forense para SOPORTE TEC.
    auditService.logAction(
      currentUser || { id: 'operario', nombre: 'OPERARIO STF', rol: 'OPERARIO', area: 'CALIDAD', email: '' },
      'ACTUALIZACION_FOTO',
      `Carga/actualización de ${isCalidad ? 'Foto Calidad (Post-Lavado)' : 'Foto Muestra Inicial'}`,
      targetOpNumber,
      { tipoFoto: isCalidad ? 'CALIDAD' : 'MUESTRA' }
    );

    // Sincronizar en segundo plano con Google Sheets & Google Drive
    const res = await pushOpPhotoToSheets(targetOpNumber, photoUrl, isCalidad);
    const driveUrl = isCalidad ? (res.foto2 || res.driveUrl) : (res.foto1 || res.driveUrl);
    if (driveUrl) {
      setSolicitudes(prev => prev.map(item => {
        if (item.op === targetOpNumber || item.id === solicitudId) {
          const updated = isCalidad
            ? { ...item, fotoCalidadUrl: driveUrl, driveFolderUrl: res.folderUrl || item.driveFolderUrl }
            : { ...item, fotoMuestraUrl: driveUrl, driveFolderUrl: res.folderUrl || item.driveFolderUrl };
          if (selectedColchaDetail && (selectedColchaDetail.id === item.id || selectedColchaDetail.op === item.op)) {
            setSelectedColchaDetail(updated);
          }
          return updated;
        }
        return item;
      }));
    }
  };

  // Manejador de actualización general de OP (edición de observaciones y fotos prenda terminada)
  const handleUpdateOp = (updated: SolicitudColcha) => {
    setSolicitudes(prev => prev.map(item => (item.id === updated.id || item.op === updated.op) ? { ...item, ...updated } : item));
    if (selectedColchaDetail && (selectedColchaDetail.id === updated.id || selectedColchaDetail.op === updated.op)) {
      setSelectedColchaDetail(prev => prev ? { ...prev, ...updated } : null);
    }
  };

  // COMPONENTE DE CARGA RÁPIDA (FALLBACK DE SUSPENSE)
  const ViewLoadingFallback = (
    <div className="flex flex-col items-center justify-center min-h-[50vh] py-16">
      <div className="w-9 h-9 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
      <span className="text-xs font-mono text-zinc-400">Cargando vista...</span>
    </div>
  );

  // SI ACCEDE A LA VISTA PÚBLICA DE ALERTAS SLA -> MOSTRAR VISTA SIN LOGIN
  if (isPublicAlertsView) {
    if (publicOpNumber) {
      return (
        <Suspense fallback={ViewLoadingFallback}>
          <PublicOpView
            opNumber={publicOpNumber}
            solicitudes={solicitudes}
            isSyncing={isSyncing}
            onRefreshData={() => loadAllLiveData(false)}
            onGoToLogin={() => {
              setPublicOpNumber(null);
              setIsPublicAlertsView(false);
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              url.searchParams.delete('tab');
              url.searchParams.delete('op');
              window.history.replaceState({}, '', url.pathname);
            }}
            isDarkMode={isDarkMode}
            onToggleTheme={() => setIsDarkMode(prev => !prev)}
            onBackToAlerts={() => setPublicOpNumber(null)}
            onOpenInApp={(targetOp) => {
              setPublicOpNumber(null);
              setIsPublicAlertsView(false);
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              url.searchParams.delete('tab');
              url.searchParams.delete('op');
              window.history.replaceState({}, '', url.pathname);
              setActiveTab('solicitudes');
              const found = solicitudes.find(s => isMatchingOp(s.op, targetOp));
              if (found) {
                handleLocateInBandeja(found);
              }
            }}
          />
        </Suspense>
      );
    }

    return (
      <Suspense fallback={ViewLoadingFallback}>
        <PublicAlertsView
          solicitudes={solicitudes}
          isSyncing={isSyncing}
          onRefreshData={() => loadAllLiveData(false)}
          onSelectOp={(op) => setPublicOpNumber(op)}
          onGoToLogin={() => {
            setIsPublicAlertsView(false);
            setPublicOpNumber(null);
            const url = new URL(window.location.href);
            url.searchParams.delete('view');
            url.searchParams.delete('tab');
            window.history.replaceState({}, '', url.pathname);
          }}
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode(prev => !prev)}
        />
      </Suspense>
    );
  }

  // SI ACCEDE POR CÓDIGO QR PÚBLICO A UNA OP ESPECÍFICA -> MOSTRAR VISTA DE TRAZABILIDAD SIN LOGIN
  if (publicOpNumber) {
    return (
      <Suspense fallback={ViewLoadingFallback}>
        <PublicOpView
          opNumber={publicOpNumber}
          solicitudes={solicitudes}
          isSyncing={isSyncing}
          onRefreshData={() => loadAllLiveData(false)}
          onGoToLogin={() => {
            setPublicOpNumber(null);
            const url = new URL(window.location.href);
            url.searchParams.delete('view');
            url.searchParams.delete('op');
            window.history.replaceState({}, '', url.pathname);
          }}
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode(prev => !prev)}
          onOpenInApp={(targetOp) => {
            setPublicOpNumber(null);
            const url = new URL(window.location.href);
            url.searchParams.delete('view');
            url.searchParams.delete('op');
            window.history.replaceState({}, '', url.pathname);
            setActiveTab('solicitudes');
            const found = solicitudes.find(s => isMatchingOp(s.op, targetOp));
            if (found) {
              handleLocateInBandeja(found);
            }
          }}
        />
      </Suspense>
    );
  }

  // ANIMACIÓN INTRO CINEMATOGRÁFICA CON SONIDO (SOLO 1 VEZ POR APERTURA DEL SISTEMA, MÁXIMO 4 SEGUNDOS)
  if (showSplash && !publicOpNumber && !isPublicAlertsView) {
    return <SplashScreen onFinish={handleSplashFinish} durationMs={4000} />;
  }

  // IF NOT AUTHENTICATED -> SHOW LOGIN SCREEN
  if (!currentUser) {
    return (
      <LoginScreen 
        onLoginSuccess={handleLogin} 
        onReplayIntro={() => {
          allowReplayIntroSound();
          setShowSplash(true);
        }}
      />
    );
  }

  // Cálculo dinámico para insignias del menú lateral (Sidebar) — excluye FINALIZADO y EVALUADO Y ENVIADO
  const alertCount = solicitudes.filter(isOpEnAlertaSla).length;
  const liveCumplimientoPct = (() => {
    if (solicitudes.length > 0) {
      const sinRetraso = solicitudes.filter(s => s.estado === 'FINALIZADO' || !s.tieneRetraso).length;
      return Math.round((sinRetraso / solicitudes.length) * 100);
    }
    return 73;
  })();

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? 'dark bg-[#06080c] text-zinc-100' : 'bg-[#f4f5f7] text-zinc-900'}`}>
      
      {/* Estructura unificada: Menú Lateral Izquierdo desplegado automáticamente en desktop */}
      <div className="flex min-h-screen w-full relative">
        {/* ESPACIADOR EN DESKTOP PARA EL SIDEBAR FIJO (Garantiza que el contenido no quede tapado por aside fixed) */}
        <div 
          className={`shrink-0 hidden lg:block transition-all duration-300 pointer-events-none ${
            isSidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64 xl:w-72'
          }`} 
          aria-hidden="true" 
        />

        {/* SIDEBAR IZQUIERDO */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setIsMobileSidebarOpen(false);
          }}
          totalHistorico={solicitudes.length}
          alertCount={alertCount}
          liveCumplimientoPct={liveCumplimientoPct}
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode(!isDarkMode)}
          onLogout={handleLogout}
          currentUser={currentUser}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebarCollapse}
        />

        {/* CONTENEDOR DERECHO CON HEADER Y VISTAS */}
        <div className="flex-1 flex flex-col min-w-0 transition-all duration-300">
          <Header
            currentUser={currentUser}
            isDarkMode={isDarkMode}
            onToggleTheme={() => setIsDarkMode(!isDarkMode)}
            onLogout={handleLogout}
            showBackButton={activeTab !== 'solicitudes' && activeTab !== 'dashboard'}
            onBackToDashboard={() => setActiveTab('solicitudes')}
            onOpenProfileDirectory={() => setIsProfileDirectoryOpen(true)}
            onOpenChat={() => setActiveTab('chat')}
            onOpenAuditoria={() => setActiveTab('soporte-auditoria')}
            onOpenQrScanner={() => setShowQrScanner(true)}
            onOpenKpiReport={() => setIsReporteComiteOpen(true)}
            chatUnreadCount={chatUnreadCount}
            isSyncing={isSyncing}
            onManualSync={handleManualSync}
            totalOpsCount={solicitudes.length}
            onToggleMobileMenu={() => setIsMobileSidebarOpen(true)}
          />

          {/* Main Content Area: Ocupa todo el ancho restante sin espacios muertos */}
          <main className="flex-1 w-full px-2 sm:px-4 lg:px-6 py-2.5 sm:py-4 space-y-4 sm:space-y-6">
        
        {/* VIEW 1: CLEAN LANDING DASHBOARD */}
        {activeTab === 'dashboard' && (
          <CleanLandingView
            metrics={metrics}
            solicitudes={solicitudes}
            currentUser={currentUser}
            onNavigate={(tab) => setActiveTab(tab)}
            onSelectArea={(areaKey) => setSelectedAreaForModal(areaKey)}
            onOpenKpiReport={() => setIsReporteComiteOpen(true)}
          />
        )}

        {/* VIEW 2: NUEVA SOLICITUD */}
        {activeTab === 'nueva-solicitud' && (
          <div className="animate-in fade-in duration-200">
            <SolicitudForm
              monitoreoList={monitoreoList}
              currentUser={currentUser}
              solicitudes={solicitudes}
              onCancel={() => setActiveTab('dashboard')}
              onSubmit={handleAddNewSolicitud}
              onRefreshMonitoreo={() => loadAllLiveData(false)}
              isSyncing={isSyncing}
            />
          </div>
        )}

        {/* VIEW 3: BANDEJA DE SOLICITUDES */}
        {activeTab === 'solicitudes' && (
          <BandejaView
            solicitudes={solicitudes}
            metrics={metrics}
            currentUser={currentUser}
            initialStageFilter={stageFilter}
            onTransfer={(item) => setSelectedColchaTransfer(item)}
            onDirectTransfer={handleConfirmTransfer}
            onViewDetail={(item) => setSelectedColchaDetail(item)}
            onPrint={(item) => setSelectedColchaPrinter(item)}
            onDelete={handleDeleteOp}
            onFinalizar={handleFinalizarOp}
            onUpdateOp={handleUpdateOp}
            onOpenQrScanner={() => setShowQrScanner(true)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {/* VIEW 4: BASE DE DATOS MAESTRA */}
        {activeTab === 'base-datos' && (
          <Suspense fallback={ViewLoadingFallback}>
            <MasterTable
              solicitudes={solicitudes}
              currentUser={currentUser}
              onSync={loadAllLiveData}
              isSyncing={isSyncing}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onViewDetail={(item) => setSelectedColchaDetail(item)}
              onPrint={(item) => setSelectedColchaPrinter(item)}
              onTransfer={(item) => setSelectedColchaTransfer(item)}
              onFinalizarOp={handleFinalizarOp}
              onDeleteOp={handleDeleteOp}
              onOpRestored={handleRestoreOp}
            />
          </Suspense>
        )}

        {/* VIEW 5: ALERTAS Y SLA */}
        {activeTab === 'alertas' && (
          <SlaAlertsList
            solicitudes={solicitudes}
            currentUser={currentUser}
            onViewDetail={(item) => setSelectedColchaDetail(item)}
            onFinalizarOp={handleFinalizarOp}
            onDeleteOp={handleDeleteOp}
            onOpenUserDirectory={() => setIsProfileDirectoryOpen(true)}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onSyncWithSheets={() => loadAllLiveData(false)}
          />
        )}

        {/* VIEW 6: LÍNEA DE TIEMPO (TIMELINE AUDIT) */}
        {activeTab === 'timeline' && (
          <Suspense fallback={ViewLoadingFallback}>
            <TimelineView
              solicitudes={solicitudes}
              metrics={metrics}
              onViewDetail={(item) => setSelectedColchaDetail(item)}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          </Suspense>
        )}

        {/* VIEW 7: ESTADÍSTICAS (MÉTRICAS, MESES, APROBACIÓN & RECHAZADOS) */}
        {activeTab === 'estadisticas' && (
          <Suspense fallback={ViewLoadingFallback}>
            <EstadisticasView
              solicitudes={solicitudes}
              metrics={metrics}
              currentUser={currentUser}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onViewDetail={(item) => setSelectedColchaDetail(item)}
              onSyncSheets={() => loadAllLiveData(false)}
              isSyncing={isSyncing}
            />
          </Suspense>
        )}

        {/* VIEW: CUMPLIMIENTO & COBERTURA EN TIEMPO REAL */}
        {activeTab === 'cumplimiento' && (
          <Suspense fallback={ViewLoadingFallback}>
            <CumplimientoView
              solicitudes={solicitudes}
              metrics={metrics}
              currentUser={currentUser}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onViewDetail={(item) => setSelectedColchaDetail(item)}
            />
          </Suspense>
        )}

        {/* VIEW 8: CHAT CORPORATIVO EN TIEMPO REAL (ESTILO WHATSAPP) */}
        {activeTab === 'chat' && (
          <div className="animate-in fade-in duration-200">
            <Suspense fallback={ViewLoadingFallback}>
              <WhatsAppChatView
                currentUser={currentUser}
                solicitudes={solicitudes}
                isDarkMode={isDarkMode}
                onViewOpDetail={(opCode) => {
                  const match = solicitudes.find(s => isMatchingOp(s.op, opCode));
                  if (match) setSelectedColchaDetail(match);
                }}
                onPrintOp={(opCode) => {
                  const match = solicitudes.find(s => isMatchingOp(s.op, opCode));
                  if (match) setSelectedColchaPrinter(match);
                }}
              />
            </Suspense>
          </div>
        )}

        {/* VIEW 9: AUDITORÍA & HISTORIAL INTELIGENTE EN TIEMPO REAL (EXCLUSIVO PERFIL SOPORTE TÉCNICO) */}
        {activeTab === 'soporte-auditoria' && isSoporteUser(currentUser) && (
          <div className="animate-in fade-in duration-200">
            <Suspense fallback={ViewLoadingFallback}>
              <SoporteAuditoriaView
                currentUser={currentUser}
                solicitudes={solicitudes}
                kpiMetrics={metrics}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onViewOpDetail={(item) => setSelectedColchaDetail(item)}
                isDarkMode={isDarkMode}
              />
            </Suspense>
          </div>
        )}

        {/* VIEW 10: RESPALDO PROFESIONAL SQL POSTGRESQL (EXCLUSIVO PERFIL SOPORTE TÉCNICO) */}
        {activeTab === 'sql-backup' && isSoporteUser(currentUser) && (
          <div className="animate-in fade-in duration-200 space-y-5">
            <Suspense fallback={ViewLoadingFallback}>
              <SqlBackupPanel
                currentUser={currentUser}
                solicitudes={solicitudes}
                isDarkMode={isDarkMode}
              />
            </Suspense>
          </div>
        )}

        {/* VIEW 11: MANUAL DE OPERACIONES & CENTRO DE AYUDA INTERNO */}
        {activeTab === 'manual-uso' && (
          <div className="animate-in fade-in duration-200">
            <Suspense fallback={ViewLoadingFallback}>
              <ManualUsoView
                currentUser={currentUser}
                solicitudes={solicitudes}
                metrics={metrics}
              />
            </Suspense>
          </div>
        )}

      </main>
        </div>
      </div>

      {/* AREA OPs POPUP MODAL */}
      <AreaOpsModal
        areaKey={selectedAreaForModal}
        solicitudes={solicitudes}
        currentUser={currentUser}
        onClose={() => setSelectedAreaForModal(null)}
        onViewDetail={(colcha) => {
          setSelectedAreaForModal(null);
          setSelectedColchaDetail(colcha);
        }}
        onTransfer={(colcha) => {
          setSelectedAreaForModal(null);
          setSelectedColchaTransfer(colcha);
        }}
        onFinalizar={(colcha) => {
          setSelectedAreaForModal(null);
          handleFinalizarOp(colcha);
        }}
      />

      {/* THERMAL PRINTER LABEL MODAL (100MM X 100MM) */}
      {selectedColchaPrinter && (
        <Suspense fallback={null}>
          <ThermalPrinterModal
            colcha={selectedColchaPrinter}
            onClose={() => setSelectedColchaPrinter(null)}
          />
        </Suspense>
      )}

      {/* TRANSFER MODAL */}
      <TransferModal
        solicitud={selectedColchaTransfer}
        currentUser={currentUser}
        onClose={() => setSelectedColchaTransfer(null)}
        onConfirmTransfer={handleConfirmTransfer}
      />

      {/* DETAIL MODAL WITH DIRECT PHOTO ATTACHMENT */}
      <OpDetailModal
        solicitud={selectedColchaDetail}
        onClose={() => setSelectedColchaDetail(null)}
        onOpenPrintModal={(item) => setSelectedColchaPrinter(item)}
        onUpdatePhoto={handleUpdateOpPhoto}
      />

      {/* USER PROFILES DIRECTORY MODAL */}
      <UserProfileModal
        isOpen={isProfileDirectoryOpen}
        currentUser={currentUser}
        onClose={() => setIsProfileDirectoryOpen(false)}
        onSelectUser={handleLogin}
      />

      {/* DELETE OP CONFIRMATION MODAL (EDWIN ADMINISTRADOR) */}
      {confirmDeleteOp && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in select-none">
          <div className="bg-white dark:bg-[#0e090a] border-2 border-rose-600 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-zinc-950 dark:text-white animate-in zoom-in-95">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-500 shrink-0 shadow-md">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black uppercase text-rose-600 dark:text-rose-400 font-mono">
                    ¿Eliminar OP-{confirmDeleteOp.op.replace(/^OP-+/i, '').trim()}?
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-rose-500 text-white uppercase">
                    ADMIN EDWIN
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono mt-0.5">
                  Ref: {confirmDeleteOp.referencia} • {confirmDeleteOp.tela}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 space-y-2 font-mono">
              <div className="flex items-center justify-between text-[11px] pb-1 border-b border-zinc-200 dark:border-zinc-800">
                <span>Fase actual:</span>
                <span className="font-black text-amber-600 dark:text-amber-400 uppercase">{confirmDeleteOp.estado.replace('_', ' ')}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] pb-1 border-b border-zinc-200 dark:border-zinc-800">
                <span>Metraje / Rollos:</span>
                <span className="font-bold">{confirmDeleteOp.rollos} Rollos ({confirmDeleteOp.rollos * 85} Mt)</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-1 leading-relaxed">
                ⚠️ Al eliminarla, esta orden saldrá de inmediato de la bandeja de trabajo activa y se archivará en el <strong>Historial de OPs Eliminadas</strong> (pestaña Base de Datos), donde Edwin podrá <strong>Recuperarla</strong> con un solo clic.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOp(null)}
                className="px-4 py-2.5 rounded-2xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="button"
                onClick={() => executeDeleteOp(confirmDeleteOp)}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs font-mono uppercase flex items-center gap-2 transition cursor-pointer shadow-lg shadow-rose-600/30 active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                <span>SÍ, ELIMINAR OP</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINALIZAR OP CONFIRMATION MODAL */}
      {confirmFinalizarOp && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in select-none">
          <div className="bg-white dark:bg-[#080f0c] border-2 border-emerald-500 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-zinc-950 dark:text-white animate-in zoom-in-95">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 shadow-md">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black uppercase text-emerald-600 dark:text-emerald-400 font-mono">
                    ¿Finalizar {confirmFinalizarOp.op.startsWith('OP-') ? confirmFinalizarOp.op : `OP-${confirmFinalizarOp.op}`}?
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-emerald-500 text-black uppercase">
                    LIBERACIÓN
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono mt-0.5">
                  Ref: {confirmFinalizarOp.referencia} • {confirmFinalizarOp.tela}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 space-y-2 font-mono">
              <div className="flex items-center justify-between text-[11px] pb-1 border-b border-zinc-200 dark:border-zinc-800">
                <span>Fase actual:</span>
                <span className="font-black text-amber-600 dark:text-amber-400 uppercase">{confirmFinalizarOp.estado.replace('_', ' ')}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] pb-1 border-b border-zinc-200 dark:border-zinc-800">
                <span>Destino:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 uppercase">FINALIZADOS (LIBERADA / APROBADA)</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-1 leading-relaxed">
                ✅ Al finalizar, esta orden se marcará como <strong>LIBERADA / APROBADA</strong>, se trasladará a la sección de <strong>Finalizados</strong> y se actualizará automáticamente tanto en el sistema como en la base de datos de Google Sheets.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmFinalizarOp(null)}
                className="px-4 py-2.5 rounded-2xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="button"
                onClick={() => executeFinalizarOp(confirmFinalizarOp)}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-black font-black text-xs font-mono uppercase flex items-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-500/30 active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>SÍ, FINALIZAR OP</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 9. MODAL ESCÁNER QR DE PISO DE PLANTA Y RECEPCIÓN RÁPIDA */}
      {showQrScanner && (
        <Suspense fallback={null}>
          <QrScannerModal
            isOpen={showQrScanner}
            onClose={() => setShowQrScanner(false)}
            solicitudes={solicitudes}
            currentUser={currentUser}
            onDirectTransfer={handleConfirmTransfer}
            onFinalizar={(colcha) => handleFinalizarOp(colcha)}
            onViewDetail={(colcha) => setSelectedColchaDetail(colcha)}
            onLocateInBandeja={(colcha) => handleLocateInBandeja(colcha)}
            onOpenEditarFinalizada={(colcha) => setEditingOpFinalizada(colcha)}
          />
        </Suspense>
      )}

      {/* 10. MODAL EDICIÓN DE OP FINALIZADA Y PRENDA TERMINADA */}
      {editingOpFinalizada && (
        <Suspense fallback={null}>
          <EditarOpFinalizadaModal
            solicitud={editingOpFinalizada}
            isOpen={Boolean(editingOpFinalizada)}
            onClose={() => setEditingOpFinalizada(null)}
            currentUser={currentUser}
            onSuccess={(updated) => {
              handleUpdateOp({
                ...editingOpFinalizada,
                observacionesLavanderia: updated.observacionesLavanderia,
                observacionesCalidad: updated.observacionesCalidad,
                fotoPrendaTerminada1Url: updated.fotoPrenda1 || editingOpFinalizada.fotoPrendaTerminada1Url,
                fotoPrendaTerminada2Url: updated.fotoPrenda2 || editingOpFinalizada.fotoPrendaTerminada2Url,
                driveFolderUrl: updated.folderUrl || editingOpFinalizada.driveFolderUrl
              });
              setEditingOpFinalizada(null);
            }}
          />
        </Suspense>
      )}

      {/* 11. MODAL REPORTE DE KPI GERENCIAL EN PDF / EXCEL (EXCLUSIVO ADMINISTRADOR EDWIN) */}
      {isReporteComiteOpen && (
        <Suspense fallback={null}>
          <ReporteComiteModal
            isOpen={isReporteComiteOpen}
            onClose={() => setIsReporteComiteOpen(false)}
            solicitudes={solicitudes}
            currentUser={currentUser}
          />
        </Suspense>
      )}

    </div>
  );
}
export default App;
