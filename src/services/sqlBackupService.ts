import { supabase, isSupabaseConfigured } from './supabaseClient';
import { SolicitudColcha } from '../types';
import { parseColombianDate } from './slaCalculator';

export interface SqlHealthStatus {
  ok: boolean;
  message: string;
  totalOpsInPostgres: number;
  pingMs: number;
  lastSyncDate?: string;
}

export interface BulkSyncResult {
  total: number;
  insertedOrUpdated: number;
  errorCount: number;
  durationMs: number;
  errorDetails?: string[];
}

/**
 * Normaliza el código de la OP asegurando formato 'OP-XXXXXX'
 */
function normalizeOpCode(rawOp: string): string {
  const clean = (rawOp || '').trim().toUpperCase();
  if (clean.startsWith('OP-')) return clean;
  if (clean.startsWith('OP')) return `OP-${clean.replace(/^OP\s*[-_]?\s*/, '')}`;
  return `OP-${clean}`;
}

/**
 * Prueba de salud y conectividad con la base de datos PostgreSQL en Supabase
 */
export async function checkSqlDatabaseHealth(): Promise<SqlHealthStatus> {
  const startTime = Date.now();
  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      message: 'Supabase no está configurado (faltan URL o Anon Key).',
      totalOpsInPostgres: 0,
      pingMs: 0,
    };
  }

  try {
    const { count, error } = await supabase
      .from('stf_colchas_ops')
      .select('*', { count: 'exact', head: true });

    const pingMs = Date.now() - startTime;

    if (error) {
      console.warn('[SQL Backup] Error de verificación de salud:', error);
      return {
        ok: false,
        message: `Error al consultar PostgreSQL: ${error.message}`,
        totalOpsInPostgres: 0,
        pingMs,
      };
    }

    // Consultar último log de sincronización
    const { data: lastLog } = await supabase
      .from('stf_colchas_sync_logs')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return {
      ok: true,
      message: 'Conexión activa y saludable con Supabase PostgreSQL.',
      totalOpsInPostgres: count || 0,
      pingMs,
      lastSyncDate: lastLog?.created_at,
    };
  } catch (err: any) {
    return {
      ok: false,
      message: `Excepción de red al conectar con Supabase: ${err?.message || err}`,
      totalOpsInPostgres: 0,
      pingMs: Date.now() - startTime,
    };
  }
}

/**
 * Convierte de forma resiliente cualquier formato de fecha de Sheets a ISO String sin arrojar jamás Invalid Date
 */
function safeToIsoString(rawDate?: string | Date | null): string {
  if (!rawDate) return new Date().toISOString();
  try {
    const d = parseColombianDate(rawDate);
    if (d && !isNaN(d.getTime()) && d.getTime() > 0) {
      return d.toISOString();
    }
  } catch (e) {
    // fallback
  }
  return new Date().toISOString();
}

function safeNullableIsoString(rawDate?: string | Date | null): string | null {
  if (!rawDate) return null;
  try {
    const d = parseColombianDate(rawDate);
    if (d && !isNaN(d.getTime()) && d.getTime() > 0) {
      return d.toISOString();
    }
  } catch (e) {
    // fallback
  }
  return null;
}

/**
 * Elimina duplicados de un lote para evitar el error de Postgres:
 * 'ON CONFLICT DO UPDATE command cannot affect row a second time'
 */
function deduplicateByOpCodigo<T extends { op_codigo: string }>(items: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of items) {
    if (item.op_codigo) {
      map.set(item.op_codigo, item);
    }
  }
  return Array.from(map.values());
}

/**
 * Mapea una SolicitudColcha del frontend al registro relacional de stf_colchas_ops
 */
function mapOpToSqlRecord(op: SolicitudColcha) {
  const opCodigo = normalizeOpCode(op.op);
  return {
    op_codigo: opCodigo,
    fecha_registro: safeToIsoString(op.fechaCreacion),
    fecha_texto: String(op.fechaCreacion || '').substring(0, 60),
    inspector: String(op.inspector || 'OPERARIO STF').trim().substring(0, 120),
    tela: String(op.tela || '').trim().substring(0, 180),
    codigo_mt: String(op.codigoMt || '').trim().substring(0, 100),
    color: String(op.color || 'AZUL').trim().substring(0, 100),
    referencia: String(op.referencia || '').trim().substring(0, 150),
    rollos: Number(op.rollos) || 1,
    lote: String(op.lote || '1').trim().substring(0, 80),
    estado: String(op.estado || 'SOLICITADO').trim().substring(0, 60),
    observacion_operario: op.observacionesOperario || '',
    observacion_lavanderia: op.observacionesLavanderia || '',
    dictamen: String(op.dictamen || 'PENDIENTE').trim().substring(0, 60),
    observacion_calidad: op.observacionesCalidad || '',
    observacion_prenda_terminada: op.observacionesPrendaTerminada || '',
    sla_dias: Number(op.diasHabiles) || 0,
    horas_en_proceso: Number(op.horasEnProceso) || 0,
    tiene_retraso: Boolean(op.tieneRetraso),
    es_retraso_critico: Boolean(op.esRetrasoCritico),
    area_actual: String(op.areaActual || op.estado || 'SOLICITADO').trim().substring(0, 100),
    email_usuario: String(op.emailUsuario || '').trim().substring(0, 180),
    origen_sync: 'GOOGLE_SHEETS',
    updated_at: new Date().toISOString(),
  };
}

