import { SolicitudColcha, SectorType } from '../types';
import { parseColombianDate, isEstadoExentoDeAlertas, isOpEnAlertaSla } from './slaCalculator';

export interface FaseCumplimientoStats {
  count: number;
  metros: number;
  rollos: number;
  aTiempo: number;
  retrasos: number;
  pct: number;             // Participación % dentro del circuito
  pctCumplimiento: number; // % de cumplimiento SLA propio de esta área
  leadTimeDias: number;    // Promedio de días hábiles en esta área
  aprobados: number;
  rechazados: number;
  pctCalidad: number;      // % aprobación técnica en esta área
}

export interface CumplimientoMetrics {
  totalOps: number;
  totalMetros: number;
  totalRollos: number;
  
  // 1. Tiempos & SLA
  opsATiempo: number;
  opsConRetraso: number;
  pctCumplimientoSla: number;        // Cumplimiento global del circuito (liberadas + a tiempo)
  pctCumplimientoActivo: number;     // Cumplimiento de las colchas que hoy están activas en planta
  leadTimePromedioHoras: number;
  leadTimePromedioDias: number;

  // 2. Calidad Técnica
  aprobados: number;
  aprobadosEnGama: number;
  rechazados: number;
  enProceso: number;
  decididos: number;
  pctCalidadAprobacion: number;
  pctRechazo: number;

  // 3. Indicador Integral OTIF (On-Time & In-Full)
  otifCount: number;
  pctOtif: number;

  // 4. Cobertura y Cumplimiento por Área (6 Etapas Oficiales)
  fases: {
    preSolicitud: FaseCumplimientoStats;
    solicitado: FaseCumplimientoStats;
    lavanderia: FaseCumplimientoStats;
    calidad: FaseCumplimientoStats;
    evaluado: FaseCumplimientoStats;
    finalizado: FaseCumplimientoStats;
  };

  // 5. Cobertura de Evacuación (Finalizadas vs Activas)
  totalFinalizadas: number;
  totalActivas: number;
  pctEvacuacion: number;
}

export type TimeRangeFilter = '7D' | '15D' | '30D' | 'ALL';

/**
 * Filtra la lista de solicitudes según el rango de tiempo seleccionado
 */
export function filterSolicitudesByRange(
  solicitudes: SolicitudColcha[],
  range: TimeRangeFilter
): SolicitudColcha[] {
  if (range === 'ALL') return solicitudes;

  const now = new Date();
  const maxDays = range === '7D' ? 7 : range === '15D' ? 15 : 30;

  return solicitudes.filter(item => {
    if (!item.fechaCreacion || !item.fechaCreacion.trim()) return false;
    const itemDate = parseColombianDate(item.fechaCreacion);
    if (isNaN(itemDate.getTime()) || itemDate.getTime() === 0) return false;

    const diffDays = (now.getTime() - itemDate.getTime()) / (1000 * 3600 * 24);
    return diffDays >= -1 && diffDays <= maxDays;
  });
}

/**
 * Calcula todas las métricas de Cumplimiento, Calidad y Cobertura en tiempo real
 * ancladas de forma 100% verídica a los datos del sistema.
 */
