import React, { useState, useEffect, useMemo } from 'react';
import { 
  MessageSquare, AlertTriangle, Users, CheckCircle2, 
  ExternalLink, X, Layers, Sparkles, Copy, Check
} from 'lucide-react';
import { SolicitudColcha } from '../../types';
import { isOpEnAlertaSla } from '../../services/slaCalculator';
import { 
  UsuarioSTF, 
  getUsuariosList, 
  subscribeUsuariosList, 
  syncUsuariosFromSheets,
  formatWhatsAppNumber 
} from '../../services/authService';
import { isMatchingOp } from '../../services/googleSheetsService';
import { STFLogo } from '../Common/STFLogo';

export interface DestinatarioWhatsApp {
  id: string;
  nombre: string;
  rol: string;
  area: string;
  telefono: string; // Formato con código país: +57 300 123 4567
  whatsappDigits?: string; // Solo números para wa.me (ej: 573116795548)
}

interface WhatsAppEmergencyAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  solicitudes?: SolicitudColcha[];
  currentUser?: UsuarioSTF | null;
}

export const WhatsAppEmergencyAlertModal: React.FC<WhatsAppEmergencyAlertModalProps> = ({
  isOpen,
  onClose,
  solicitudes = [],
  currentUser
}) => {
  const [usuarios, setUsuarios] = useState<UsuarioSTF[]>(getUsuariosList);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('TODOS');
  const [selectedOpMotivo, setSelectedOpMotivo] = useState<string>('GENERAL');
  const [customOpText, setCustomOpText] = useState<string>('');
  const [detalleAdicional, setDetalleAdicional] = useState<string>('');
  const [copiedPreview, setCopiedPreview] = useState<boolean>(false);
  const [sentCount, setSentCount] = useState<number>(0);
  const [justSent, setJustSent] = useState<boolean>(false);
  const [lastSentUrl, setLastSentUrl] = useState<string>('');

  // Subscribe to real-time user updates & sync from Google Sheets
  useEffect(() => {
    const unsub = subscribeUsuariosList((latest) => {
      setUsuarios(latest);
    });
    if (isOpen) {
      syncUsuariosFromSheets();
    }
    return unsub;
  }, [isOpen]);

  // Dynamic Destinatarios list from Google Sheets
  const destinatarios: DestinatarioWhatsApp[] = useMemo(() => {
    return usuarios.map(u => {
      const phoneInfo = formatWhatsAppNumber(u.telefono || u.whatsapp || '');
      return {
        id: u.id,
        nombre: u.nombre,
        rol: u.rol,
        area: u.area,
        telefono: phoneInfo.display || (u.telefono || '+57 300 000 0000'),
        whatsappDigits: phoneInfo.cleanDigits || (u.whatsapp || '')
      };
    });
  }, [usuarios]);

  // Active OPs in delay or alert (excluye FINALIZADO y EVALUADO Y ENVIADO)
  const opsEnAlerta = useMemo(() => {
    return solicitudes.filter(isOpEnAlertaSla);
  }, [solicitudes]);

  // Extraer número de OP objetivo si se seleccionó o digitó
  const activeTargetOp = useMemo(() => {
    let target = '';
    if (selectedOpMotivo && selectedOpMotivo !== 'GENERAL' && selectedOpMotivo !== 'SIN_OP') {
      const match = selectedOpMotivo.match(/OP-?(\d+)/i) || selectedOpMotivo.match(/(\d{4,})/);
      if (match && match[1]) target = match[1];
    }
    if (!target && customOpText.trim()) {
      const match = customOpText.match(/OP-?(\d+)/i) || customOpText.match(/(\d{4,})/);
      if (match && match[1]) target = match[1];
    }
    return target;
  }, [selectedOpMotivo, customOpText]);

  // Datos de la OP seleccionada
  const activeOpData = useMemo(() => {
    if (!activeTargetOp) return null;
    return solicitudes.find(s => isMatchingOp(s.op, activeTargetOp)) || null;
  }, [solicitudes, activeTargetOp]);

  // RENDER CONDICIONAL SI EL MODAL NO ESTÁ ABIERTO (TODOS LOS HOOKS YA FUERON EJECUTADOS)
  if (!isOpen) return null;

  // Helper: Clean phone number to pure digits
  const cleanPhoneNumber = (phone: string, digitsFallback?: string): string => {
    if (digitsFallback && digitsFallback.trim()) {
      return digitsFallback.replace(/\D/g, '');
    }
    const clean = phone.replace(/\D/g, '');
    if (clean.length === 10 && clean.startsWith('3')) {
      return `57${clean}`;
    }
    return clean;
  };

  // Helper: Format Motivo text
  const getMotivoLabel = (): string => {
    if (activeOpData) {
      return `OP-${activeOpData.op.replace(/^OP-?/i, '')} (${activeOpData.referencia} • ${activeOpData.tela})`;
    }
    if (selectedOpMotivo === 'GENERAL') {
      return `Reporte Consolidado de Alertas SLA (${opsEnAlerta.length} OPs)`;
    }
    if (selectedOpMotivo === 'SIN_OP') {
      return customOpText.trim() ? customOpText.trim() : 'Sin OP / Motivo General';
    }
    return selectedOpMotivo;
  };

  // Helper: Build Direct Link (100% Público y accesible sin contraseña)
  const buildDirectMagicLink = (): string => {
    const origin = typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost') && !window.location.origin.includes('127.0.0.1')
      ? window.location.origin 
      : 'https://colchas.vercel.app';

    if (activeTargetOp) {
      return `${origin}/?op=${encodeURIComponent(activeTargetOp)}&view=public`;
    }
    return `${origin}/?view=alertas`;
  };

  // Helper: Build WhatsApp formatted message (Con membrete oficial corporativo y enlace de acceso directo)
  const buildWhatsAppMessage = (recipientName: string, recipientId?: string): string => {
    const now = new Date();
    const formattedDate = now.toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    const formattedTime = now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    const magicLink = buildDirectMagicLink();
    const issuerName = currentUser?.nombre ? `${currentUser.nombre} (${currentUser.rol || 'STF'})` : 'EDWIN DIAZ (ADMINISTRADOR)';

    let msg = `━━━━━━━━━━━━━━━━━━━━\n`;
    msg += `🏢 *STF GROUP S.A.*\n`;
    msg += `*STUDIO F  •  ELA  •  STUDIO F MAN*\n`;
    msg += `*Control de Calidad & Trazabilidad*\n`;
    msg += `━━━━━━━━━━━━━━━━━━━━\n`;
    msg += `🔴 *ALERTA COLCHAS - STF GROUP* 🔴\n`;
    msg += `🚨 *NOTIFICACIÓN DE EMERGENCIA* 🚨\n`;
    msg += `━━━━━━━━━━━━━━━━━━━━\n`;
    msg += `👤 *Destinatario:* ${recipientName}\n`;

    if (activeOpData) {
      const cleanOp = activeOpData.op.replace(/^OP-?/i, '');
      const diasRetraso = Math.max(0, activeOpData.diasHabiles - 3);
      msg += `📋 *OP:* OP-${cleanOp}\n`;
      msg += `📌 *Referencia:* ${activeOpData.referencia}\n`;
      msg += `🧵 *Tela:* ${activeOpData.tela}${activeOpData.color ? ` (${activeOpData.color})` : ''}\n`;
      msg += `📍 *Área Actual:* ${activeOpData.areaActual || activeOpData.estado}\n`;
      msg += `⏱️ *Tiempo en Proceso:* ${activeOpData.diasHabiles} días hábiles (+${diasRetraso}d retraso)\n`;
      if (activeOpData.inspector) {
        msg += `👷 *Inspector:* ${activeOpData.inspector}\n`;
      }
    } else {
      const countSol = opsEnAlerta.filter(s => s.estado === 'SOLICITADO').length;
      const countLav = opsEnAlerta.filter(s => s.estado === 'LAVANDERIA').length;
      const countPre = opsEnAlerta.filter(s => s.estado === 'PRE_SOLICITUD').length;
      const countCal = opsEnAlerta.filter(s => s.estado === 'CALIDAD').length;

      msg += `📋 *Reporte:* ${getMotivoLabel()}\n`;
      msg += `⚠️ *Total OPs en Retraso SLA:* ${opsEnAlerta.length} órdenes\n`;
      msg += `📊 *Distribución por Área:*\n`;
      msg += `   • Tránsito / Solicitados: ${countSol}\n`;
      msg += `   • Lavandería ZF: ${countLav}\n`;
      msg += `   • Atelier / Pre-Solicitud: ${countPre}\n`;
      msg += `   • Calidad Lab: ${countCal}\n`;
    }

    if (detalleAdicional.trim()) {
      msg += `📝 *Detalle:* ${detalleAdicional.trim()}\n`;
    }

    msg += `📢 *Emitido por:* ${issuerName}\n`;
    msg += `📅 *Fecha:* ${formattedDate}, ${formattedTime}\n`;
    msg += `━━━━━━━━━━━━━━━━━━━━\n`;

    if (activeOpData) {
      const cleanOp = activeOpData.op.replace(/^OP-?/i, '');
      msg += `🔗 *ACCESO DIRECTO A LA OP-${cleanOp}:*\n`;
      msg += `👉 ${magicLink}\n`;
      msg += `_(Toca el enlace para ver la orden técnica, pruebas y fotos sin contraseña)_\n`;
    } else {
      msg += `🔗 *ACCESO DIRECTO AL REPORTE DE LAS OPs:*\n`;
      msg += `👉 ${magicLink}\n`;
      msg += `_(Toca el enlace para ver las ${opsEnAlerta.length} OPs retrasadas y sus fotos sin contraseña)_\n`;
    }

    msg += `━━━━━━━━━━━━━━━━━━━━\n`;
    msg += `⚠️ _Por favor atender esta notificación con máxima prioridad en la línea de producción._`;

    return msg;
  };

  // Helper: Build Direct WhatsApp URL
  const buildWhatsAppUrl = (
    phone: string, 
    recipientName: string, 
    recipientId?: string, 
    digitsFallback?: string
  ): { appUrl: string; webUrl: string; apiUrl: string } => {
    const cleanPhone = cleanPhoneNumber(phone, digitsFallback);
    const message = buildWhatsAppMessage(recipientName, recipientId);
    const encoded = encodeURIComponent(message);
    return {
      appUrl: `whatsapp://send?phone=${cleanPhone}&text=${encoded}`,
      webUrl: `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encoded}`,
      apiUrl: `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encoded}`
    };
  };

  // Single or Broadcast WhatsApp trigger
  const handleSendWhatsApp = () => {
    const isMobile = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (selectedRecipientId === 'TODOS') {
      // Modo difusión masiva: cada destinatario recibe su mensaje una sola vez
      const generalMsg = buildWhatsAppMessage('Equipo de Planta STF');
      try {
        navigator.clipboard.writeText(generalMsg);
      } catch (err) {
        console.warn('Error al copiar al portapapeles:', err);
      }

      destinatarios.forEach((dest, idx) => {
        setTimeout(() => {
          const { apiUrl } = buildWhatsAppUrl(dest.telefono, dest.nombre, dest.id, dest.whatsappDigits);
          window.open(apiUrl, '_blank');
        }, idx * 600);
      });
      setSentCount(destinatarios.length);
      setJustSent(true);
      setTimeout(() => setJustSent(false), 12000);
    } else {
      const dest = destinatarios.find(d => d.id === selectedRecipientId);
      if (dest) {
        const { apiUrl } = buildWhatsAppUrl(dest.telefono, dest.nombre, dest.id, dest.whatsappDigits);
        const msg = buildWhatsAppMessage(dest.nombre, dest.id);
        try {
          navigator.clipboard.writeText(msg);
        } catch (err) {
          console.warn('Error al copiar al portapapeles:', err);
        }

        setLastSentUrl(apiUrl);

        if (isMobile) {
          // En móviles redirige directamente a la app WhatsApp
          window.location.href = apiUrl;
        } else {
          // En escritorio: abrir una sola vez en nueva pestaña para no duplicar el mensaje en WhatsApp Desktop o Web
          window.open(apiUrl, '_blank');
        }

        setSentCount(prev => prev + 1);
        setJustSent(true);
        setTimeout(() => setJustSent(false), 12000);
      }
    }
  };

  // Copy Preview Message to Clipboard
  const handleCopyMessage = () => {
    const targetUser = selectedRecipientId === 'TODOS' 
      ? undefined 
      : destinatarios.find(d => d.id === selectedRecipientId);
    const targetName = targetUser ? targetUser.nombre : 'Equipo de Planta STF';
    const targetId = targetUser ? targetUser.id : undefined;
    const msg = buildWhatsAppMessage(targetName, targetId);
    navigator.clipboard.writeText(msg);
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 2500);
  };

  const previewUser = selectedRecipientId === 'TODOS'
    ? destinatarios[0]
    : destinatarios.find(d => d.id === selectedRecipientId);
  const previewName = selectedRecipientId === 'TODOS'
    ? `Todos los Destinatarios (${destinatarios.length} Contactos)`
    : (previewUser?.nombre || 'Destinatario');
  const previewId = selectedRecipientId === 'TODOS' ? undefined : previewUser?.id;
  const previewPhone = previewUser ? cleanPhoneNumber(previewUser.telefono, previewUser.whatsappDigits) : '573116795548';

  return (
    <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0c1017] border-2 border-emerald-500/80 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-zinc-950 dark:text-white font-sans animate-in zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="p-5 sm:p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 shadow-lg shadow-emerald-500/20">
              <MessageSquare className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black uppercase tracking-wide font-mono text-zinc-950 dark:text-white">
                  ALERTAS DE EMERGENCIA POR WHATSAPP
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-emerald-500 text-black uppercase">
                  AUTO-LOGIN DIRECTO
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Envío instantáneo sincronizado con la hoja <strong>USUARIOS</strong> (Columna F).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 custom-scroll">
          
          {/* 1. SELECTOR DE DESTINATARIOS */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                DESTINATARIO DE LA ALERTA:
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-normal">
                {destinatarios.length} contactos en Google Sheets
              </span>
            </label>

            <select
              value={selectedRecipientId}
              onChange={(e) => setSelectedRecipientId(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 focus:border-emerald-500 rounded-2xl px-4 py-3 text-xs sm:text-sm font-mono font-bold text-zinc-950 dark:text-white cursor-pointer shadow-inner"
            >
              <option value="TODOS" className="bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-400 font-black py-2">
                📢 Enviar a Todos ({destinatarios.length} Usuarios Registrados en Google Sheets)
              </option>
              <optgroup label="── Contactos Registrados en Base de Datos (Columna F WhatsApp) ──" className="bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300">
                {destinatarios.map((dest) => (
                  <option key={dest.id} value={dest.id} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white py-1">
                    {dest.nombre} ({dest.telefono}) - {dest.area} [{dest.rol}]
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* 2. SELECTOR DE OP / MOTIVO DE ALERTA */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                ORDEN DE PRODUCCIÓN / MOTIVO DE ALERTA:
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-normal">
                Opcional
              </span>
            </label>

            <select
              value={selectedOpMotivo}
              onChange={(e) => setSelectedOpMotivo(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 focus:border-emerald-500 rounded-2xl px-4 py-3 text-xs sm:text-sm font-mono font-bold text-zinc-950 dark:text-white cursor-pointer shadow-inner"
            >
              <option value="GENERAL" className="bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-400 font-bold">
                📊 Reporte Consolidado de Alertas SLA ({opsEnAlerta.length} OPs Retrasadas)
              </option>
              <option value="SIN_OP" className="bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300">
                Sin OP / Motivo General
              </option>
              
              {/* OPs in Alert */}
              {opsEnAlerta.length > 0 && (
                <optgroup label="── OPs con Retraso SLA Activo (>3 Días) ──" className="bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400">
                  {opsEnAlerta.map((op) => (
                    <option key={op.id} value={`OP-${op.op}`} className="bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400">
                      🚨 OP-{op.op} • Ref: {op.referencia} • {op.tela} (+{Math.max(0, op.diasHabiles - 3)}d Retraso en {op.areaActual || op.estado})
                    </option>
                  ))}
                </optgroup>
              )}

              {/* Standard Reasons */}
              <optgroup label="── Motivos Estándar de Emergencia ──" className="bg-white dark:bg-zinc-900 text-amber-700 dark:text-amber-400">
                <option value="OP Retrasada en Lavandería - Requiere Agilización Urgente">
                  ⚠️ OP Retrasada en Lavandería - Requiere Agilización Urgente
                </option>
                <option value="OP Retenido por Calidad / Muestra no Conforme">
                  🛑 OP Retenido por Calidad / Muestra no Conforme
                </option>
                <option value="Falta de Insumos / Tela para Prueba de Colchas">
                  📦 Falta de Insumos / Tela para Prueba de Colchas
                </option>
                <option value="Mantenimiento Urgente en Maquinaria de Lavandería">
                  🔧 Mantenimiento Urgente en Maquinaria de Lavandería
                </option>
                <option value="OP Aprobada - Lista para Despacho a Colecciones">
                  ✅ OP Aprobada - Lista para Despacho a Colecciones
                </option>
                <option value="Otro Motivo Personalizado">
                  ✏️ Otro Motivo Personalizado...
                </option>
              </optgroup>
            </select>
          </div>

          {/* 3. CAMPO DE TEXTO / DETALLE ADICIONAL */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
              <span>DETALLE ADICIONAL O ACLARACIÓN RÁPIDA:</span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-normal">
                {detalleAdicional.length}/300 caracteres
              </span>
            </label>
            <textarea
              rows={3}
              maxLength={300}
              value={detalleAdicional}
              onChange={(e) => setDetalleAdicional(e.target.value)}
              placeholder="Ej: Favor priorizar el lavado de los 4 rollos de índigo hoy antes de las 3:00 PM..."
              className="w-full bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-700 focus:border-emerald-500 rounded-2xl p-3.5 text-xs sm:text-sm font-mono text-zinc-950 dark:text-white placeholder-zinc-400 shadow-inner resize-none"
            />
          </div>

          {/* 4. VISTA PREVIA DEL MENSAJE OFICIAL CON ENCABEZADO DE LOGO OFICIAL */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-black text-emerald-700 dark:text-emerald-400 uppercase flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                VISTA PREVIA DEL MENSAJE OFICIAL:
              </span>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
              >
                {copiedPreview ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPreview ? 'Copiado' : 'Copiar Texto'}</span>
              </button>
            </div>

            {/* Tarjeta de Mensaje con Encabezado de Logo Oficial */}
            <div className="rounded-2xl bg-white dark:bg-black/75 border border-zinc-200 dark:border-emerald-500/30 overflow-hidden shadow-inner max-h-60 overflow-y-auto custom-scroll">
              {/* Encabezado Oficial con Logo de la Compañía */}
              <div className="p-3.5 border-b border-zinc-200 dark:border-emerald-500/20 bg-zinc-100/70 dark:bg-gradient-to-r dark:from-emerald-950/50 dark:via-black dark:to-emerald-950/50 flex flex-col items-center justify-center text-center gap-1">
                <STFLogo isWhite={false} className="dark:hidden h-9 sm:h-11 w-44 sm:w-56" />
                <STFLogo isWhite={true} className="hidden dark:inline-flex h-9 sm:h-11 w-44 sm:w-56" />
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[9px] font-mono tracking-widest text-emerald-700 dark:text-emerald-400 font-black uppercase">
                    CONTROL DE CALIDAD & TRAZABILIDAD TEXTIL
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                </div>
              </div>

              {/* Texto del Mensaje */}
              <div className="p-4 text-xs font-mono text-zinc-800 dark:text-emerald-100 whitespace-pre-line leading-relaxed select-text">
                {buildWhatsAppMessage(previewName, previewId)}
              </div>
            </div>
          </div>

          {/* BROADCAST ALERT NOTICE IF 'TODOS' SELECTED */}
          {selectedRecipientId === 'TODOS' && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs font-mono flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Modo Difusión Masiva:</strong> Al pulsar enviar, se abrirá la interfaz de WhatsApp para cada uno de los <strong>{destinatarios.length} usuarios registrados</strong> con su enlace personalizado de acceso directo.
              </div>
            </div>
          )}

          {/* BANNER INFORMATIVO AL ENVIAR */}
          {justSent && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-500/60 text-emerald-800 dark:text-emerald-300 text-xs font-mono space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="flex-1 font-bold">
                  ¡Alerta cargada en WhatsApp con el mensaje listo para enviar!
                </div>
              </div>
              <div className="pl-7 text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
                <p>
                  El mensaje oficial ya está redactado en la ventana de chat con <strong>{previewName}</strong> listo para pulsar enviar. Si necesitas volver a abrirlo o copiar el texto:
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button 
                    type="button"
                    onClick={handleCopyMessage}
                    className="text-emerald-600 dark:text-emerald-400 underline font-bold cursor-pointer"
                  >
                    📋 Copiar reporte al portapapeles
                  </button>
                  <a 
                    href={`https://api.whatsapp.com/send?phone=${previewPhone}&text=${encodeURIComponent(buildWhatsAppMessage(previewName, previewId))}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white underline"
                  >
                    🌐 Reabrir en nueva pestaña ↗
                  </a>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* FOOTER ACTION BUTTON */}
        <div className="p-5 sm:p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
            {sentCount > 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {sentCount} alerta(s) enviada(s)
              </span>
            ) : (
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Al enviar se abrirá la conversación oficial de WhatsApp
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-3 rounded-2xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              Cerrar
            </button>

            {/* BOTÓN OFICIAL ÚNICO Y CENTRADO: ENVIAR ALERTA POR WHATSAPP */}
            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-500 hover:to-green-400 text-black font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-500/30 hover:scale-105 active:scale-95 duration-150"
              title="Redireccionar a WhatsApp para enviar el reporte con toda la información y enlace de la OP"
            >
              <MessageSquare className="w-4 h-4 fill-black" />
              <span>Enviar Alerta por WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