/**
 * Mapea las URLs de fotos y Drive de una SolicitudColcha a stf_colchas_fotos
 */
function mapFotosToSqlRecord(op: SolicitudColcha) {
  const opCodigo = normalizeOpCode(op.op);
  return {
    op_codigo: opCodigo,
    drive_folder_url: op.driveFolderUrl || null,
    foto_muestra_url: op.fotoMuestraUrl || null,
    foto_calidad_url: op.fotoCalidadUrl || null,
    foto_prenda_terminada_1_url: op.fotoPrendaTerminada1Url || null,
    foto_prenda_terminada_2_url: op.fotoPrendaTerminada2Url || null,
    fecha_foto_calidad: safeNullableIsoString(op.fechaFotoCalidad),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Sincronización Masiva: Lee todas las OPs cargadas de Google Sheets y las
 * respalda en bloque en Supabase PostgreSQL.
 */
export async function bulkSyncOpsToSql(
  ops: SolicitudColcha[],
  ejecutadoPor: string = 'ADMIN'
): Promise<BulkSyncResult> {
  const startTime = Date.now();
  if (!isSupabaseConfigured() || !supabase) {
    return {
      total: ops.length,
      insertedOrUpdated: 0,
      errorCount: ops.length,
      durationMs: 0,
      errorDetails: ['Supabase no está configurado o no hay cliente activo.'],
    };
  }

  if (!ops || ops.length === 0) {
    return {
      total: 0,
      insertedOrUpdated: 0,
      errorCount: 0,
      durationMs: 0,
    };
  }

  const errors: string[] = [];
  let successfulOps = 0;

  // Lotes de 50 OPs para balancear red y rendimiento
  const BATCH_SIZE = 50;

  for (let i = 0; i < ops.length; i += BATCH_SIZE) {
    const batch = ops.slice(i, i + BATCH_SIZE);

    // Mapeo defensivo: Si alguna OP individual tiene una propiedad anómala, no interrumpe el lote
    const mappedOps = batch.map(op => {
      try {
        return mapOpToSqlRecord(op);
      } catch (err) {
        console.warn('[SQL Backup] Error mapeando OP:', op?.op, err);
        return null;
      }
    }).filter((r): r is ReturnType<typeof mapOpToSqlRecord> => r !== null);

    const mappedFotos = batch.map(op => {
      try {
        return mapFotosToSqlRecord(op);
      } catch (err) {
        console.warn('[SQL Backup] Error mapeando fotos de OP:', op?.op, err);
        return null;
      }
    }).filter((r): r is ReturnType<typeof mapFotosToSqlRecord> => r !== null);

    const opRecords = deduplicateByOpCodigo(mappedOps);
    const fotosRecords = deduplicateByOpCodigo(mappedFotos);

    try {
      // 1. Guardar lote de OPs
      if (opRecords.length > 0) {
        const { error: batchOpError } = await supabase
          .from('stf_colchas_ops')
          .upsert(opRecords, { onConflict: 'op_codigo' });

        if (batchOpError) {
          errors.push(`Error en lote ${Math.floor(i / BATCH_SIZE) + 1} (OPs): ${batchOpError.message}`);
        } else {
          successfulOps += opRecords.length;
        }
      }

      // 2. Guardar lote de Fotos
      if (fotosRecords.length > 0) {
        const { error: batchFotosError } = await supabase
          .from('stf_colchas_fotos')
          .upsert(fotosRecords, { onConflict: 'op_codigo' });

        if (batchFotosError) {
          errors.push(`Error en lote ${Math.floor(i / BATCH_SIZE) + 1} (Fotos): ${batchFotosError.message}`);
        }
      }
    } catch (batchErr: any) {
      errors.push(`Excepción en lote ${Math.floor(i / BATCH_SIZE) + 1}: ${batchErr?.message || batchErr}`);
    }
  }

  const durationMs = Date.now() - startTime;

  // Registrar métricas en la tabla de logs
  try {
    await supabase.from('stf_colchas_sync_logs').insert({
      tipo_sync: 'MANUAL_BULK',
      total_ops_sheets: ops.length,
      ops_insertadas: successfulOps,
      ops_actualizadas: successfulOps,
      errores: errors.length,
      duracion_ms: durationMs,
      ejecutado_por: ejecutadoPor,
      detalles: { errores: errors },
    });
  } catch (logErr) {
    console.warn('[SQL Backup] No se pudo guardar el log de sync:', logErr);
  }

  return {
    total: ops.length,
    insertedOrUpdated: successfulOps,
    errorCount: errors.length,
    durationMs,
    errorDetails: errors.length > 0 ? errors : undefined,
  };
}
