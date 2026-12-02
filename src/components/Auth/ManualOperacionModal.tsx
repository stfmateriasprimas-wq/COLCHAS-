import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  BookOpen,
  Search,
  Download,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ShieldCheck,
  Home,
  Layers,
  Database,
  AlertTriangle,
  Clock,
  BarChart3,
  Target,
  Users,
  Sparkles,
  CheckCircle2,
  KeyRound
} from 'lucide-react';

interface ManualOperacionModalProps {
  onClose: () => void;
}

interface ManualFigure {
  tag: string;
  src: string;
  title: string;
  caption: string;
}

interface ManualChapter {
  id: string;
  number: string;
  shortTitle: string;
  kicker: string;
  title: string;
  lead: string;
  icon: React.ReactNode;
  keywords: string[];
  figures: ManualFigure[];
  highlights: { title: string; desc: string }[];
  steps?: string[];
  note?: string;
}

interface RoleQuickGuide {
  id: string;
  label: string;
  ids: string;
  stage: string;
  summary: string;
  rules: string[];
}

const ROLE_GUIDES: RoleQuickGuide[] = [
  {
    id: 'CALIDAD_PLANTA',
    label: 'Calidad Planta',
    ids: '1111 y operarios',
    stage: 'Inicia en SOLICITADOS',
    summary: 'Registra colchas desde Planta Principal, audita muestras post-lavado en Laboratorio STF, emite veredicto, sube Foto 2 e imprime etiquetas 4"×4".',
    rules: ['Ingreso ágil sin contraseña', 'Puede emitir dictamen (Aprobado / En Gama / Rechazado)', 'No finaliza ni elimina OPs']
  },
  {
    id: 'CALIDAD_ZF',
    label: 'Calidad ZF (Atelier)',
    ids: '2222 y operarios ZF',
    stage: 'Inicia en PRE-SOLICITUD',
    summary: 'Crea pre-solicitudes desde Zona Franca / Atelier, carga fotografía inicial a Google Drive, consulta trazabilidad y coordina por Chat.',
    rules: ['Ingreso ágil sin contraseña', 'Sus OPs nacen automáticamente en PRE-SOLICITUD', 'Impresión térmica 100×100 mm con QR público']
  },
  {
    id: 'LAVANDERIA',
    label: 'Lavandería (Colfactory)',
    ids: '3333, 8888, Colfactory',
    stage: 'Gestiona LAVANDERÍA y FINALIZADO',
    summary: 'Recibe OPs para lavado industrial, transfiere a Calidad, devuelve OPs con novedad/error al origen y realiza el cierre definitivo a FINALIZADO.',
    rules: ['Autorizado para pasar OPs a FINALIZADO', 'Puede devolver OPs con error al área de origen', 'Visibilidad de apartado Evaluado y Enviado']
  },
  {
    id: 'CLIENTES',
    label: 'Clientes / Colecciones',
    ids: '4444 (ELA), 5555/9999 (SF), 7777 (OUTLET)',
    stage: 'Consulta y Seguimiento',
    summary: 'Monitorea el estado en vivo de sus colecciones, Base de Datos, Línea de Tiempo, Estadísticas, Cumplimiento OTIF y coordina vía Chat.',
    rules: ['Acceso de consulta y comunicación en tiempo real', 'No visualiza la estación interna Evaluado y Enviado', 'No modifica estados ni finaliza OPs']
  },
  {
    id: 'ADMIN',
    label: 'Administrador',
    ids: 'ediaz (Edwin) · 4321 (Libia Lab.)',
    stage: 'Control Operativo Total',
    summary: 'Gestiona todas las etapas, finaliza y edita OPs finalizadas, configura parámetros KPI, escala alertas por Correo/WhatsApp y genera el Reporte de Comité.',
    rules: ['ediaz requiere contraseña + recuperación OTP', 'Botón ELIMINAR exclusivo del perfil ediaz', 'Acceso a Reporte Gerencial KPI (PDF / Excel)']
  },
  {
    id: 'SOPORTE',
    label: 'Soporte TI',
    ids: '1073524622',
    stage: 'Operación + Auditoría + SQL',
    summary: 'Acceso operativo completo más módulos exclusivos de Auditoría Forense en tiempo real y Respaldo SQL (PostgreSQL / Supabase).',
    rules: ['Protegido por contraseña + bloqueo progresivo', 'Auditoría de ingresos, cambios y eliminaciones', 'Monitor de salud y sincronización masiva SQL']
  }
];