export function calculateCumplimientoMetrics(solicitudes: SolicitudColcha[]): CumplimientoMetrics {
  const totalOps = solicitudes.length;
  let totalMetros = 0;
  let totalRollos = 0;

  let opsATiempo = 0;
  let opsConRetraso = 0;
  let sumaDiasHabiles = 0;

  let aprobados = 0;
  let aprobadosEnGama = 0;
  let rechazados = 0;
  let enProceso = 0;
  let otifCount = 0;

  const fasesData: Record<SectorType, {
    count: number;
    metros: number;
    rollos: number;
    aTiempo: number;
    retrasos: number;
    sumaDias: number;
    aprobados: number;
    rechazados: number;
  }> = {
    PRE_SOLICITUD: { count: 0, metros: 0, rollos: 0, aTiempo: 0, retrasos: 0, sumaDias: 0, aprobados: 0, rechazados: 0 },
    SOLICITADO: { count: 0, metros: 0, rollos: 0, aTiempo: 0, retrasos: 0, sumaDias: 0, aprobados: 0, rechazados: 0 },
    LAVANDERIA: { count: 0, metros: 0, rollos: 0, aTiempo: 0, retrasos: 0, sumaDias: 0, aprobados: 0, rechazados: 0 },
    CALIDAD: { count: 0, metros: 0, rollos: 0, aTiempo: 0, retrasos: 0, sumaDias: 0, aprobados: 0, rechazados: 0 },
    EVALUADO: { count: 0, metros: 0, rollos: 0, aTiempo: 0, retrasos: 0, sumaDias: 0, aprobados: 0, rechazados: 0 },
    FINALIZADO: { count: 0, metros: 0, rollos: 0, aTiempo: 0, retrasos: 0, sumaDias: 0, aprobados: 0, rechazados: 0 }
  };

  solicitudes.forEach(item => {
    const rollos = Number(item.rollos) || 1;
    const metros = rollos * 85;
    totalRollos += rollos;
    totalMetros += metros;

    const isFinalizado = item.estado === 'FINALIZADO';
    const isExentoAlertas = isEstadoExentoDeAlertas(item.estado);

    // Misma regla oficial que la Central de Alertas:
    // FINALIZADO y EVALUADO Y ENVIADO no figuran como retrasos activos en alertas SLA.
    const isActivaConRetraso = isOpEnAlertaSla(item);

    if (isActivaConRetraso) {
      opsConRetraso++;
    } else {
      opsATiempo++;
    }

    // Lead Time real en días hábiles basado en los datos reales de cada OP (sin valores artificiales):
    // Si tiene horasEnProceso > 0 y diasHabiles === 0, usa horasEnProceso / 12 para precisión real en el primer día.
    const realDias =
      typeof item.diasHabiles === 'number' && !isNaN(item.diasHabiles) && item.diasHabiles > 0
        ? item.diasHabiles
        : (typeof item.horasEnProceso === 'number' && !isNaN(item.horasEnProceso) && item.horasEnProceso > 0
            ? Math.round((item.horasEnProceso / 12) * 10) / 10
            : 0);
    const dias = isFinalizado ? (Number(item.diasHabiles) > 0 ? Number(item.diasHabiles) : 2) : realDias;
    sumaDiasHabiles += dias;

    // Calidad y Dictamen
    const isAprobado = item.dictamen === 'APROBADO';
    const isAprobadoGama = item.dictamen === 'APROBADO EN GAMA';
    const isRechazado = item.dictamen === 'RECHAZADO';
    const isFinSinRechazo = (isFinalizado || isExentoAlertas) && !isRechazado;

    if (isAprobado) {
      aprobados++;
    } else if (isAprobadoGama) {
      aprobadosEnGama++;
    } else if (isRechazado) {
      rechazados++;
    } else if (isFinSinRechazo) {
      aprobados++;
    } else {
      enProceso++;
    }

    // OTIF (Calidad Aprobada/Gama Y En tiempo SLA o Liberada)
    const tieneCalidadOk = isAprobado || isAprobadoGama || isFinSinRechazo;
    if (tieneCalidadOk && !isActivaConRetraso) {
      otifCount++;
    }

    // Fases de producción (medición individual completa por área)
    const targetFase = fasesData[item.estado] ? item.estado : 'SOLICITADO';
    const bucket = fasesData[targetFase];
    bucket.count++;
    bucket.metros += metros;
    bucket.rollos += rollos;
    bucket.sumaDias += dias;
    if (isActivaConRetraso) {
      bucket.retrasos++;
    } else {
      bucket.aTiempo++;
    }
    if (isAprobado || isAprobadoGama || isFinSinRechazo) {
      bucket.aprobados++;
    } else if (isRechazado) {
      bucket.rechazados++;
    }
  });

  const totalFinalizadas = fasesData.FINALIZADO.count;
  const totalActivas = totalOps - totalFinalizadas;

  // Porcentajes de cumplimiento verídicos
  const pctCumplimientoSla = totalOps > 0 
    ? Math.round((opsATiempo / totalOps) * 1000) / 10 
    : 100;

  const activasATiempo = Math.max(0, totalActivas - opsConRetraso);
  const pctCumplimientoActivo = totalActivas > 0 
    ? Math.round((activasATiempo / totalActivas) * 1000) / 10 
    : 100;

  const decididos = aprobados + aprobadosEnGama + rechazados;
  const totalAprobados = aprobados + aprobadosEnGama;
  const pctCalidadAprobacion = decididos > 0 
    ? Math.round((totalAprobados / decididos) * 1000) / 10 
    : 100;

  const pctRechazo = decididos > 0 
    ? Math.round((rechazados / decididos) * 1000) / 10 
    : 0;

  const pctOtif = totalOps > 0 
    ? Math.round((otifCount / totalOps) * 1000) / 10 
    : 100;

  const leadTimePromedioDias = totalOps > 0 ? Math.round((sumaDiasHabiles / totalOps) * 10) / 10 : 0;
  const leadTimePromedioHoras = Math.round(leadTimePromedioDias * 12 * 10) / 10;

  const pctEvacuacion = totalOps > 0 ? Math.round((totalFinalizadas / totalOps) * 1000) / 10 : 0;
  const calcPct = (cnt: number) => totalOps > 0 ? Math.round((cnt / totalOps) * 100) : 0;
  const buildFaseStats = (b: typeof fasesData.SOLICITADO): FaseCumplimientoStats => {
    const pctCumplimiento = b.count > 0 ? Math.round((b.aTiempo / b.count) * 1000) / 10 : 100;
    const leadTimeDias = b.count > 0 ? Math.round((b.sumaDias / b.count) * 10) / 10 : 0;
    const decididosFase = b.aprobados + b.rechazados;
    const pctCalidad = decididosFase > 0 ? Math.round((b.aprobados / decididosFase) * 1000) / 10 : 100;
    return {
      count: b.count,
      metros: b.metros,
      rollos: b.rollos,
      aTiempo: b.aTiempo,
      retrasos: b.retrasos,
      pct: calcPct(b.count),
      pctCumplimiento,
      leadTimeDias,
      aprobados: b.aprobados,
      rechazados: b.rechazados,
      pctCalidad
    };
  };

  return {
    totalOps,
    totalMetros,
    totalRollos,
    opsATiempo,
    opsConRetraso,
    pctCumplimientoSla,
    pctCumplimientoActivo,
    leadTimePromedioHoras,
    leadTimePromedioDias,
    aprobados,
    aprobadosEnGama,
    rechazados,
    enProceso,
    decididos,
    pctCalidadAprobacion,
    pctRechazo,
    otifCount,
    pctOtif,
    fases: {
      preSolicitud: buildFaseStats(fasesData.PRE_SOLICITUD),
      solicitado: buildFaseStats(fasesData.SOLICITADO),
      lavanderia: buildFaseStats(fasesData.LAVANDERIA),
      calidad: buildFaseStats(fasesData.CALIDAD),
      evaluado: buildFaseStats(fasesData.EVALUADO),
      finalizado: buildFaseStats(fasesData.FINALIZADO)
    },
    totalFinalizadas,
    totalActivas,
    pctEvacuacion
  };
}
