import { SumulaData } from '../../types/league';

export const ALL_SUMULAS_STORAGE_KEY = 'futplay_todas_sumulas_peladas_v1';
export const ACTIVE_SUMULA_STORAGE_KEY = 'futplay_sumula_pelada_ativa_v1';
export const SUPER_CAPAS_PHOTO_STORAGE_KEY = 'futplay_super_capas_team_photo_v1';

const DB_NAME = 'futplay_media_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const KEY_AVATARS = 'avatars_map';
const KEY_SUMULAS = 'sumulas_list';

let inMemorySumulasCache: SumulaData[] | null = null;
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openMediaDb();
    if (!db) return null;
    return await new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve((req.result as T) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } catch {
    return null;
  }
}

async function idbSet<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await openMediaDb();
    if (!db) return false;
    return await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  } catch {
    return false;
  }
}

export function safeLocalStorageSet(key: string, value: string): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Converte a data da súmula (DD/MM/AAAA ou ISO) + lastUpdated em timestamp ordenável.
 * Prioriza a data real da rodada para que edições em súmulas antigas não tomem o topo.
 */
export function parseSumulaSortTimestamp(matchDate?: string, lastUpdated?: string): number {
  const updatedMs = lastUpdated ? new Date(lastUpdated).getTime() : 0;
  const safeUpdatedMs = Number.isFinite(updatedMs) ? updatedMs : 0;

  if (matchDate) {
    const trimmed = matchDate.trim();
    const brMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (brMatch) {
      const day = Number(brMatch[1]);
      const month = Number(brMatch[2]);
      const year = Number(brMatch[3]);
      const dt = new Date(year, month - 1, day, 12, 0, 0).getTime();
      if (Number.isFinite(dt)) {
        // Combina dia da rodada como peso principal + fração de lastUpdated para desempate no mesmo dia
        return dt * 1000 + (safeUpdatedMs % 86400000);
      }
    }
    const isoMs = Date.parse(trimmed);
    if (Number.isFinite(isoMs)) {
      return isoMs * 1000 + (safeUpdatedMs % 86400000);
    }
  }

  return safeUpdatedMs;
}

export function isRealSumulaItem(s: any): s is SumulaData {
  return Boolean(
    s &&
      typeof s === 'object' &&
      s.id &&
      s.id !== 'pelada-rodada-atual' &&
      s.id !== 'demo-sumula' &&
      s.id !== 'template' &&
      !String(s.id).startsWith('finance_ledger_') &&
      !String(s.id).startsWith('monthly_') &&
      !String(s.id).startsWith('pelada_schedule_') &&
      !String(s.id).startsWith('audit_logs_') &&
      !String(s.id).startsWith('user_session_') &&
      !String(s.id).startsWith('evals_player_') &&
      s.id !== 'futplay_peer_evaluations_ledger_v1' &&
      (s.status === 'em_andamento' || s.status === 'finalizada' || s.status === 'cancelada')
  );
}

