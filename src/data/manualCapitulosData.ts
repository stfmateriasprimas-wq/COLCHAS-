export interface ManualSubFigure {
  tag: string;
  src: string;
  title: string;
  caption: string;
}

export interface ManualSpecItem {
  num: string;
  title: string;
  desc: string;
}

export interface ManualTableData {
  headers: string[];
  rows: string[][];
}

export interface ManualSubSection {
  id: string;
  heading: string;
  paragraphs: string[];
  figures?: ManualSubFigure[];
  specs?: ManualSpecItem[];
  table?: ManualTableData;
  steps?: { badge: string; title: string; desc: string }[];
  note?: { title: string; text: string };
}

export interface ManualChapterFull {
  id: string;
  number: string;
  shortTitle: string;
  kicker: string;
  title: string;
  lead: string;
  subsections: ManualSubSection[];
}

export const MANUAL_CHAPTERS_FULL: ManualChapterFull[] = [
  // =========================================================================
  // CAPÍTULO 01: ACCESO AL SISTEMA (LOGIN Y RECUPERACIÓN DE CLAVE)
  // =========================================================================
  {
    id: 'cap-1',
    number: '01',
    shortTitle: 'Login y Clave',
    kicker: 'Capítulo 01 · Autenticación y Seguridad',
    title: 'Acceso al Sistema (Login y Recuperación de Clave)',
    lead: 'Ingreso seguro a la plataforma mediante identificación corporativa, control de perfiles diferenciados y recuperación de credenciales protegida por código OTP.',
    subsections: [
      {
        id: '1.1',
        heading: '1.1. Pantalla de Inicio de Sesión (Terminal de Acceso Seguro)',
        paragraphs: [
          'Al ingresar a https://colchas.vercel.app desde computador, tablet o teléfono móvil, el sistema presenta la Terminal de Acceso Seguro de STF Group S.A., diseñada bajo comunicación cifrada TLS y sincronizada en tiempo real con el directorio oficial de usuarios corporativos.'
        ],
        figures: [
          {
            tag: 'Figura 1.1',
            src: '/manual-assets/01_login_principal.jpg',
            title: 'Terminal de Acceso Seguro (Login Principal)',
            caption: 'Pantalla principal de inicio de sesión (Login) con acceso por documento/ID, enlace de recuperación y botón de Solicitud Soporte.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Identificación de Usuario',
            desc: 'En el campo ID o Documento de Usuario se puede ingresar el código asignado (ej. 1111, 2222, 3333, ediaz), número de cédula, nombre o correo corporativo autorizado.'
          },
          {
            num: '2',
            title: 'Botón Ingresar al Sistema',
            desc: 'Valida automáticamente el perfil contra la base de usuarios de STF Group y registra el ingreso en la bitácora de auditoría del sistema.'
          },
          {
            num: '3',
            title: 'Recuperación de Contraseña',
            desc: 'El enlace ¿Olvidaste o perdiste tu contraseña? abre el asistente de verificación por código de seguridad (OTP) enviado al correo corporativo.'
          },
          {
            num: '4',
            title: 'Botón Solicitud Soporte',
            desc: 'Ubicado en la esquina superior derecha, conecta directamente con el formulario oficial de mesa de ayuda de la Oficina de Aplicativos STF.'
          }
        ]
      },
      {
        id: '1.2',
        heading: '1.2. Modalidades de Autenticación según Perfil',
        paragraphs: [
          'Para equilibrar la agilidad operativa en planta con la protección de funciones administrativas y forenses, el sistema aplica dos niveles de validación al presionar INGRESAR AL SISTEMA:'
        ],
        table: {
          headers: ['Modalidad', 'Perfiles Aplicables', 'Comportamiento y Reglas de Seguridad'],
          rows: [
            [
              'Acceso Ágil de Planta',
              'Operarios Calidad, Calidad ZF (Atelier), Lavandería (Colfactory) y Clientes',
              'Ingreso directo al digitar el ID o documento autorizado, sin requerir contraseña. El sistema registra automáticamente usuario, fecha, hora y dispositivo en Auditoría.'
            ],
            [
              'Acceso Protegido (Tarjeta 3D)',
              'Administrador (ediaz) y Soporte Técnico (1073524622)',
              'La tarjeta gira en 3D (180°) solicitando contraseña obligatoria. Cuenta con bloqueo temporal progresivo ante intentos fallidos (Nivel 1: 5 min · Nivel 2: 15 min) con temporizador en vivo y alerta a seguridad.'
            ]
          ]
        }
      },
      {
        id: '1.3',
        heading: '1.3. Recuperación de Contraseña (Verificación OTP)',
        paragraphs: [
          'Los perfiles protegidos por contraseña pueden restablecer su clave y desbloquear su cuenta de forma autónoma haciendo clic en ¿Olvidaste o perdiste tu contraseña? desde la pantalla de inicio de sesión.'
        ],
        figures: [
          {
            tag: 'Figura 1.2',
            src: '/manual-assets/02_recuperar_clave.jpg',
            title: 'Modal de Recuperación de Acceso (Paso 1)',
            caption: 'Modal de Recuperación de Acceso (Paso 1) para solicitar el envío del código de seguridad de 6 dígitos al correo corporativo.'
          }
        ],
        steps: [
          {
            badge: '1',
            title: 'Solicitud del código',
            desc: 'Ingresa tu ID o Documento de Usuario (ej. ediaz o 1073524622) y haz clic en ENVIAR CÓDIGO DE RECUPERACIÓN. El sistema remite un código numérico único de 6 dígitos al correo corporativo asociado (mostrado de forma enmascarada por privacidad).'
          },
          {
            badge: '2',
            title: 'Validación OTP y nueva clave',
            desc: 'Digita el código de 6 dígitos (vigente por 15 minutos; permite reenvío cada 60 segundos), define tu nueva contraseña (mínimo 6 caracteres) y confírmala.'
          },
          {
            badge: '3',
            title: 'Desbloqueo y acceso inmediato',
            desc: 'Al confirmar, la nueva contraseña queda activa, se levanta cualquier bloqueo temporal previo y el sistema redirige automáticamente a la pantalla de inicio de sesión.'
          }
        ],
        note: {
          title: 'Nota de Seguridad',
          text: 'Si un documento no figura en el directorio corporativo o requiere alta de nuevo usuario, utiliza el botón amarillo Solicitud Soporte en la esquina superior derecha del Login para gestionar la habilitación con el área de TI.'
        }
      }
    ]
  },

  // =========================================================================
  // CAPÍTULO 02: PANEL PRINCIPAL (INICIO) Y ACCIONES CLAVE
  // =========================================================================
  {
    id: 'cap-2',
    number: '02',
    shortTitle: 'Inicio y Acciones',
    kicker: 'Capítulo 02 · Centro de Control Operativo',
    title: 'Panel Principal (Inicio) y Acciones Clave',
    lead: 'Vista panorámica en tiempo real del flujo de colchas en planta, telemetría de cumplimiento SLA por área y acceso inmediato a las herramientas esenciales del día a día.',
    subsections: [
      {
        id: '2.1',
        heading: '2.1. Panorama General del Módulo de Inicio',
        paragraphs: [
          'Una vez autenticado, el usuario accede al Panel Principal (Inicio), diseñado para ofrecer en una sola pantalla el control total de la operación: barra superior corporativa, menú lateral colapsable (COL), accesos directos de operación, 8 tarjetas KPI en vivo, telemetría de rendimiento por estación y accesos rápidos a los módulos analíticos.'
        ],
        figures: [
          {
            tag: 'Figura 2.1',
            src: '/manual-assets/03_inicio_dashboard.png',
            title: 'Vista Principal de Inicio (Dashboard)',
            caption: 'Vista principal de Inicio: barra corporativa, botones de Nueva Solicitud y Bandeja, 8 tarjetas KPI por etapa, telemetría en vivo y accesos inferiores.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Cabecera y Menú Lateral (COL)',
            desc: 'El botón circular COL expande o contrae la navegación lateral. La barra superior reúne el acceso a CHAT, la insignia interactiva de usuario (para cambiar de perfil), Solicitud Soporte, selector de tema Claro / Oscuro y botón SALIR.'
          },
          {
            num: '2',
            title: 'Botones Centrales de Operación',
            desc: '+ NUEVA SOLICITUD abre el formulario inteligente de registro de colchas; BANDEJA DE SOLICITUDES lleva directamente a la gestión operativa por etapas.'
          },
          {
            num: '3',
            title: 'Tarjetas KPI en Tiempo Real',
            desc: 'Presentan el conteo exacto de Total Histórico, En Proceso y las 6 fases (Pre-Solicitud, Solicitados, Lavandería, Calidad, Evaluado y Finalizados), resaltando las OPs con retraso superior a 3 días hábiles (>3D). Al hacer clic en cualquier tarjeta se despliegan sus OPs.'
          },
          {
            num: '4',
            title: 'Telemetría y Accesos Rápidos',
            desc: 'La sección Rendimiento y Tiempos de Proceso por Área muestra SLA objetivo (48h, 72h, 96h, 24h), porcentaje de rendimiento y tasas de aprobación (APR) vs. rechazo (RECH). Debajo se ubican los 5 accesos directos a Base de Datos, Alertas, Línea de Tiempo, Estadísticas y Cumplimiento.'
          }
        ]
      },
      {
        id: '2.2',
        heading: '2.2. Chat Corporativo en Tiempo Real',
        paragraphs: [
          'Desde el botón verde CHAT en la cabecera se abre la red interna de comunicación corporativa de STF Group, que permite coordinar novedades entre Planta, Zona Franca, Lavandería Colfactory y Colecciones sin salir del sistema.'
        ],
        figures: [
          {
            tag: 'Figura 2.2',
            src: '/manual-assets/04_chat_corporativo.jpg',
            title: 'Chat Corporativo STF en Tiempo Real',
            caption: 'Chat Corporativo STF: sala General fija, 24 contactos para mensajes privados 1 a 1, filtros de OPs en retraso y barra multimedia.'
          }
        ],
        steps: [
          {
            badge: 'A',
            title: 'Sala General y Chats Privados (1 a 1)',
            desc: 'Incluye la sala fija General STF · Control de Calidad visible para todo el equipo y un directorio completo de contactos con indicador de área y rol para conversaciones privadas.'
          },
          {
            badge: 'B',
            title: 'Filtros Rápidos y Alertas',
            desc: 'Pestañas de Todos, Grupos, OPs Retraso y No leídos, además de control de notificaciones y sonido en la parte superior del panel izquierdo.'
          },
          {
            badge: 'C',
            title: 'Mensajería Enriquecida',
            desc: 'Soporta envío de texto, emojis, archivos/imágenes y tarjetas interactivas de OPs (botón +), así como notas de voz directas mediante el ícono de micrófono.'
          }
        ]
      },
      {
        id: '2.3',
        heading: '2.3. Terminal de Solicitud de Soporte Técnico',
        paragraphs: [
          'El botón amarillo Solicitud Soporte (presente tanto en el Login como en la barra superior de Inicio) abre el canal directo con la Dirección de Tecnologías de Información y Desarrollo de Software de STF Group para reportar novedades o solicitar mejoras sobre el aplicativo COLCHAS (STF-COL-02).',
          'El usuario selecciona si requiere una Actualización (mejora funcional) o Soporte Técnico (falla o bloqueo), elige su nombre del listado de operarios, indica su área/módulo, correo para seguimiento, título, descripción detallada y nivel de impacto, y presiona TRANSMITIR SOLICITUD para enviarla en vivo al equipo de desarrollo.'
        ],
        figures: [
          {
            tag: 'Figura 2.3',
            src: '/manual-assets/05_solicitud_soporte.png',
            title: 'Terminal de Solicitud Soporte Técnico',
            caption: 'Terminal de Solicitud Soporte Técnico con clasificación de requerimiento (Actualización / Soporte), nivel de impacto y transmisión en vivo.'
          }
        ]
      },
      {
        id: '2.4',
        heading: '2.4. Registro de Nueva Solicitud',
        paragraphs: [
          'Al hacer clic en + NUEVA SOLICITUD desde Inicio, se despliega el formulario inteligente de creación de colchas textiles, integrado directamente con la hoja oficial de Google Sheets Monitoreo.'
        ],
        figures: [
          {
            tag: 'Figura 2.4',
            src: '/manual-assets/06_nueva_solicitud.jpg',
            title: 'Formulario de Registro de Nueva Solicitud',
            caption: 'Registro de Nueva Solicitud: selector de etapa origen, búsqueda inteligente sincronizada con Monitoreo, datos técnicos y carga fotográfica.'
          }
        ],
        steps: [
          {
            badge: '1',
            title: 'Búsqueda Inteligente de OP (Monitoreo)',
            desc: 'Digita el número de OP, tela, referencia o código MT (o pulsa VER OPs POR HACER). Al elegir un registro se autocompletan automáticamente Tela, Código Material (MT#), Color, OP y Referencia. Si no existe en Monitoreo, se puede activar el Ingreso manual.'
          },
          {
            badge: '2',
            title: 'Datos Técnicos y Pruebas Textiles',
            desc: 'Completa el Número de Rollos y Código de Lote. Opcionalmente despliega + Agregar Pruebas Técnicas para registrar medida inicial y porcentajes de encogimiento en trama y urdimbre.'
          },
          {
            badge: '3',
            title: 'Observaciones, Fotografía y Registro',
            desc: 'Agrega comentarios iniciales para Lavandería, adjunta la Fotografía de Colcha Textil desde cámara o galería y presiona REGISTRAR SOLICITUD. La OP se crea automáticamente en PRE-SOLICITUD (Atelier ZF) o SOLICITADOS (Planta Calidad).'
          }
        ]
      },
      {
        id: '2.5',
        heading: '2.5. Ficha Técnica de OP, Evidencia Fotográfica y Línea de Tiempo',
        paragraphs: [
          'Al seleccionar cualquier OP desde las tarjetas de Inicio o desde la Bandeja, se abre la Ficha Técnica con dos pestañas principales: Ficha Técnica y Datos y Línea de Tiempo.',
          'La pestaña Línea de Tiempo muestra de manera gráfica el recorrido de la colcha por las 6 estaciones (Atelier ZF → Despacho → Colfactory ZF → Laboratorio → Colfactory → Liberada), resumiendo fecha de creación, tiempo total en planta frente al límite SLA de 3 días y estado actual del proceso.'
        ],
        figures: [
          {
            tag: 'Figura 2.5',
            src: '/manual-assets/07_ficha_tecnica_op.png',
            title: 'Pestaña Ficha Técnica y Datos',
            caption: 'Pestaña Ficha Técnica y Datos: especificaciones de la colcha, galería de 2 fotografías sincronizadas en Google Drive y Código QR oficial.'
          },
          {
            tag: 'Figura 2.6',
            src: '/manual-assets/08_ficha_linea_tiempo.jpg',
            title: 'Pestaña Línea de Tiempo de la OP',
            caption: 'Pestaña Línea de Tiempo de la OP: avance visual por los 6 sectores (Completado, En Proceso y Pendiente) y auditoría de cumplimiento SLA.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Especificaciones y SLA en Vivo',
            desc: 'Consolida Referencia, Tela, MT, Color, Lote, Total Rollos, Área actual, Dictamen, Operario que registró, fecha exacta de inicio, tiempo acumulado en días/horas hábiles y observaciones iniciales.'
          },
          {
            num: '2',
            title: 'Registro Fotográfico (2 Fotos en Drive)',
            desc: 'Gestiona la Foto 1 (Muestra Inicial) y la Foto 2 (Post-Lavado Calidad) con carga directa a Google Drive, opción de reemplazo y enlace directo a la Carpeta Oficial en Drive.'
          },
          {
            num: '3',
            title: 'Código QR Público en Tiempo Real',
            desc: 'Genera el código QR oficial con logo STF y enlace copiable para consultar la OP y sus 2 fotos desde cualquier celular sin pedir inicio de sesión.'
          },
          {
            num: '4',
            title: 'Acciones Superiores Rápidas',
            desc: 'Desde la cabecera del modal se puede abrir el Centro de Impresión (Imprimir Etiqueta) o disparar un reporte directo (Enviar Reporte).'
          }
        ]
      },
      {
        id: '2.6',
        heading: '2.6. Centro de Impresión de Etiquetas Térmicas (100mm × 100mm)',
        paragraphs: [
          'Al pulsar Imprimir Etiqueta (o inmediatamente después de registrar una nueva solicitud), se abre el Centro de Impresión de Etiquetas calibrado al formato estándar industrial 4" × 4" (100 × 100 mm) para impresoras térmicas Zebra y Sato.'
        ],
        figures: [
          {
            tag: 'Figura 2.7',
            src: '/manual-assets/09_centro_impresion.png',
            title: 'Centro de Impresión 100×100 mm',
            caption: 'Centro de Impresión 100×100 mm: simulación fiel de la etiqueta adhesiva 4"×4", verificación de datos, enlace móvil QR y comando directo de impresión.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Vista Previa Exacta 4" × 4"',
            desc: 'Muestra el diseño real que saldrá en la etiqueta adhesiva: encabezado COLCHAS STF, OP/Referencia, Tela, Color, Rollos, MT, Lotes, Dictamen, Observación de Operario/Calidad y el Código QR de trazabilidad.'
          },
          {
            num: '2',
            title: 'Verificación y Enlace Móvil Público',
            desc: 'Permite validar cada campo antes de imprimir, confirmar la fotografía adjunta (Ver Foto) y copiar o probar el enlace público 100% accesible desde teléfonos móviles.'
          }
        ],
        note: {
          title: 'Opciones de Salida',
          text: 'Utiliza IMPRIMIR ETIQUETA AHORA para enviar la orden directa a la impresora térmica sin ventanas emergentes bloqueadas, o Descargar PDF 4x4" si necesitas guardar o compartir el archivo exacto de 100 × 100 mm.'
        }
      }
    ]
  },

  // =========================================================================
  // CAPÍTULO 03: BANDEJA DE SOLICITUDES Y GESTIÓN POR ETAPAS
  // =========================================================================
  {
    id: 'cap-3',
    number: '03',
    shortTitle: 'Solicitudes (6 Fases)',
    kicker: 'Capítulo 03 · Operación y Flujo Textil',
    title: 'Bandeja de Solicitudes y Gestión por Etapas',
    lead: 'Seguimiento operativo detallado de cada Orden de Producción (OP) a través de las 6 fases del circuito textil, con búsqueda en vivo, filtros por estación, auditoría de calidad en tarjeta y control de liberación.',
    subsections: [
      {
        id: '3.1',
        heading: '3.1. Vista General y Controles de la Bandeja (Total en Proceso)',
        paragraphs: [
          'El módulo de Solicitudes centraliza todas las OPs activas e históricas en formato de tarjetas operativas. En la parte superior dispone de una barra de búsqueda instantánea (por OP, Referencia, Tela, Color, Fecha o MT), ordenamiento cronológico (Más Recientes / Más Antiguos) y 8 tarjetas de filtro rápido que muestran el conteo en vivo y las OPs que superan 3 días hábiles (>3D).'
        ],
        figures: [
          {
            tag: 'Figura 3.1',
            src: '/manual-assets/10_solicitudes_en_proceso.jpg',
            title: 'Bandeja de Solicitudes — Total en Proceso',
            caption: 'Bandeja de Solicitudes en filtro Total en Proceso: buscador global, orden cronológico, 8 filtros de etapa y anatomía de tarjeta de OP.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Anatomía de la Tarjeta de OP',
            desc: 'Cada tarjeta muestra el estado actual, fecha de registro, días hábiles transcurridos, código OP / REF, tela, responsable, color, rollos procesados, miniatura fotográfica y enlace directo Ver Ficha →.'
          },
          {
            num: '2',
            title: 'Barra de Progreso y Acciones',
            desc: 'La línea inferior resalta la fase exacta en las 6 estaciones (Pre-Sol. → Solicitado → Lavandería → Calidad → Evaluado → Finalizado), junto con la ubicación, último control y botones VER DETALLE e IMPRIMIR (más ELIMINAR exclusivo del perfil ediaz).'
          }
        ]
      },
      {
        id: '3.2',
        heading: '3.2. Etapa 1 (Pre-Solicitud — Atelier ZF) y Etapa 2 (Solicitados)',
        paragraphs: [
          'Las colchas ingresan al flujo por dos puntos de origen según el perfil del operario que las registra: Pre-Solicitud para muestras originadas en Zona Franca / Atelier, y Solicitados para muestras originadas en Calidad Planta Principal en tránsito a Lavandería.'
        ],
        figures: [
          {
            tag: 'Figura 3.2',
            src: '/manual-assets/11_solicitudes_pre_solicitud.png',
            title: 'Etapa PRE-SOLICITUD (Atelier ZF)',
            caption: 'Etapa PRE-SOLICITUD (Atelier ZF): insignia de alerta SLA y botón rápido "+ CARGAR FOTO (Automático a Drive)" cuando falta la evidencia inicial.'
          },
          {
            tag: 'Figura 3.3',
            src: '/manual-assets/12_solicitudes_solicitados.png',
            title: 'Etapa SOLICITADOS (Tránsito / Despacho)',
            caption: 'Etapa SOLICITADOS (Tránsito / Despacho): muestra activa con fotografía inicial registrada lista para recepción en Lavandería Colfactory.'
          }
        ]
      },
      {
        id: '3.3',
        heading: '3.3. Etapa 3: Lavandería (Colfactory ZF)',
        paragraphs: [
          'En la pestaña LAVANDERÍA se visualizan las colchas que se encuentran actualmente en proceso de lavado industrial en Colfactory ZF. Desde el perfil de Lavandería o Administrador, esta estación permite despachar la muestra lavada hacia Calidad o ejecutar una Devolución por Error que retorna la OP a su etapa de origen con la novedad documentada.'
        ],
        figures: [
          {
            tag: 'Figura 3.4',
            src: '/manual-assets/13_solicitudes_lavanderia.jpg',
            title: 'Etapa LAVANDERÍA (Colfactory ZF)',
            caption: 'Etapa LAVANDERÍA: control de rollos en lavado, seguimiento de días hábiles y trazabilidad del último responsable (Colfactory).'
          }
        ]
      },
      {
        id: '3.4',
        heading: '3.4. Etapa 4: Calidad (Auditoría Final STF)',
        paragraphs: [
          'Cuando la colcha retorna de Lavandería, ingresa a la estación CALIDAD (Laboratorio STF). Para agilizar la inspección, cada tarjeta habilita directamente el panel integrado CONTROL DE CALIDAD (STF) · AUDITORÍA FINAL.'
        ],
        figures: [
          {
            tag: 'Figura 3.5',
            src: '/manual-assets/14_solicitudes_calidad.jpg',
            title: 'Etapa CALIDAD — Auditoría Final STF',
            caption: 'Etapa CALIDAD: panel integrado de Auditoría Final con selección de Veredicto (Aprobado, Aprobado en Gama o Rechazado), observación técnica y Foto 2.'
          }
        ],
        steps: [
          {
            badge: '1',
            title: 'Selección de Veredicto (Obligatorio)',
            desc: 'El inspector elige el dictamen oficial entre APROBADO, APROBADO EN GAMA o RECHAZADO.'
          },
          {
            badge: '2',
            title: 'Observación Final y Foto 2 (Post-Lavado)',
            desc: 'Registra el concepto técnico de calidad y carga la segunda evidencia fotográfica mediante ACTUALIZAR FOTO (respaldada automáticamente en Google Drive).'
          },
          {
            badge: '3',
            title: 'Envío a Evaluado y Enviado',
            desc: 'Al pulsar ENVIAR A EVALUADO Y ENVIADO →, la OP avanza a la etapa 5 (Evaluado y Enviado, visible únicamente para Calidad, Lavandería y Administrador) para que Colfactory/Admin proceda con su cierre definitivo.'
          }
        ]
      },
      {
        id: '3.5',
        heading: '3.5. Etapa 6: Finalizados (Muestras Liberadas)',
        paragraphs: [
          'Una vez liberada por Lavandería (Factory) o Administrador, la OP pasa a la pestaña FINALIZADOS. En este estado el reloj de retraso SLA se detiene permanentemente y la tarjeta exhibe el veredicto definitivo y las dos evidencias fotográficas (1. Inicial y 2. Calidad).'
        ],
        figures: [
          {
            tag: 'Figura 3.6',
            src: '/manual-assets/15_solicitudes_finalizados.png',
            title: 'Etapa FINALIZADOS — Muestras Liberadas',
            caption: 'Etapa FINALIZADOS: órdenes liberadas con sello de dictamen (Aprobado / Aprobado en Gama), doble galería fotográfica e impresión de etiqueta final.'
          }
        ],
        note: {
          title: 'Nota de Control y Trazabilidad',
          text: 'En cualquier pestaña de la Bandeja, la píldora flotante verde en la esquina inferior derecha (550 OPS) permite desplazarse rápidamente al inicio o al final del listado sin perder el filtro activo.'
        }
      }
    ]
  },

  // =========================================================================
  // CAPÍTULO 04: BASE DE DATOS MAESTRA DE TRAZABILIDAD TEXTIL
  // =========================================================================
  {
    id: 'cap-4',
    number: '04',
    shortTitle: 'Base de Datos',
    kicker: 'Capítulo 04 · Repositorio Histórico en Vivo',
    title: 'Base de Datos Maestra de Trazabilidad Textil',
    lead: 'Consolidado completo en tiempo real de todas las Órdenes de Producción (OPs) procesadas en Planta STF Group y Atelier Zona Franca, sincronizado directamente con Google Sheets (01_BASE_DE_DATOS).',
    subsections: [
      {
        id: '4.1',
        heading: '4.1. Sincronización, Indicadores y Distribución por Área',
        paragraphs: [
          'La vista de Base de Datos Maestra ofrece lectura directa e instantánea desde Google Sheets mediante el botón Sincronizar BD. En la parte superior resume 8 indicadores clave (Total BD, En Proceso, Pre-Solicitud, Solicitados, Lavandería, Calidad, Finalizados con desglose Aprobados/Rechazados y OPs Sin Fotos) seguidos del panel interactivo de Carga y Distribución Operativa por Área.'
        ],
        figures: [
          {
            tag: 'Figura 4.1',
            src: '/manual-assets/16_base_datos_areas.jpg',
            title: 'Base de Datos Maestra y Distribución por Área',
            caption: 'Base de Datos Maestra: botón Sincronizar BD, distribución de carga por las 4 áreas operativas, filtro desplegable de Áreas y tabla maestra con acciones directas.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Carga y Distribución por Área',
            desc: 'Cuatro tarjetas clicables (Calidad ZF / Atelier, Calidad Planta STF, Lavandería Colfactory y Auditoría y Calidad) muestran OPs activas vs. finalizadas y filtran automáticamente la tabla al hacer clic.'
          },
          {
            num: '2',
            title: 'Acciones Directas en Fila',
            desc: 'Cada registro incluye botones operativos para avanzar la OP de etapa (ej. A LAVANDERÍA →), abrir su ficha técnica (ícono ojo), imprimir etiqueta 4"×4" y cargar fotografías faltantes desde la columna FOTO.'
          }
        ]
      },
      {
        id: '4.2',
        heading: '4.2. Buscador Global y Filtros Combinados por Estado',
        paragraphs: [
          'Para auditorías rápidas o localización de lotes específicos, la tabla cuenta con un buscador global (por OP, Referencia, Tela, Inspector o Código MT), 9 píldoras de acceso rápido y selectores combinables por Área y Estado / Dictamen.'
        ],
        figures: [
          {
            tag: 'Figura 4.2',
            src: '/manual-assets/17_base_datos_estados.jpg',
            title: 'Filtros Avanzados por Estado y Dictamen',
            caption: 'Filtros avanzados por Estado y Dictamen (Sin Fotos, Pre-Solicitud, Solicitado, Lavandería, En Calidad, Finalizados, Aprobados y Rechazados).'
          }
        ],
        note: {
          title: 'Control de Evidencia Fotográfica y Eliminaciones',
          text: 'El filtro dedicado Sin Fotos permite identificar al instante las OPs pendientes de respaldo visual para completarlas directamente hacia Google Drive. Al final del módulo se conserva además el registro histórico de OPs Eliminadas para trazabilidad administrativa.'
        }
      }
    ]
  },

  // =========================================================================
  // CAPÍTULO 05: CENTRAL DE ALERTAS DE RETRASO (SLA > 3 DÍAS)
  // =========================================================================
  {
    id: 'cap-5',
    number: '05',
    shortTitle: 'Alertas SLA',
    kicker: 'Capítulo 05 · Gestión de Riesgos y Tiempos',
    title: 'Central de Alertas de Retraso (SLA > 3 Días)',
    lead: 'Monitoreo automático de Órdenes de Producción activas que superan el acuerdo de nivel de servicio (SLA) de 3 días hábiles, con filtros por estación, sincronización con Google Sheets y canales de escalamiento.',
    subsections: [
      {
        id: '5.1',
        heading: '5.1. Regla Oficial de Cálculo SLA y Panel de Desviaciones',
        paragraphs: [
          'El motor SLA del sistema calcula el tiempo real transcurrido en planta respetando el horario laboral oficial de STF Group S.A.: Lunes a Sábado de 6:00 a. m. a 6:00 p. m. (12 horas hábiles por día, excluyendo domingos). Toda OP activa que supere 3 días hábiles sin finalizar ingresa automáticamente a la Central de Alertas.'
        ],
        figures: [
          {
            tag: 'Figura 5.1',
            src: '/manual-assets/18_alertas_sla.png',
            title: 'Central de Alertas de Retraso (SLA > 3 Días)',
            caption: 'Central de Alertas de Retraso: contador global de desviaciones, filtros por área, buscador interno, detalle de días hábiles/exceso SLA y enlace directo a Google Sheets (ALERTAS).'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Filtros por Área y Buscador',
            desc: 'Permite aislar retrasos en Consolidado, Solicitados, Lavandería, Pre-Solicitud, Calidad o Evaluado y buscar instantáneamente por OP, referencia, tela o responsable.'
          },
          {
            num: '2',
            title: 'Métrica Exacta de Desviación',
            desc: 'Cada fila detalla la Fecha de Solicitud, Días y Horas Hábiles totales, la etiqueta roja de Retraso SLA (+X días), el responsable actual y el botón FICHA para inspeccionar la OP al instante.'
          },
          {
            num: '3',
            title: 'Sincronización con Hoja ALERTAS',
            desc: 'Las desviaciones se sincronizan en vivo con la pestaña ALERTAS de Google Sheets, accesible directamente desde el enlace inferior Ver Hoja Google Sheets (ALERTAS) ↗.'
          },
          {
            num: '4',
            title: 'Escalamiento Administrativo',
            desc: 'Desde perfiles de Administrador, este módulo habilita además el envío selectivo de alertas por Correo Electrónico (vía Apps Script), notificaciones de emergencia por WhatsApp (wa.me) y exportación a Excel.'
          }
        ],
        note: {
          title: 'Cierre Automático de Alertas',
          text: 'En el momento en que una OP retrasada es liberada y pasa al estado FINALIZADO, desaparece automáticamente de la Central de Alertas y se retira de la lista de desviaciones activas.'
        }
      }
    ]
  },

  // =========================================================================
  // CAPÍTULO 06: LÍNEA DE TIEMPO Y EVALUACIÓN DE PROCESOS
  // =========================================================================
  {
    id: 'cap-6',
    number: '06',
    shortTitle: 'Línea de Tiempo',
    kicker: 'Capítulo 06 · Auditoría Cronológica de Planta',
    title: 'Línea de Tiempo y Evaluación de Procesos',
    lead: 'Auditoría cronológica verificada por Orden de Producción (OP) que mide en tiempo real la permanencia en cada estación de trabajo y facilita la detección inmediata de cuellos de botella.',
    subsections: [
      {
        id: '6.1',
        heading: '6.1. Indicadores Globales y Medición por Estación de Trabajo',
        paragraphs: [
          'La cabecera del módulo resume 4 KPIs de desempeño temporal (Total OPs, Lead Time Promedio en días y horas hábiles, OPs en Retraso >3D y Cumplimiento SLA 3 Días). La vista se divide en un selector maestro a la izquierda y el panel de auditoría cronológica a la derecha.'
        ],
        figures: [
          {
            tag: 'Figura 6.1',
            src: '/manual-assets/19_linea_tiempo.png',
            title: 'Línea de Tiempo y Evaluación de Procesos',
            caption: 'Línea de Tiempo y Evaluación de Procesos: KPIs de ciclo, selector lateral con filtros rápidos y medición automática en vivo por lugar de trabajo.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Selector Maestro de OP',
            desc: 'Permite buscar por OP, tela o referencia y filtrar por Todas, Retraso, En Proceso o Finalizadas. Al seleccionar una OP se actualiza de inmediato todo el panel derecho.'
          },
          {
            num: '2',
            title: 'Resumen Cronológico de la OP',
            desc: 'Desglosa Fecha de Creación y Responsable, Tiempo Total en Planta (días y horas laborales), Estado SLA (Liberada / Cumplido o retraso), Rollos Procesados y acceso directo Ver Ficha Completa >.'
          },
          {
            num: '3',
            title: 'Medición Automática por Lugar de Trabajo',
            desc: 'Registra en vivo entrada, salida, permanencia y responsable en las 4 estaciones principales: 1. Tránsito, 2. Lavandería, 3. Calidad Lab (incluyendo dictamen emitido) y 4. Factory / Liberada.'
          },
          {
            num: '4',
            title: 'Trazabilidad Integral de Etapas',
            desc: 'En la parte inferior despliega el progreso detallado de las 6 etapas (6 de 6 Etapas · 100%) con código de color para estados Completado, En Proceso, Pendiente y Retraso.'
          }
        ]
      }
    ]
  },

  // =========================================================================
  // CAPÍTULO 07: MÉTRICAS E INDICADORES STF (ESTADÍSTICAS)
  // =========================================================================
  {
    id: 'cap-7',
    number: '07',
    shortTitle: 'Estadísticas',
    kicker: 'Capítulo 07 · Inteligencia de Datos y Analítica',
    title: 'Métricas e Indicadores STF (Estadísticas)',
    lead: 'Suite analítica interactiva en 4 sub-módulos — Tasa de Aprobación, Procesado por Día, Productividad y Efectividad / Cuellos de Botella — diseñada para decisiones técnicas y comités semanales.',
    subsections: [
      {
        id: '7.1',
        heading: '7.1. Tasa de Aprobación y Detalle de Lotes Rechazados',
        paragraphs: [
          'La primera vista presenta el Consolidado de Calidad (Enero – Diciembre) con selector mensual interactivo, indicador circular de conformidad técnica (Lotes Aprobados vs. Lotes Rechazados) y acceso directo al detalle de cada OP evaluada.'
        ],
        figures: [
          {
            tag: 'Figura 7.1',
            src: '/manual-assets/20_estadisticas_aprobacion.jpg',
            title: 'Sub-módulo Tasa de Aprobación',
            caption: 'Sub-módulo Tasa de Aprobación: consolidado anual y mensual, indicador central de dictamen y conteo de lotes aprobados vs. rechazados.'
          },
          {
            tag: 'Figura 7.2',
            src: '/manual-assets/21_estadisticas_rechazados.png',
            title: 'Identificación y Detalle de OPs / Lotes Rechazados',
            caption: 'Identificación y Detalle de OPs / Lotes Rechazados: código OP, referencia, tela, causa técnica específica, metraje afectado y fecha.'
          }
        ]
      },
      {
        id: '7.2',
        heading: '7.2. Procesado por Día (Por Área y por Trabajador)',
        paragraphs: [
          'Anclado en vivo a la hoja 01_BASE_DE_DATOS de Google Sheets, este sub-módulo cuantifica con precisión cuántas colchas, metros y rollos se procesan en cada jornada laboral, incluyendo una barra de fechas activas y la tendencia de los últimos 7 días.'
        ],
        figures: [
          {
            tag: 'Figura 7.3',
            src: '/manual-assets/22_estadisticas_procesado_dia.jpg',
            title: 'Sub-módulo Procesado por Día',
            caption: 'Sub-módulo Procesado por Día: selector de fechas detectadas en Sheets, métricas diarias (OPs, Metraje, Rollos, Conformidad) y tendencia de 7 días.'
          },
          {
            tag: 'Figura 7.4',
            src: '/manual-assets/23_estadisticas_procesado_areas.jpg',
            title: 'Desglose Diario por Área y Trabajador',
            caption: 'Desglose diario por Área Operativa (Calidad ZF, Lavandería, Calidad Lab y Colecciones) y auditoría individual por trabajador/inspector con botón "Ver OPs Procesadas".'
          }
        ]
      },
      {
        id: '7.3',
        heading: '7.3. Indicador de Productividad y Tiempos por Área',
        paragraphs: [
          'Evalúa la eficiencia mensual frente al Lead Time completo SLA (240 horas hábiles), separando Horas Productivas Efectivas, Horas de Transporte Inter-Planta (24h estimadas por traslado externo entre planta y lavandería) y Tiempos Muertos.'
        ],
        figures: [
          {
            tag: 'Figura 7.5',
            src: '/manual-assets/24_estadisticas_productividad.jpg',
            title: 'Sub-módulo Productividad',
            caption: 'Sub-módulo Productividad: parámetros logísticos inter-planta, filtro mensual y KPIs de eficiencia SLA, horas productivas, transporte y tiempos muertos.'
          },
          {
            tag: 'Figura 7.6',
            src: '/manual-assets/25_estadisticas_productividad_graficos.png',
            title: 'Gráfico Mensual y Eficiencia por Área Operativa',
            caption: 'Gráfico mensual intercambiable (Eficiencia %, Metraje Mt y Desglose Tiempos h) y comparativa de eficiencia real frente al SLA estipulado en las 4 fases.'
          }
        ]
      },
      {
        id: '7.4',
        heading: '7.4. Efectividad, Rendimiento y Diagnóstico de Cuellos de Botella',
        paragraphs: [
          'El cuarto sub-módulo realiza la cronometría de procesos midiendo horas reales invertidas, tiempos muertos y OPs en cola por cada fase, rematando con un Diagnóstico Operativo Automático que identifica cuellos de botella críticos/moderados y sugiere acciones correctivas concretas.'
        ],
        figures: [
          {
            tag: 'Figura 7.7',
            src: '/manual-assets/26_estadisticas_rendimiento.png',
            title: 'Sub-módulo Efectividad y Rendimiento',
            caption: 'Sub-módulo Efectividad y Rendimiento: cumplimiento SLA de tiempos, tiempo promedio de ciclo, identificación de cuello principal y cronometría por fase.'
          },
          {
            tag: 'Figura 7.8',
            src: '/manual-assets/27_estadisticas_cuellos_botella.png',
            title: 'Diagnóstico Operativo de Cuellos de Botella',
            caption: 'Diagnóstico Operativo: Análisis de Cuellos de Botella y Retención de Carga con horas muertas por OP, cola retenida y acción correctiva recomendada.'
          }
        ],
        note: {
          title: 'Herramientas Exclusivas para Administrador',
          text: 'Los perfiles de Administrador disponen además en este módulo de la configuración de Parámetros KPI y del generador de Reporte de Comité (PDF / Excel) listo para reuniones semanales de dirección.'
        }
      }
    ]
  },

  // =========================================================================
  // CAPÍTULO 08: INDICADOR DE CUMPLIMIENTO, COBERTURA Y OTIF
  // =========================================================================
  {
    id: 'cap-8',
    number: '08',
    shortTitle: 'Cumplimiento OTIF',
    kicker: 'Capítulo 08 · Eficiencia Operativa y Estándar OTIF',
    title: 'Indicador de Cumplimiento, Cobertura y OTIF',
    lead: 'Medición integrada en tiempo real de oportunidad operativa (SLA ≤ 3 días hábiles), conformidad técnica textil, indicador integral OTIF y radar prioritario de OPs en riesgo.',
    subsections: [
      {
        id: '8.1',
        heading: '8.1. Panel Ejecutivo de Cumplimiento SLA, Calidad Técnica y OTIF',
        paragraphs: [
          'El módulo de Cumplimiento permite evaluar el desempeño por ventana de tiempo (7 Días, 15 Días, 30 Días o Histórico) y alternar el enfoque de medición entre el Consolidado Global y el Circuito Activo en Planta.'
        ],
        figures: [
          {
            tag: 'Figura 8.1',
            src: '/manual-assets/28_cumplimiento_otif.png',
            title: 'Tablero de Cumplimiento y Cobertura',
            caption: 'Tablero de Cumplimiento y Cobertura: Cumplimiento Global SLA, Índice de Calidad Técnica, Índice Integral OTIF (Estándar Dorado) y cobertura de las 6 fases.'
          }
        ],
        specs: [
          {
            num: '1',
            title: 'Cumplimiento Global SLA',
            desc: 'Mide el porcentaje de OPs cumplidas o liberadas dentro del acuerdo de 3 días hábiles, comparando A Tiempo / Liberadas frente a Con Retraso (>3d) y mostrando el Lead Time promedio.'
          },
          {
            num: '2',
            title: 'Índice de Calidad Técnica',
            desc: 'Resume la tasa de aprobación real del laboratorio desglosada en Aprobado, En Gama y Rechazo, junto al metraje total amparado y rollos equivalentes.'
          },
          {
            num: '3',
            title: 'Índice Integral OTIF (Estándar Dorado)',
            desc: 'Exige el cumplimiento simultáneo de la doble condición: Calidad Aprobada y Ciclo de Entrega sin Alertas SLA, garantizando flujo continuo hacia los talleres de corte.'
          },
          {
            num: '4',
            title: 'Cobertura Operativa por 6 Fases',
            desc: 'Muestra volumen de OPs, participación porcentual, metros estimados y retrasos en cada etapa: 01. Atelier ZF, 02. Solicitado, 03. Colfactory, 04. Laboratorio, 05. Evaluado y 06. Liberados.'
          }
        ]
      },
      {
        id: '8.2',
        heading: '8.2. Radar de OPs en Riesgo',
        paragraphs: [
          'En la sección inferior del módulo se despliega el Radar de OPs en Riesgo, un listado priorizado de los lotes activos que superan el límite máximo de 3 días hábiles y afectan directamente el indicador de cumplimiento.'
        ],
        figures: [
          {
            tag: 'Figura 8.2',
            src: '/manual-assets/29_cumplimiento_radar_riesgo.png',
            title: 'Radar de OPs en Riesgo (>3 Días)',
            caption: 'Radar de OPs en Riesgo: tabla priorizada con OP/Ref, Tela/Color, Estado actual, Tiempo hábil acumulado, Exceso SLA y acceso directo "Ver Ficha".'
          }
        ],
        note: {
          title: 'Acción Prioritaria',
          text: 'Cada registro del radar cuenta con el botón Ver Ficha para auditar las observaciones y fotografías de la OP y coordinar su agilización inmediata por Chat o transferencia.'
        }
      }
    ]
  }
];
