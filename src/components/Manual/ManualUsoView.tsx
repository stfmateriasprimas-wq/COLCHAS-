import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  User,
  Layers,
  Eye,
  Download,
  Printer,
  Video,
  PlusCircle,
  Camera,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  CheckCircle2,
  Lock,
  Trash2,
  ExternalLink,
  KeyRound,
  Home,
  Database,
  AlertTriangle,
  Clock,
  BarChart3,
  Target,
  RefreshCw
} from 'lucide-react';
import { UsuarioSTF, isAdminUser, isSoporteUser, isLavanderiaUser } from '../../services/authService';
import { SolicitudColcha, KpiMetrics } from '../../types';
import { ROLE_GUIDES } from '../Auth/ManualOperacionModal';
import { MANUAL_CHAPTERS_FULL, ManualSubFigure } from '../../data/manualCapitulosData';
import { ManualImageZoomViewer } from './ManualImageZoomViewer';

interface ManualUsoViewProps {
  currentUser: UsuarioSTF | null;
  solicitudes?: SolicitudColcha[];
  metrics?: KpiMetrics;
}

const VIDEO_STORAGE_KEY = 'stf_colchas_manual_drive_videos_v1';
const OFFICIAL_PDF_URL = '/MANUAL_DE_USO_STF_COLCHAS.pdf?v=20261207';
const OFFICIAL_PDF_FILENAME = 'MANUAL_DE_USO_STF_COLCHAS.pdf';

const CHAPTER_ICONS: Record<string, React.ReactNode> = {
  'cap-1': <KeyRound className="w-4 h-4" />,
  'cap-2': <Home className="w-4 h-4" />,
  'cap-3': <Layers className="w-4 h-4" />,
  'cap-4': <Database className="w-4 h-4" />,
  'cap-5': <AlertTriangle className="w-4 h-4" />,
  'cap-6': <Clock className="w-4 h-4" />,
  'cap-7': <BarChart3 className="w-4 h-4" />,
  'cap-8': <Target className="w-4 h-4" />
};

function toDriveEmbedUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  if (!clean) return '';
  const match = clean.match(/\/file\/d\/([^/]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/file/d/${match[1]}/preview`;
  }
  const idParam = clean.match(/[?&]id=([^&]+)/);
  if (idParam && idParam[1]) {
    return `https://drive.google.com/file/d/${idParam[1]}/preview`;
  }
  return clean;
}

