/**
 * Safe LocalStorage Manager - STF GROUP Control de Calidad de Colchas
 * 
 * Protege contra DOMException "The quota has been exceeded" (QuotaExceededError)
 * en navegadores móviles (Safari iOS / Android) y de escritorio (Chrome / Edge).
 */

const HEAVY_CACHE_KEYS = [
  'stf_op_photos_cache',
  'stf_cached_base_datos',
  'STF_CACHED_BASE_DE_DATOS_V2',
  'stf_colchas_local_created_ops', // Clave duplicada heredada
  'stf_colchas_audit_logs',
  'stf_audit_logs',
  'stf_colchas_timeline_cache',
  'stf_local_alertas_rows',
  'STF_LOCAL_ALERTAS_SHEET_ROWS',
  'stf_chat_messages_cache',
  'stf_cached_usuarios'
];

/**
 * Limpia cachés no esenciales cuando el almacenamiento local se aproxima o supera la cuota (5MB)
 */
export function pruneStorageCaches(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    for (const key of HEAVY_CACHE_KEYS) {
      try {
        localStorage.removeItem(key);
      } catch (e) {
        // Ignorar
      }
    }
  } catch (err) {
    console.warn('[safeStorage] Error al purgar cachés pesadas:', err);
  }
}

/**
 * Sanitiza cualquier estructura de datos eliminando imágenes pesadas en Base64 (data:image/...)
 * para asegurar que quepan holgadamente en el límite de 5 MB de localStorage.
 */
export function sanitizePayloadForStorage(value: string): string {
  if (!value || value.length < 500) return value;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      const sanitizedArray = parsed.slice(0, 30).map(item => {
        if (item && typeof item === 'object') {
          const copy = { ...item };
          // Eliminar imágenes en Base64 (dejar solo URLs HTTP de Drive/CDN)
          if (typeof copy.fotoMuestraUrl === 'string' && copy.fotoMuestraUrl.startsWith('data:image/')) {
            delete copy.fotoMuestraUrl;
          }
          if (typeof copy.fotoCalidadUrl === 'string' && copy.fotoCalidadUrl.startsWith('data:image/')) {
            delete copy.fotoCalidadUrl;
          }
          if (typeof copy.foto1Base64 === 'string') delete copy.foto1Base64;
          if (typeof copy.foto2Base64 === 'string') delete copy.foto2Base64;
          if (typeof copy.imageBase64 === 'string') delete copy.imageBase64;
          return copy;
        }
        return item;
      });
      return JSON.stringify(sanitizedArray);
    } else if (parsed && typeof parsed === 'object') {
      const copy: Record<string, any> = { ...parsed };
      for (const k of Object.keys(copy)) {
        if (typeof copy[k] === 'string' && copy[k].startsWith('data:image/')) {
          delete copy[k];
        } else if (copy[k] && typeof copy[k] === 'object') {
          if (typeof copy[k].foto1 === 'string' && copy[k].foto1.startsWith('data:image/')) delete copy[k].foto1;
          if (typeof copy[k].foto2 === 'string' && copy[k].foto2.startsWith('data:image/')) delete copy[k].foto2;
        }
      }
      return JSON.stringify(copy);
    }
  } catch (parseErr) {
    // Si no es JSON válido, devolver valor original
  }
  return value;
}

/**
 * Guarda un elemento en localStorage de forma 100% segura.
 * NUNCA lanza QuotaExceededError ni rompe la interfaz de usuario.
 */
export function safeLocalStorageSet(key: string, value: string): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;

  // 1. Primer intento directo
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (quotaErr: any) {
    const isQuotaError = 
      quotaErr?.name === 'QuotaExceededError' || 
      quotaErr?.code === 22 || 
      quotaErr?.number === -2147024882 ||
      String(quotaErr?.message || '').toLowerCase().includes('quota');

    if (!isQuotaError) {
      console.warn(`[safeStorage] Error no cuota en localStorage.setItem("${key}"):`, quotaErr);
      return false;
    }

    console.warn(`[safeStorage] ⚠️ QuotaExceeded detectado al guardar "${key}". Aplicando auto-recuperación y depuración...`);

    // 2. Auto-recuperación: purgar cachés pesadas y sanitizar
    try {
      pruneStorageCaches();
      const sanitized = sanitizePayloadForStorage(value);
      localStorage.setItem(key, sanitized);
      console.info(`[safeStorage] ✅ Guardado exitoso tras poda de cuota para "${key}".`);
      return true;
    } catch (secondErr) {
      // 3. Si aún falla, no lanzar excepción para evitar que el ErrorBoundary bloquee al usuario
      console.warn(`[safeStorage] Fallo secundario en localStorage.setItem("${key}"). Degeneración controlada en memoria.`, secondErr);
      return false;
    }
  }
}

/**
 * Lee de forma segura un elemento de localStorage
 */
export function safeLocalStorageGet(key: string): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.warn(`[safeStorage] Error al leer "${key}":`, err);
    return null;
  }
}

/**
 * Elimina de forma segura un elemento de localStorage
 */
export function safeLocalStorageRemove(key: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.warn(`[safeStorage] Error al remover "${key}":`, err);
  }
}