const CHAPTERS: ManualChapter[] = [
  {
    id: 'cap-1',
    number: '01',
    shortTitle: 'Login y Clave',
    kicker: 'Capítulo 01 · Autenticación y Seguridad',
    title: 'Acceso al Sistema (Login y Recuperación OTP)',
    lead: 'Ingreso seguro mediante identificación corporativa bajo conexión encriptada TLS, perfiles diferenciados y recuperación autónoma por código OTP de 6 dígitos.',
    icon: <KeyRound className="w-4 h-4" />,
    keywords: ['login', 'acceso', 'contraseña', 'clave', 'otp', 'recuperar', 'bloqueo', 'soporte', 'tls', 'ediaz', 'usuario', 'documento'],
    figures: [
      {
        tag: 'Figura 1.1',
        src: '/manual-assets/01_login_principal.jpg',
        title: 'Terminal de Acceso Seguro (Login Principal)',
        caption: 'Pantalla principal de acceso por ID o documento, enlace de recuperación de clave y botón amarillo de Solicitud Soporte.'
      },
      {
        tag: 'Figura 1.2',
        src: '/manual-assets/02_recuperar_clave.jpg',
        title: 'Recuperación de Acceso (Código OTP)',
        caption: 'Modal de recuperación en 3 pasos: ingreso de ID, envío de código de 6 dígitos al correo corporativo (vigencia 15 min) y definición de nueva contraseña.'
      }
    ],
    highlights: [
      {
        title: 'Acceso Ágil vs. Tarjeta 3D Protegida',
        desc: 'Operarios, Lavandería y Clientes ingresan directamente con su ID. Administrador (ediaz) y Soporte (1073524622) giran la tarjeta en 3D (180°) para validar contraseña.'
      },
      {
        title: 'Bloqueo Progresivo y Recuperación OTP',
        desc: 'Ante intentos fallidos aplica bloqueo temporal (5 min / 15 min). Con el código OTP de 6 dígitos (15 min de vigencia) el usuario restablece su clave y desbloquea la cuenta.'
      }
    ],
    steps: [
      'Ingresa tu ID, documento, nombre o correo corporativo autorizado en el campo principal.',
      'Presiona INGRESAR AL SISTEMA (si tu perfil es protegido, completa tu contraseña en el reverso 3D).',
      'Si olvidaste tu clave, usa "¿Olvidaste o perdiste tu contraseña?" para recibir un código OTP de 6 dígitos en tu correo.'
    ],
    note: 'Si tu documento aún no está registrado, usa el botón amarillo Solicitud Soporte en la esquina superior derecha para solicitar la habilitación.'
  },
  {
    id: 'cap-2',
    number: '02',
    shortTitle: 'Inicio y Acciones',
    kicker: 'Capítulo 02 · Centro de Control Operativo',
    title: 'Panel Principal (Inicio) y Acciones Clave',
    lead: 'Vista panorámica en vivo con 8 tarjetas KPI, telemetría de cumplimiento por área, Chat Corporativo, Solicitud Soporte, Nueva Solicitud, Ficha Técnica y Centro de Impresión QR.',
    icon: <Home className="w-4 h-4" />,
    keywords: ['inicio', 'dashboard', 'kpi', 'chat', 'soporte', 'nueva solicitud', 'monitoreo', 'ficha', 'qr', 'imprimir', 'zebra', 'sato', 'etiqueta', 'drive', 'fotos'],
    figures: [
      {
        tag: 'Figura 2.1',
        src: '/manual-assets/03_inicio_dashboard.png',
        title: 'Panel Principal (Inicio / Dashboard)',
        caption: 'Menú lateral COL colapsable, cabecera corporativa, botones Nueva Solicitud y Bandeja, 8 tarjetas KPI en vivo y telemetría de rendimiento.'
      },
      {
        tag: 'Figura 2.2',
        src: '/manual-assets/04_chat_corporativo.jpg',
        title: 'Chat Corporativo STF en Tiempo Real',
        caption: 'Sala General fija, 24 contactos para chats privados 1 a 1, filtros de OPs en retraso, tarjetas interactivas de OP y notas de voz.'
      },
      {
        tag: 'Figura 2.3',
        src: '/manual-assets/05_solicitud_soporte.png',
        title: 'Terminal de Solicitud Soporte Técnico',
        caption: 'Canal directo con desarrollo (COLCHAS STF-COL-02) para reportar novedades o solicitar actualizaciones con nivel de impacto.'
      },
      {
        tag: 'Figura 2.4',
        src: '/manual-assets/06_nueva_solicitud.jpg',
        title: 'Registro de Nueva Solicitud',
        caption: 'Búsqueda inteligente sincronizada con Google Sheets Monitoreo, datos técnicos de prenda, pruebas de encogimiento y carga de Foto 1.'
      },
      {
        tag: 'Figura 2.5',
        src: '/manual-assets/07_ficha_tecnica_op.png',
        title: 'Ficha Técnica de OP, 2 Fotos en Drive y QR',
        caption: 'Especificaciones completas de la colcha, galería de Foto 1 y Foto 2 sincronizadas en Google Drive y Código QR oficial escaneable.'
      },
      {
        tag: 'Figura 2.6',
        src: '/manual-assets/08_ficha_linea_tiempo.jpg',
        title: 'Pestaña Línea de Tiempo dentro de la Ficha',
        caption: 'Avance gráfico por las 6 estaciones (Completado, En Proceso y Pendiente) y auditoría de cumplimiento SLA.'
      },
      {
        tag: 'Figura 2.7',
        src: '/manual-assets/09_centro_impresion.png',
        title: 'Centro de Impresión Térmica (100×100 mm)',
        caption: 'Simulación exacta 4"×4" para Zebra/Sato, verificación de datos, enlace móvil público 100% y comando directo de impresión o PDF.'
      }
    ],
    highlights: [
      {
        title: 'Búsqueda Inteligente en Monitoreo',
        desc: 'Al crear una Nueva Solicitud, buscar la OP o tela autocompleta Tela, Código MT#, Color, OP y Referencia directo desde Google Sheets Monitoreo.'
      },
      {
        title: 'Etiquetas 4"×4" y QR Público 100%',
        desc: 'El Centro de Impresión imprime directamente en Zebra/Sato (o PDF) y su QR abre la ficha real con sus 2 fotos desde cualquier celular sin pedir login.'
      }
    ],
    steps: [
      'Usa + NUEVA SOLICITUD para registrar una colcha con su fotografía inicial (se comprime y respalda en Google Drive).',
      'Al guardar se abre el Centro de Impresión 100×100 mm para imprimir la etiqueta física con QR.',
      'Desde la barra superior accede al CHAT corporativo en vivo o al canal de Solicitud Soporte.'
    ]
  },
  {
    id: 'cap-3',
    number: '03',
    shortTitle: 'Solicitudes (6 Fases)',
    kicker: 'Capítulo 03 · Operación y Flujo Textil',
    title: 'Bandeja de Solicitudes y Gestión por Etapas',
    lead: 'Circuito operativo estandarizado de 6 estaciones: Pre-Solicitud, Solicitados, Lavandería, Calidad (Auditoría Final integrada), Evaluado y Finalizados.',
    icon: <Layers className="w-4 h-4" />,
    keywords: ['solicitudes', 'bandeja', 'etapas', 'pre-solicitud', 'solicitado', 'lavanderia', 'colfactory', 'calidad', 'veredicto', 'aprobado', 'gama', 'rechazado', 'evaluado', 'finalizado', 'foto 2'],
    figures: [
      {
        tag: 'Figura 3.1',
        src: '/manual-assets/10_solicitudes_en_proceso.jpg',
        title: 'Vista General — Total en Proceso',
        caption: 'Buscador instantáneo, orden cronológico (Más Recientes / Más Antiguos), 8 filtros de etapa y anatomía de tarjeta de OP.'
      },
      {
        tag: 'Figura 3.2',
        src: '/manual-assets/11_solicitudes_pre_solicitud.png',
        title: 'Etapa 1: PRE-SOLICITUD (Atelier ZF)',
        caption: 'Muestras originadas en Zona Franca con alerta SLA y botón directo "+ CARGAR FOTO (Automático a Drive)".'
      },
      {
        tag: 'Figura 3.3',
        src: '/manual-assets/12_solicitudes_solicitados.png',
        title: 'Etapa 2: SOLICITADOS (Tránsito / Despacho)',
        caption: 'Muestras activas originadas en Calidad Planta listas para recepción en Lavandería Colfactory.'
      },
      {
        tag: 'Figura 3.4',
        src: '/manual-assets/13_solicitudes_lavanderia.jpg',
        title: 'Etapa 3: LAVANDERÍA (Colfactory ZF)',
        caption: 'Control de rollos en proceso de lavado industrial, seguimiento de días hábiles y opción de devolución por error.'
      },
      {
        tag: 'Figura 3.5',
        src: '/manual-assets/14_solicitudes_calidad.jpg',
        title: 'Etapa 4: CALIDAD (Auditoría Final STF)',
        caption: 'Panel embebido en tarjeta con Veredicto (Aprobado / En Gama / Rechazado), Observación Final, Foto 2 y envío a Evaluado.'
      },
      {
        tag: 'Figura 3.6',
        src: '/manual-assets/15_solicitudes_finalizados.png',
        title: 'Etapa 6: FINALIZADOS (Muestras Liberadas)',
        caption: 'Órdenes liberadas con sello de dictamen definitivo, doble galería fotográfica (1. Inicial + 2. Calidad) y detención del reloj SLA.'
      }
    ],
    highlights: [
      {
        title: 'Auditoría Final Integrada en Tarjeta',
        desc: 'En la etapa CALIDAD el inspector elige Veredicto, escribe la Observación Final, sube la Foto 2 a Drive y envía a Evaluado sin cambiar de pantalla.'
      },
      {
        title: 'Devoluciones y Cierre Controlado',
        desc: 'Lavandería puede devolver OPs con error a su origen. El paso final a FINALIZADO está restringido a Lavandería (Factory) y Administradores.'
      }
    ],
    note: 'El botón ELIMINAR en las tarjetas es exclusivo del perfil de Edwin Díaz (ediaz) y conserva registro en el historial de OPs eliminadas.'
  },
  {
    id: 'cap-4',
    number: '04',
    shortTitle: 'Base de Datos',
    kicker: 'Capítulo 04 · Repositorio Histórico en Vivo',
    title: 'Base de Datos Maestra de Trazabilidad Textil',
    lead: 'Consolidado histórico conectado en tiempo real a Google Sheets (01_BASE_DE_DATOS) con distribución de carga por área, filtros combinados y control de OPs sin fotos.',
    icon: <Database className="w-4 h-4" />,
    keywords: ['base de datos', 'google sheets', 'sincronizar', 'sin fotos', 'areas', 'estados', 'tabla', 'historico', 'eliminadas', 'excel'],
    figures: [
      {
        tag: 'Figura 4.1',
        src: '/manual-assets/16_base_datos_areas.jpg',
        title: 'Base de Datos Maestra y Filtro por Áreas',
        caption: 'Botón Sincronizar BD, 8 indicadores superiores, tarjetas de carga por las 4 áreas operativas y acciones directas por fila.'
      },
      {
        tag: 'Figura 4.2',
        src: '/manual-assets/17_base_datos_estados.jpg',
        title: 'Filtros Combinados por Estado y Sin Fotos',
        caption: '9 píldoras rápidas y selector de Estados/Dictámenes (incluyendo Sin Fotos, Aprobados y Rechazados) con carga rápida de imágenes.'
      }
    ],
    highlights: [
      {
        title: 'Sincronización Directa con Google Sheets',
        desc: 'El botón Sincronizar BD refresca al instante todos los registros desde la hoja maestra 01_BASE_DE_DATOS.'
      },
      {
        title: 'Control de OPs Sin Fotos y Acciones en Fila',
        desc: 'Filtra al instante OPs sin respaldo visual para cargar fotos a Drive, avanzar etapas (A LAVANDERÍA →), ver ficha o imprimir etiqueta.'
      }
    ]
  },
  {
    id: 'cap-5',
    number: '05',
    shortTitle: 'Alertas SLA',
    kicker: 'Capítulo 05 · Gestión de Riesgos y Tiempos',
    title: 'Central de Alertas de Retraso (SLA > 3 Días)',
    lead: 'Detección automática de OPs activas fuera de norma bajo el horario laboral oficial de STF Group, con filtros por área, sincronización a Sheets y escalamiento.',
    icon: <AlertTriangle className="w-4 h-4" />,
    keywords: ['alertas', 'sla', 'retraso', '3 dias', 'horario', 'sabado', 'domingo', 'whatsapp', 'correo', 'email', 'sheets'],
    figures: [
      {
        tag: 'Figura 5.1',
        src: '/manual-assets/18_alertas_sla.png',
        title: 'Central de Alertas de Retraso (SLA > 3 Días)',
        caption: 'Contador global de desviaciones, filtros por área, buscador interno, cálculo de días/horas hábiles, exceso SLA (+X días) y enlace a hoja ALERTAS.'
      }
    ],
    highlights: [
      {
        title: 'Horario Laboral Oficial STF',
        desc: 'Cuenta exclusivamente de Lunes a Sábado de 6:00 a. m. a 6:00 p. m. (12 h hábiles/día; domingos excluidos). El límite estándar es de 3 días hábiles.'
      },
      {
        title: 'Escalamiento Multicanal (Admin)',
        desc: 'Sincroniza en vivo la hoja ALERTAS de Google Sheets y habilita envío selectivo por Correo (Apps Script), WhatsApp (wa.me) y Excel.'
      }
    ],
    note: 'Cuando una OP pasa a estado FINALIZADO sale automáticamente de la Central de Alertas.'
  },
  {
    id: 'cap-6',
    number: '06',
    shortTitle: 'Línea de Tiempo',
    kicker: 'Capítulo 06 · Auditoría Cronológica de Planta',
    title: 'Línea de Tiempo y Evaluación de Procesos',
    lead: 'Auditoría cronológica por OP que mide en vivo los tiempos de entrada, salida y permanencia en cada estación de trabajo para identificar cuellos de botella.',
    icon: <Clock className="w-4 h-4" />,
    keywords: ['linea de tiempo', 'timeline', 'lead time', 'estacion', 'permanencia', 'transito', 'auditoria', 'cronologia'],
    figures: [
      {
        tag: 'Figura 6.1',
        src: '/manual-assets/19_linea_tiempo.png',
        title: 'Línea de Tiempo y Medición en Vivo por Estación',
        caption: 'KPIs de ciclo (Lead Time, Retraso, SLA 3 días), selector lateral de OPs y medición automática en Tránsito, Lavandería, Calidad Lab y Factory.'
      }
    ],
    highlights: [
      {
        title: 'Selector Maestro con Filtros Rápidos',
        desc: 'Filtra OPs por Todas, Retraso, En Proceso o Finalizadas y actualiza al instante el panel derecho de cronometría.'
      },
      {
        title: 'Medición Automática por Lugar de Trabajo',
        desc: 'Detalla entrada, salida, permanencia, dictamen y responsable en Tránsito, Lavandería, Calidad Lab y Factory / Liberada.'
      }
    ]
  },
  {
    id: 'cap-7',
    number: '07',
    shortTitle: 'Estadísticas',
    kicker: 'Capítulo 07 · Inteligencia de Datos y Analítica',
    title: 'Métricas e Indicadores STF (Estadísticas)',
    lead: 'Cuatro sub-módulos analíticos interactivos: Tasa de Aprobación, Procesado por Día, Indicador de Productividad y Efectividad / Diagnóstico de Cuellos de Botella.',
    icon: <BarChart3 className="w-4 h-4" />,
    keywords: ['estadisticas', 'metricas', 'aprobacion', 'rechazados', 'procesado', 'dia', 'trabajador', 'productividad', 'rendimiento', 'cuellos de botella', 'comite', 'kpi'],
    figures: [
      {
        tag: 'Figura 7.1',
        src: '/manual-assets/20_estadisticas_aprobacion.jpg',
        title: '1. Tasa de Aprobación e Indicador de Dictamen',
        caption: 'Consolidado Enero–Diciembre con selector mensual, indicador circular de conformidad y lotes aprobados vs. rechazados.'
      },
      {
        tag: 'Figura 7.2',
        src: '/manual-assets/21_estadisticas_rechazados.png',
        title: 'Identificación y Detalle de Lotes Rechazados',
        caption: 'Tarjetas por OP rechazada con referencia, tela, causa técnica exacta, metraje afectado y fecha.'
      },
      {
        tag: 'Figura 7.3',
        src: '/manual-assets/22_estadisticas_procesado_dia.jpg',
        title: '2. Procesado por Día (Google Sheets en Vivo)',
        caption: 'Selector de fechas con actividad detectada, OPs, metraje, rollos manipulados, conformidad y tendencia de 7 días.'
      },
      {
        tag: 'Figura 7.4',
        src: '/manual-assets/23_estadisticas_procesado_areas.jpg',
        title: 'Procesado por Área y por Trabajador',
        caption: 'Desglose por las 4 áreas operativas y auditoría individual por trabajador/inspector con acceso a sus OPs.'
      },
      {
        tag: 'Figura 7.5',
        src: '/manual-assets/24_estadisticas_productividad.jpg',
        title: '3. Productividad y Traslados Inter-Planta',
        caption: 'Parámetros SLA (240h), traslado logístico de 24h por etapa externa y KPIs mensuales de eficiencia, horas productivas y tiempos muertos.'
      },
      {
        tag: 'Figura 7.6',
        src: '/manual-assets/25_estadisticas_productividad_graficos.png',
        title: 'Gráfico Mensual y Eficiencia por Área',
        caption: 'Gráfico intercambiable (Eficiencia %, Metraje Mt, Desglose Tiempos h) y comparativa real vs. SLA por fase.'
      },
      {
        tag: 'Figura 7.7',
        src: '/manual-assets/26_estadisticas_rendimiento.png',
        title: '4. Efectividad y Cronometría de Procesos',
        caption: 'Cumplimiento SLA de tiempos, tiempo promedio de ciclo, cuello principal y cronometría detallada por fase.'
      },
      {
        tag: 'Figura 7.8',
        src: '/manual-assets/27_estadisticas_cuellos_botella.png',
        title: 'Diagnóstico de Cuellos de Botella',
        caption: 'Identificación automática de retención de carga, horas muertas por OP y acciones correctivas recomendadas.'
      }
    ],
    highlights: [
      {
        title: 'Analítica Diaria e Individual',
        desc: 'Cuantifica en vivo OPs, metraje y rollos procesados por fecha, área operativa y trabajador directamente desde Sheets.'
      },
      {
        title: 'Cuellos de Botella y Reporte Comité',
        desc: 'Detecta fases con retención y propone acciones correctivas. Administradores pueden exportar el Reporte de Comité en PDF y Excel.'
      }
    ]
  },
  {
    id: 'cap-8',
    number: '08',
    shortTitle: 'Cumplimiento OTIF',
    kicker: 'Capítulo 08 · Eficiencia Operativa y Estándar OTIF',
    title: 'Indicador de Cumplimiento, Cobertura y OTIF',
    lead: 'Tablero gerencial en tiempo real por periodo (7D, 15D, 30D, Histórico) que mide Cumplimiento SLA, Calidad Técnica, Estándar Dorado OTIF y Radar de OPs en Riesgo.',
    icon: <Target className="w-4 h-4" />,
    keywords: ['cumplimiento', 'otif', 'cobertura', 'riesgo', 'radar', 'estandar dorado', 'evacuacion', 'calidad tecnica'],
    figures: [
      {
        tag: 'Figura 8.1',
        src: '/manual-assets/28_cumplimiento_otif.png',
        title: 'Cumplimiento SLA, Calidad Técnica y OTIF',
        caption: 'Enfoque Global vs. Circuito Activo, indicadores circulares de SLA, Calidad Técnica y Estándar Dorado OTIF + cobertura de 6 fases.'
      },
      {
        tag: 'Figura 8.2',
        src: '/manual-assets/29_cumplimiento_radar_riesgo.png',
        title: 'Radar de OPs en Riesgo (>3 Días en Planta)',
        caption: 'Tabla priorizada de lotes activos que impactan negativamente el indicador, con días de exceso SLA y acceso directo "Ver Ficha".'
      }
    ],
    highlights: [
      {
        title: 'Estándar Dorado OTIF',
        desc: 'Valida la doble condición: Calidad Aprobada y ciclo de entrega sin alertas SLA, garantizando flujo continuo a talleres de corte.'
      },
      {
        title: 'Cobertura de 6 Fases y Radar Prioritario',
        desc: 'Visualiza metros y OPs en cada fase junto al Radar de OPs en Riesgo para agilización inmediata con un clic en Ver Ficha.'
      }
    ]
  }
];