export const ManualUsoView: React.FC<ManualUsoViewProps> = ({
  currentUser,
  solicitudes = [],
  metrics
}) => {
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [showRoleDrawer, setShowRoleDrawer] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('CALIDAD_PLANTA');
  const [lightboxFigure, setLightboxFigure] = useState<ManualSubFigure | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Videos instructivos vinculados por capítulo en Google Drive
  const [driveVideos, setDriveVideos] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(VIDEO_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [isEditingVideo, setIsEditingVideo] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState('');

  const currentChapter = MANUAL_CHAPTERS_FULL[activeChapterIdx] || MANUAL_CHAPTERS_FULL[0];
  const selectedRole = ROLE_GUIDES.find((r) => r.id === selectedRoleId) || ROLE_GUIDES[0];

  const hasLiveStats = Boolean(currentUser && metrics);
  const delayedCount = solicitudes.filter((s) => s.tieneRetraso && s.estado !== 'FINALIZADO').length;
  const cumplimientoPct =
    solicitudes.length > 0
      ? Math.round(
          (solicitudes.filter((s) => s.estado === 'FINALIZADO' || !s.tieneRetraso).length /
            solicitudes.length) *
            1000
        ) / 10
      : 100;

  const isAdmin = isAdminUser(currentUser);
  const isSoporte = isSoporteUser(currentUser);
  const isLav = isLavanderiaUser(currentUser);

  const modeLabel = !currentUser
    ? 'MODO CONSULTA PÚBLICA (COLCHAS STF)'
    : isAdmin
    ? 'MODO ADMINISTRADOR (COLCHAS STF)'
    : isSoporte
    ? 'MODO SOPORTE TÉCNICO (TI STF)'
    : isLav
    ? 'MODO LAVANDERÍA (COLFACTORY ZF)'
    : `MODO ${currentUser?.rol || 'OPERATIVO'} (COLCHAS STF)`;

  const currentVideoUrl = driveVideos[currentChapter.id] || '';

  useEffect(() => {
    setIsEditingVideo(false);
    setVideoUrlInput(driveVideos[currentChapter.id] || '');
  }, [activeChapterIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxFigure) {
        setLightboxFigure(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxFigure]);

  // Descarga garantizada del PDF oficial de 24 páginas (documento oficial corporativo)
  const handleExportOfficialPdf = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      const res = await fetch(OFFICIAL_PDF_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('No se pudo obtener el PDF');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = OFFICIAL_PDF_FILENAME;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    } catch {
      window.open(OFFICIAL_PDF_URL, '_blank', 'noopener,noreferrer');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleSaveVideoLink = (e: React.FormEvent) => {
    e.preventDefault();
    const embedUrl = toDriveEmbedUrl(videoUrlInput);
    const updated = { ...driveVideos };
    if (embedUrl) {
      updated[currentChapter.id] = embedUrl;
    } else {
      delete updated[currentChapter.id];
    }
    setDriveVideos(updated);
    try {
      localStorage.setItem(VIDEO_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    setIsEditingVideo(false);
  };

  const handleRemoveVideo = () => {
    const updated = { ...driveVideos };
    delete updated[currentChapter.id];
    setDriveVideos(updated);
    setVideoUrlInput('');
    try {
      localStorage.setItem(VIDEO_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto space-y-4 pb-12 animate-in fade-in duration-300 select-none">
      {/* ================================================================== */}
      {/* 1. CABECERA SUPERIOR + PÍLDORAS DE ESTADO EN VIVO                  */}
      {/* ================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-1">
        <div>
          <h1
            style={{ fontFamily: 'var(--font-sans)' }}
            className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900 dark:text-white flex flex-wrap items-center gap-1.5"
          >
            <span>Manual de Operaciones &amp; Centro de Ayuda</span>
            <span className="text-zinc-400">·</span>
            <span className="text-indigo-600 dark:text-indigo-400">STF GROUP</span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Guía oficial operativa para {currentUser?.rol || 'el equipo'}: control de calidad textil, trazabilidad OP, etiquetado QR e indicadores SLA / OTIF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasLiveStats && metrics ? (
            <>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {metrics.totalHistorico} OPs Registradas
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {delayedCount} En Riesgo SLA
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-800 dark:text-zinc-100 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                Cumplimiento Global: {cumplimientoPct}%
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-zinc-200 text-[11px] font-bold text-zinc-700 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                8 Capítulos Oficiales
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-zinc-200 text-[11px] font-bold text-zinc-700 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                29 Capturas 4K
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-zinc-200 text-[11px] font-bold text-zinc-800 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                Manual STF v2.7
              </span>
            </>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* 2. TARJETA BANNER DE PERFIL Y ACCIONES OFICIALES                   */}
      {/* ================================================================== */}
      <div className="bg-white dark:bg-[#0c1017] border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200/90 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-[11px] font-extrabold tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>{modeLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-800">
              <User className="w-3.5 h-3.5 text-zinc-500" />
              <span>
                {currentUser ? `${currentUser.nombre} (${currentUser.id})` : 'Acceso Previo al Login'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-800">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span>
                {hasLiveStats && metrics
                  ? `Supervisión de ${metrics.totalEnProceso} OPs Activas`
                  : 'Guía Completa de 8 Módulos'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Sheets Conectado</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowRoleDrawer((v) => !v)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              showRoleDrawer
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/60 dark:border-indigo-500/50 dark:text-indigo-300'
                : 'bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-zinc-500" />
            <span>Ver Guía por Rol</span>
          </button>

          <button
            type="button"
            onClick={handleExportOfficialPdf}
            disabled={isDownloadingPdf}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-extrabold flex items-center gap-2 transition shadow-md shadow-indigo-500/25 cursor-pointer disabled:opacity-70"
            title="Descargar Manual Oficial de Usuario en PDF (24 páginas ilustradas)"
          >
            {isDownloadingPdf ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{isDownloadingPdf ? 'Descargando PDF...' : 'Exportar Manual PDF Oficial'}</span>
          </button>

          <a
            href={OFFICIAL_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold flex items-center gap-1.5 transition"
            title="Abrir el PDF oficial en nueva pestaña para imprimir"
          >
            <Printer className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300" />
            <span>Imprimir</span>
          </a>
        </div>
      </div>

      {/* PANEL DESPLEGABLE: GUÍA POR ROL */}
      {showRoleDrawer && (
        <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 rounded-2xl p-4 space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ROLE_GUIDES.map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => setSelectedRoleId(role.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  selectedRole.id === role.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-indigo-200/80 dark:border-zinc-700 hover:bg-indigo-100/60'
                }`}
              >
                {role.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-zinc-900 dark:text-white">{selectedRole.label}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
                  IDs: {selectedRole.ids}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold">
                  {selectedRole.stage}
                </span>
              </div>
              <p className="text-zinc-700 dark:text-zinc-300">{selectedRole.summary}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 shrink-0">
              {selectedRole.rules.map((r, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-indigo-200/70 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  {r}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* 3. BARRA HORIZONTAL DE PESTAÑAS DE CAPÍTULOS (1 A 8)               */}
      {/* ================================================================== */}
      <div className="w-full overflow-x-auto pb-1.5 custom-scroll">
        <div className="inline-flex items-center gap-2 min-w-full">
          {MANUAL_CHAPTERS_FULL.map((ch, idx) => {
            const isActive = idx === activeChapterIdx;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChapterIdx(idx)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer shrink-0 border ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-600 shadow-md shadow-indigo-500/25'
                    : 'bg-white dark:bg-[#0c1017] text-zinc-700 dark:text-zinc-300 border-zinc-200/90 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:text-indigo-700'
                }`}
              >
                <span className={isActive ? 'text-white' : 'text-zinc-400'}>
                  {CHAPTER_ICONS[ch.id]}
                </span>
                <span>
                  {idx + 1}. {ch.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================== */}
      {/* 4. TARJETA DE VIDEO INSTRUCTIVO · GOOGLE DRIVE                     */}
      {/* ================================================================== */}
      <div className="bg-white dark:bg-[#0c1017] border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-md mb-1">
                <Lock className="w-2.5 h-2.5" />
                <span>Video Instructivo · Google Drive</span>
              </span>
              <h3
                style={{ fontFamily: 'var(--font-sans)' }}
                className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white tracking-tight"
              >
                Video Instructivo de {activeChapterIdx + 1}. {currentChapter.shortTitle}
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Espacio listo para reproducir el video interno desde Google Drive sin salir del aplicativo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentVideoUrl && (
              <button
                type="button"
                onClick={handleRemoveVideo}
                className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer"
                title="Quitar video vinculado"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsEditingVideo((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer shadow-sm shadow-indigo-500/20"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{currentVideoUrl ? 'Cambiar Video Drive' : 'Vincular Video Drive'}</span>
            </button>
          </div>
        </div>

        {isEditingVideo && (
          <form onSubmit={handleSaveVideoLink} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <input
              type="url"
              value={videoUrlInput}
              onChange={(e) => setVideoUrlInput(e.target.value)}
              placeholder="Pega aquí el enlace compartido de Google Drive (ej. https://drive.google.com/file/d/.../view)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
              required
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
            >
              Guardar Video
            </button>
            <button
              type="button"
              onClick={() => setIsEditingVideo(false)}
              className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
          </form>
        )}

        {currentVideoUrl && !isEditingVideo && (
          <div className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-black aspect-video max-h-[420px] w-full">
            <iframe
              src={currentVideoUrl}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
              title={`Video instructivo ${currentChapter.shortTitle}`}
            />
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* 5. ENCABEZADO DEL CAPÍTULO ACTUAL                                  */}
      {/* ================================================================== */}
      <div className="bg-white dark:bg-[#0c1017] border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
          {CHAPTER_ICONS[currentChapter.id]}
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-400">
            {currentChapter.kicker}
          </div>
          <h2
            style={{ fontFamily: 'var(--font-sans)' }}
            className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-white mt-0.5"
          >
            {currentChapter.title}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
            {currentChapter.lead}
          </p>
        </div>
      </div>

      {/* ================================================================== */}
      {/* 6. TODAS LAS SUB-SECCIONES COMPLETAS DEL CAPÍTULO (EXACTAS AL PDF) */}
      {/* ================================================================== */}
      <div className="space-y-4">
        {currentChapter.subsections.map((sub) => (
          <article
            key={sub.id}
            className="bg-white dark:bg-[#0c1017] border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4"
          >
            {/* Título y párrafos de la sub-sección */}
            <div className="space-y-2">
              <h3
                style={{ fontFamily: 'var(--font-sans)' }}
                className="text-sm sm:text-base font-bold tracking-tight text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800 pb-2"
              >
                {sub.heading}
              </h3>
              {sub.paragraphs.map((p, idx) => (
                <p key={idx} className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {p}
                </p>
              ))}
            </div>

            {/* Capturas reales de esta sub-sección (Ancho completo, máxima resolución, clic para Zoom 4K) */}
            {sub.figures && sub.figures.length > 0 && (
              <div className="space-y-4">
                {sub.figures.map((fig) => (
                  <div
                    key={fig.tag}
                    className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div
                      onClick={() => setLightboxFigure(fig)}
                      className="relative w-full bg-zinc-950/5 dark:bg-zinc-950 overflow-hidden cursor-zoom-in group"
                      title="Clic para abrir en Visor 4K con Zoom y Arrastre Libre"
                    >
                      <img
                        src={fig.src}
                        alt={fig.title}
                        loading="lazy"
                        className="w-full h-auto block transition duration-300 group-hover:scale-[1.006]"
                      />
                      {/* Píldora Oscura Flotante Superior Derecha */}
                      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-1.5 z-10">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-[11px] font-bold shadow-lg backdrop-blur-md border border-white/15 max-w-[68vw] sm:max-w-md truncate">
                          <Camera className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                          <span className="truncate">
                            {fig.tag} - {fig.title}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxFigure(fig);
                          }}
                          className="p-2 rounded-xl bg-slate-900/90 hover:bg-indigo-600 text-white shadow-lg border border-white/15 transition cursor-pointer"
                          title="Abrir Visor 4K con Zoom y Arrastre"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Indicador sutil al pasar el cursor */}
                      <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/85 text-white text-[10.5px] font-semibold backdrop-blur-md border border-white/15 shadow-md">
                          <Maximize2 className="w-3 h-3 text-sky-400" />
                          <span>Clic para hacer Zoom</span>
                        </span>
                      </div>
                    </div>
                    <div className="px-4 py-3 border-t border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#0c1017] text-xs">
                      <span className="font-mono font-black text-indigo-600 dark:text-indigo-400 uppercase mr-2">
                        {fig.tag}
                      </span>
                      <span className="text-zinc-600 dark:text-zinc-300">{fig.caption}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tarjetas de Especificaciones Numeradas (1, 2, 3, 4) */}
            {sub.specs && sub.specs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sub.specs.map((sp) => (
                  <div
                    key={sp.num}
                    className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/90 dark:border-zinc-800 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-white tracking-tight">
                      <span className="w-5 h-5 rounded-md bg-zinc-900 dark:bg-indigo-600 text-amber-300 dark:text-white flex items-center justify-center text-[10px] font-mono font-black shrink-0">
                        {sp.num}
                      </span>
                      <span>{sp.title}</span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">{sp.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Tabla Corporativa (ej. Modalidades de Autenticación) */}
            {sub.table && (
              <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-zinc-900 text-white">
                      {sub.table.headers.map((h, i) => (
                        <th key={i} className="px-3.5 py-2.5 font-bold uppercase tracking-wider text-[10.5px]">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {sub.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="even:bg-zinc-50 dark:even:bg-zinc-900/40">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3.5 py-3 align-top leading-relaxed ${
                              cIdx === 0
                                ? 'font-bold text-zinc-900 dark:text-white whitespace-nowrap'
                                : 'text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Lista de Pasos Numerados */}
            {sub.steps && sub.steps.length > 0 && (
              <ol className="space-y-2.5">
                {sub.steps.map((st) => (
                  <li
                    key={st.badge}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-zinc-50/80 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800 text-xs"
                  >
                    <span className="w-6 h-6 rounded-full bg-zinc-900 dark:bg-indigo-600 text-white font-mono font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {st.badge}
                    </span>
                    <div className="text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      <strong className="text-zinc-900 dark:text-white">{st.title}: </strong>
                      {st.desc}
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {/* Nota Operativa / de Seguridad */}
            {sub.note && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 border-l-4 border-l-amber-500 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-extrabold">{sub.note.title}: </strong>
                  <span>{sub.note.text}</span>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* ================================================================== */}
      {/* 7. NAVEGACIÓN INFERIOR ENTRE CAPÍTULOS                             */}
      {/* ================================================================== */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={activeChapterIdx <= 0}
          onClick={() => {
            setActiveChapterIdx(Math.max(0, activeChapterIdx - 1));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="px-4 py-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-50 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Capítulo Anterior</span>
        </button>

        <a
          href={OFFICIAL_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          <span>Ver PDF Oficial completo (24 páginas)</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <button
          type="button"
          disabled={activeChapterIdx >= MANUAL_CHAPTERS_FULL.length - 1}
          onClick={() => {
            setActiveChapterIdx(Math.min(MANUAL_CHAPTERS_FULL.length - 1, activeChapterIdx + 1));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 shadow-sm"
        >
          <span>Siguiente Capítulo</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* VISOR 4K ULTRA HD CON ZOOM, ARRASTRE LIBRE Y RESET 1:1 */}
      <ManualImageZoomViewer
        image={lightboxFigure}
        onClose={() => setLightboxFigure(null)}
      />
    </div>
  );
};