export function normalizeAndSortSumulas(list: unknown[]): SumulaData[] {
  const byId = new Map<string, SumulaData>();
  for (const item of list) {
    if (!isRealSumulaItem(item)) continue;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else {
      const existTime = new Date(existing.lastUpdated || 0).getTime();
      const currTime = new Date(item.lastUpdated || 0).getTime();
      if (
        (item.status === 'finalizada' && existing.status !== 'finalizada') ||
        (currTime > existTime && !(existing.status === 'finalizada' && item.status !== 'finalizada'))
      ) {
        byId.set(item.id, item);
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const scoreA = parseSumulaSortTimestamp(a.matchDate, a.lastUpdated);
    const scoreB = parseSumulaSortTimestamp(b.matchDate, b.lastUpdated);
    if (scoreB !== scoreA) return scoreB - scoreA;
    const tA = new Date(a.lastUpdated || 0).getTime() || 0;
    const tB = new Date(b.lastUpdated || 0).getTime() || 0;
    return tB - tA;
  });
}

export function getInMemorySumulas(): SumulaData[] | null {
  return inMemorySumulasCache ? [...inMemorySumulasCache] : null;
}

export function setInMemorySumulas(sumulas: SumulaData[]): SumulaData[] {
  const normalized = normalizeAndSortSumulas(sumulas);
  inMemorySumulasCache = normalized;
  return normalized;
}

/**
 * Mescla súmulas remotas do Supabase com o cache local:
 * - Preserva rascunhos locais recém-criados (< 45s) ainda não enviados;
 * - Nunca permite que um rascunho local 'em_andamento' rebaixe uma súmula já 'finalizada' na nuvem;
 * - Preserva alterações mais recentes segundo lastUpdated.
 */
export function mergeRemoteAndLocalSumulas(
  remoteSumulas: SumulaData[],
  localSumulas: SumulaData[],
  onLocalFinalizedAhead?: (loc: SumulaData) => void
): SumulaData[] {
  const remoteIds = new Set(remoteSumulas.map((s) => s.id));
  const now = Date.now();
  const resultMap = new Map<string, SumulaData>();

  for (const remote of remoteSumulas) {
    resultMap.set(remote.id, remote);
  }

  for (const loc of localSumulas) {
    if (!loc || !loc.id) continue;
    if (!remoteIds.has(loc.id)) {
      const ageMs = now - new Date(loc.lastUpdated || 0).getTime();
      if (ageMs < 45000 && (loc.status === 'em_andamento' || loc.status === 'finalizada')) {
        resultMap.set(loc.id, loc);
      }
    } else {
      const rem = resultMap.get(loc.id);
      if (rem) {
        const locTime = new Date(loc.lastUpdated || 0).getTime();
        const remTime = new Date(rem.lastUpdated || 0).getTime();
        if (rem.status === 'finalizada' && loc.status !== 'finalizada') {
          resultMap.set(loc.id, rem);
        } else if (loc.status === 'finalizada' && rem.status !== 'finalizada' && locTime > remTime) {
          resultMap.set(loc.id, loc);
          if (onLocalFinalizedAhead) onLocalFinalizedAhead(loc);
        } else if (locTime > remTime) {
          resultMap.set(loc.id, loc);
        }
      }
    }
  }

  return normalizeAndSortSumulas(Array.from(resultMap.values()));
}

/**
 * Persiste súmulas em memória, IndexedDB e localStorage com proteção contra QuotaExceededError.
 * Nunca lança exceção e sempre notifica as telas através do evento 'futplay_sumulas_changed'.
 */
export function saveSumulasToCache(
  sumulas: SumulaData[],
  options?: {
    activeSumula?: SumulaData | null;
    savedId?: string;
    deletedId?: string;
    dispatchEvent?: boolean;
  }
): SumulaData[] {
  const sorted = setInMemorySumulas(sumulas);

  // 1. IndexedDB (suporta dezenas/centenas de MB, preserva todas as fotos em base64)
  void idbSet(KEY_SUMULAS, sorted);

  // 2. localStorage com degradação progressiva apenas nas fotos antigas caso a cota de 5MB esteja apertada
  if (typeof localStorage !== 'undefined') {
    let savedToLs = safeLocalStorageSet(ALL_SUMULAS_STORAGE_KEY, JSON.stringify(sorted));

    if (!savedToLs && sorted.length > 0) {
      // Tenta manter superCapasPhotoUrl apenas nas 2 súmulas mais recentes
      const slimOlder = sorted.map((s, idx) =>
        idx >= 2 && s.superCapasPhotoUrl ? { ...s, superCapasPhotoUrl: undefined } : s
      );
      savedToLs = safeLocalStorageSet(ALL_SUMULAS_STORAGE_KEY, JSON.stringify(slimOlder));
    }

    if (!savedToLs && sorted.length > 0) {
      // Tenta manter superCapasPhotoUrl apenas na súmula mais recente
      const keepNewestOnly = sorted.map((s, idx) =>
        idx >= 1 && s.superCapasPhotoUrl ? { ...s, superCapasPhotoUrl: undefined } : s
      );
      savedToLs = safeLocalStorageSet(ALL_SUMULAS_STORAGE_KEY, JSON.stringify(keepNewestOnly));
    }

    if (!savedToLs && sorted.length > 0) {
      // Último recurso no localStorage: salva sem fotos em base64 (fotos permanecem em memória e no IndexedDB)
      const withoutPhotos = sorted.map((s) =>
        s.superCapasPhotoUrl ? { ...s, superCapasPhotoUrl: undefined } : s
      );
      safeLocalStorageSet(ALL_SUMULAS_STORAGE_KEY, JSON.stringify(withoutPhotos));
    }

    // Atualiza ponteiro da súmula ativa sem duplicar a foto base64 de 200 KB no localStorage
    if (options?.activeSumula === null || sorted.length === 0) {
      try {
        localStorage.removeItem(ACTIVE_SUMULA_STORAGE_KEY);
      } catch {}
    } else if (options?.activeSumula) {
      const slimActive: SumulaData = options.activeSumula.superCapasPhotoUrl
        ? { ...options.activeSumula, superCapasPhotoUrl: undefined }
        : options.activeSumula;
      safeLocalStorageSet(ACTIVE_SUMULA_STORAGE_KEY, JSON.stringify(slimActive));
    }
  }

  if (options?.dispatchEvent !== false && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('futplay_sumulas_changed', {
        detail: {
          savedId: options?.savedId,
          deletedId: options?.deletedId,
          count: sorted.length,
          sumulas: sorted,
        },
      })
    );
  }

  return sorted;
}

export async function loadSumulasFromIndexedDb(): Promise<SumulaData[] | null> {
  const stored = await idbGet<unknown[]>(KEY_SUMULAS);
  if (!Array.isArray(stored) || stored.length === 0) return null;
  return normalizeAndSortSumulas(stored);
}

export async function loadAvatarsFromIndexedDb(): Promise<Record<string, string>> {
  const stored = await idbGet<Record<string, string>>(KEY_AVATARS);
  return stored && typeof stored === 'object' ? stored : {};
}

export async function saveAvatarsToIndexedDb(avatars: Record<string, string>): Promise<void> {
  if (!avatars || Object.keys(avatars).length === 0) return;
  const existing = await loadAvatarsFromIndexedDb();
  const merged = { ...existing, ...avatars };
  await idbSet(KEY_AVATARS, merged);
}