export const ManualOperacionModal: React.FC<ManualOperacionModalProps> = ({ onClose }) => {
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [activeFigureIdx, setActiveFigureIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showRolesBar, setShowRolesBar] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('CALIDAD_PLANTA');
  const [lightboxFigure, setLightboxFigure] = useState<ManualFigure | null>(null);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CHAPTERS;
    return CHAPTERS.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.shortTitle.toLowerCase().includes(q) ||
        ch.lead.toLowerCase().includes(q) ||
        ch.keywords.some((k) => k.toLowerCase().includes(q)) ||
        ch.figures.some((f) => f.title.toLowerCase().includes(q) || f.caption.toLowerCase().includes(q)) ||
        ch.highlights.some((h) => h.title.toLowerCase().includes(q) || h.desc.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const currentChapter = filteredChapters[activeChapterIdx] || filteredChapters[0] || CHAPTERS[0];
  const currentFigure = currentChapter.figures[activeFigureIdx] || currentChapter.figures[0];
  const selectedRole = ROLE_GUIDES.find((r) => r.id === selectedRoleId) || ROLE_GUIDES[0];

  useEffect(() => {
    setActiveChapterIdx(0);
    setActiveFigureIdx(0);
  }, [searchQuery]);

  useEffect(() => {
    setActiveFigureIdx(0);
  }, [activeChapterIdx]);

  // Atajos de teclado (Escape para cerrar lightbox o modal, flechas para navegar imágenes)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxFigure) {
          setLightboxFigure(null);
        } else {
          onClose();
        }
      } else if (lightboxFigure && currentChapter.figures.length > 1) {
        if (e.key === 'ArrowRight') {
          const next = (activeFigureIdx + 1) % currentChapter.figures.length;
          setActiveFigureIdx(next);
          setLightboxFigure(currentChapter.figures[next]);
        } else if (e.key === 'ArrowLeft') {
          const prev = (activeFigureIdx - 1 + currentChapter.figures.length) % currentChapter.figures.length;
          setActiveFigureIdx(prev);
          setLightboxFigure(currentChapter.figures[prev]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxFigure, activeFigureIdx, currentChapter, onClose]);

  const handleSelectChapter = (idx: number) => {
    setActiveChapterIdx(idx);
    setActiveFigureIdx(0);
  };

  const progressPct = Math.round(((activeChapterIdx + 1) / Math.max(filteredChapters.length, 1)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 md:p-6 animate-in fade-in duration-300 select-none"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-7xl h-[94vh] max-h-[900px] bg-[#090b10]/95 backdrop-blur-2xl border border-white/15 rounded-[26px] sm:rounded-[32px] shadow-[0_30px_90px_rgba(0,0,0,0.95),inset_0_1px_1px_rgba(255,255,255,0.18)] text-white flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Tech Laser Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-85 pointer-events-none" />

        {/* Ambient Glows */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* ============================================================ */}
        {/* HEADER BAR                                                   */}
        {/* ============================================================ */}
        <div className="relative z-10 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                  STF GROUP S.A. · GUÍA INTERACTIVA
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[9px] font-mono font-bold">
                  <Sparkles className="w-2.5 h-2.5" /> 29 CAPTURAS REALES
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black tracking-wide text-white truncate">
                MANUAL DE OPERACIÓN — COLCHAS STF
              </h2>
            </div>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto justify-end">
            <div className="relative flex-1 sm:w-56 md:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar SLA, QR, OTP, rol..."
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder-zinc-400 focus:outline-none focus:border-amber-400/60 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowRolesBar((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
                showRolesBar
                  ? 'bg-amber-400 text-zinc-950 border-amber-300'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-amber-200'
              }`}
              title="Ver guía rápida de permisos según tu perfil"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Guía por Rol</span>
            </button>

            <a
              href="/MANUAL_DE_USO_STF_COLCHAS.pdf"
              download="MANUAL_DE_USO_STF_COLCHAS.pdf"
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-black flex items-center gap-1.5 transition shrink-0 shadow-md"
              title="Descargar documento oficial en PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PDF</span>
            </a>

            <a
              href="/manual.html"
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-zinc-200 text-xs font-bold flex items-center gap-1 transition shrink-0"
              title="Abrir manual completo en una pestaña nueva"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.2] border border-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
              title="Cerrar manual (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* OPTIONAL COLLAPSIBLE ROLE QUICK-GUIDE DRAWER                 */}
        {/* ============================================================ */}
        {showRolesBar && (
          <div className="relative z-10 px-4 sm:px-6 py-3 bg-amber-950/25 border-b border-amber-500/25 space-y-2.5 animate-in fade-in duration-200">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {ROLE_GUIDES.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRoleId(role.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                    selectedRole.id === role.id
                      ? 'bg-amber-400 text-zinc-950 shadow-sm'
                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12] border border-white/10'
                  }`}
                >
                  {role.label}
                </button>
              ))}
            </div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-black text-amber-300">{selectedRole.label}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-zinc-200">IDs: {selectedRole.ids}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">{selectedRole.stage}</span>
                </div>
                <p className="text-zinc-300">{selectedRole.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {selectedRole.rules.map((r, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg bg-black/40 border border-white/10 text-zinc-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    {r}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* MAIN TWO-COLUMN BODY                                         */}
        {/* ============================================================ */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">

          {/* LEFT CHAPTER NAVIGATION (Desktop Sidebar / Mobile Strip) */}
          <aside className="lg:w-64 xl:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-black/30 flex lg:flex-col overflow-x-auto lg:overflow-y-auto p-2.5 sm:p-3 gap-1.5 custom-scroll">
            {filteredChapters.length === 0 ? (
              <div className="p-4 text-xs text-zinc-400 text-center w-full">
                No se encontraron apartados para "{searchQuery}".
              </div>
            ) : (
              filteredChapters.map((ch, idx) => {
                const isActive = ch.id === currentChapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChapter(idx)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-left transition cursor-pointer shrink-0 lg:shrink lg:w-full border ${
                      isActive
                        ? 'bg-white text-zinc-950 border-white shadow-[0_8px_24px_rgba(255,255,255,0.16)]'
                        : 'bg-white/[0.03] hover:bg-white/[0.08] text-zinc-300 border-white/5 hover:border-white/15'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-[11px] font-mono font-black shrink-0 ${
                        isActive ? 'bg-zinc-950 text-amber-300' : 'bg-white/10 text-amber-300'
                      }`}
                    >
                      {ch.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`text-xs font-extrabold truncate ${isActive ? 'text-zinc-950' : 'text-white'}`}>
                        {ch.shortTitle}
                      </div>
                      <div className={`text-[10px] font-mono ${isActive ? 'text-zinc-600' : 'text-zinc-400'}`}>
                        {ch.figures.length} {ch.figures.length === 1 ? 'captura' : 'capturas'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* RIGHT INTERACTIVE CONTENT STAGE */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 custom-scroll">
            {/* Chapter Header */}
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                {currentChapter.icon}
                <span>{currentChapter.kicker}</span>
              </div>
              <h3 className="text-lg sm:text-2xl font-black tracking-tight text-white">
                {currentChapter.title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-4xl">
                {currentChapter.lead}
              </p>
            </div>

            {/* Interactive Screenshot Showcase */}
            <div className="rounded-2xl border border-white/15 bg-black/55 overflow-hidden shadow-xl">
              <div className="relative bg-[#05070b] flex items-center justify-center min-h-[220px] sm:min-h-[300px] max-h-[380px] overflow-hidden group">
                <img
                  src={currentFigure.src}
                  alt={currentFigure.title}
                  onClick={() => setLightboxFigure(currentFigure)}
                  className="max-h-[380px] w-auto max-w-full object-contain cursor-zoom-in transition duration-300 group-hover:scale-[1.01]"
                />

                {/* Prev / Next Image Controls */}
                {currentChapter.figures.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveFigureIdx(
                          (activeFigureIdx - 1 + currentChapter.figures.length) % currentChapter.figures.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/75 hover:bg-white hover:text-zinc-950 border border-white/20 text-white flex items-center justify-center transition cursor-pointer shadow-lg"
                      title="Captura anterior"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveFigureIdx((activeFigureIdx + 1) % currentChapter.figures.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/75 hover:bg-white hover:text-zinc-950 border border-white/20 text-white flex items-center justify-center transition cursor-pointer shadow-lg"
                      title="Siguiente captura"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                {/* Zoom Pill */}
                <button
                  type="button"
                  onClick={() => setLightboxFigure(currentFigure)}
                  className="absolute top-3 right-3 px-2.5 py-1.5 rounded-xl bg-black/75 hover:bg-white hover:text-zinc-950 border border-white/20 text-white text-[10px] font-mono font-bold flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>AMPLIAR</span>
                </button>
              </div>

              {/* Caption Bar */}
              <div className="px-4 py-3 border-t border-white/10 bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-mono font-black text-amber-300 uppercase mr-2">{currentFigure.tag}</span>
                  <span className="font-bold text-white">{currentFigure.title}: </span>
                  <span className="text-zinc-300">{currentFigure.caption}</span>
                </div>
                {currentChapter.figures.length > 1 && (
                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                    {activeFigureIdx + 1} / {currentChapter.figures.length}
                  </span>
                )}
              </div>

              {/* Thumbnail Strip when chapter has >1 figure */}
              {currentChapter.figures.length > 1 && (
                <div className="px-3 py-2.5 border-t border-white/10 bg-black/40 flex items-center gap-2 overflow-x-auto custom-scroll">
                  {currentChapter.figures.map((fig, idx) => (
                    <button
                      key={fig.tag}
                      type="button"
                      onClick={() => setActiveFigureIdx(idx)}
                      className={`relative rounded-xl overflow-hidden border-2 transition cursor-pointer shrink-0 w-24 h-14 bg-black ${
                        idx === activeFigureIdx
                          ? 'border-amber-400 ring-2 ring-amber-400/30 scale-[1.03]'
                          : 'border-white/15 opacity-65 hover:opacity-100'
                      }`}
                      title={`${fig.tag} — ${fig.title}`}
                    >
                      <img src={fig.src} alt={fig.tag} className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[8.5px] font-mono font-bold text-white px-1 py-0.5 truncate">
                        {fig.tag}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Key Highlights Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentChapter.highlights.map((h, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300 uppercase tracking-wide">
                    <span className="w-5 h-5 rounded-md bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center text-[10px] font-mono">
                      {i + 1}
                    </span>
                    <span>{h.title}</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">{h.desc}</p>
                </div>
              ))}
            </div>

            {/* Optional Steps */}
            {currentChapter.steps && currentChapter.steps.length > 0 && (
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-300">
                  Flujo Operativo Paso a Paso
                </div>
                <ol className="space-y-2">
                  {currentChapter.steps.map((st, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-zinc-200">
                      <span className="w-5 h-5 rounded-full bg-white text-zinc-950 font-mono font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{st}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Optional Note */}
            {currentChapter.note && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-100 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{currentChapter.note}</span>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================ */}
        {/* FOOTER NAVIGATION & PROGRESS BAR                             */}
        {/* ============================================================ */}
        <div className="relative z-10 px-4 sm:px-6 py-3 border-t border-white/10 bg-black/50 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={activeChapterIdx <= 0}
            onClick={() => handleSelectChapter(Math.max(0, activeChapterIdx - 1))}
            className="px-3.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.15] border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Capítulo Anterior</span>
          </button>

          <div className="flex-1 max-w-md flex flex-col items-center gap-1">
            <div className="text-[10px] font-mono text-zinc-400">
              CAPÍTULO {currentChapter.number} DE {String(filteredChapters.length).padStart(2, '0')} · {progressPct}%
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={activeChapterIdx >= filteredChapters.length - 1}
            onClick={() => handleSelectChapter(Math.min(filteredChapters.length - 1, activeChapterIdx + 1))}
            className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-black flex items-center gap-1.5 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-md"
          >
            <span className="hidden sm:inline">Siguiente Capítulo</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* FULLSCREEN LIGHTBOX ZOOM OVERLAY */}
      {lightboxFigure && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxFigure(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxFigure(null)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white hover:text-zinc-950 text-white flex items-center justify-center transition cursor-pointer"
            title="Cerrar vista ampliada (Esc)"
          >
            <X className="w-5 h-5" />
          </button>

          <img
            src={lightboxFigure.src}
            alt={lightboxFigure.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-[94vw] object-contain rounded-2xl border border-white/15 shadow-2xl"
          />

          <div className="mt-4 px-5 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-xs text-white max-w-3xl text-center backdrop-blur-md">
            <span className="font-mono font-black text-amber-300 mr-2">{lightboxFigure.tag}</span>
            <span className="font-bold">{lightboxFigure.title}</span>
            <span className="text-zinc-300"> — {lightboxFigure.caption}</span>
          </div>
        </div>
      )}
    </div>
  );
};
