/**
 * BittuSafariDB — Privacy-First Cloud + Local Database
 * Primary: Supabase (`safari_users`, `safari_session_logs`)
 * Fallback: IndexedDB (`BittuSafariDB`) -> localStorage
 *
 * Security / Privacy:
 * - Raw 12-digit IDs are NEVER transmitted to or stored in Supabase or IndexedDB.
 * - Client hashes the 12-digit ID using Web Crypto API (SHA-256) into `id_hash`.
 * - Only `id_last4` (last 4 digits) is kept for masked display (`XXXX-XXXX-1234`).
 */
import { getSupabaseOwnerId, supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';

const DB_NAME = 'BittuSafariDB';
const DB_VERSION = 2; // Upgraded schema: keyed by id_hash
const STORE_USERS = 'users';
const STORE_LOGS = 'sessionLogs';
const FALLBACK_USERS_KEY = 'bittu_safari_fb_users_v2';
const FALLBACK_LOGS_KEY = 'bittu_safari_fb_logs_v2';
const ACTIVE_SESSION_KEY = 'bittu_safari_active_session_v2';
const HASH_PREFIX = 'bittu-safari-v1:';

let idbInstance = null;
let useLsFallback = false;
let initPromise = null;

function sanitizeAadhaar(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 12);
}

function formatAadhaarInput(raw) {
  const digits = sanitizeAadhaar(raw);
  const parts = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4));
  }
  return parts.join(' ');
}

function maskAadhaar(rawOrLast4) {
  const digits = String(rawOrLast4 || '').replace(/\D/g, '');
  if (digits.length < 4) return 'XXXX-XXXX-XXXX';
  return `XXXX-XXXX-${digits.slice(-4)}`;
}

/**
 * Client-side SHA-256 hash via Web Crypto API.
 * Input can be raw 12-digit string OR already a 64-char hex hash.
 */
async function hashId(raw) {
  const str = String(raw || '').trim().toLowerCase();
  if (/^[0-9a-f]{64}$/.test(str)) return str;

  const digits = sanitizeAadhaar(str);
  if (digits.length !== 12) {
    throw new Error('Invalid 12-digit ID');
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(HASH_PREFIX + digits);

  if (typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.digest) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const bytes = Array.from(new Uint8Array(hashBuffer));
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // Deterministic non-empty fallback only for rare legacy non-HTTPS contexts
  throw new Error('Web Crypto API (SHA-256) requires HTTPS or localhost.');
}

function emptyProgress() {
  return {
    unlockedLevels: {},
    starsBySectionAndLevel: {},
    highScores: {}
  };
}

function normalizeProgress(p) {
  const src = p && typeof p === 'object' ? p : {};
  return {
    unlockedLevels: src.unlockedLevels && typeof src.unlockedLevels === 'object' ? { ...src.unlockedLevels } : {},
    starsBySectionAndLevel:
      src.starsBySectionAndLevel && typeof src.starsBySectionAndLevel === 'object'
        ? JSON.parse(JSON.stringify(src.starsBySectionAndLevel))
        : {},
    highScores: src.highScores && typeof src.highScores === 'object' ? JSON.parse(JSON.stringify(src.highScores)) : {}
  };
}

function normalizeUser(row) {
  if (!row) return null;
  const idHash = String(row.id_hash || row.idHash || '').toLowerCase();
  const idLast4 = String(row.id_last4 || row.idLast4 || '').replace(/\D/g, '').slice(-4);
  if (!/^[0-9a-f]{64}$/.test(idHash)) return null;

  return {
    id_hash: idHash,
    id_last4: idLast4 || '0000',
    aadhaarNumber: idHash, // Safe alias (never stores raw 12 digits!)
    name: String(row.name || '').trim(),
    dob: String(row.dob || '').trim(),
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    lastLoginAt: row.last_login_at || row.lastLoginAt || new Date().toISOString(),
    progress: normalizeProgress(row.progress)
  };
}

function normalizeLog(row) {
  return {
    id: row.id,
    id_hash: String(row.id_hash || row.aadhaarNumber || '').toLowerCase(),
    playedAt: row.played_at || row.playedAt || new Date().toISOString(),
    sectionName: String(row.section_name || row.sectionName || ''),
    speedLevel: Number(row.speed_level ?? row.speedLevel ?? 1),
    mode: String(row.mode || 'Mix'),
    totalTries: Number(row.total_tries ?? row.totalTries ?? 0),
    correctCount: Number(row.correct_count ?? row.correctCount ?? 0),
    failCount: Number(row.fail_count ?? row.failCount ?? 0),
    score: Number(row.score || 0),
    starsEarned: Number(row.stars_earned ?? row.starsEarned ?? 0),
    result: row.result === 'WIN' ? 'WIN' : 'GAME_OVER',
    durationSeconds: Math.max(0, Math.round(Number(row.duration_seconds ?? row.durationSeconds ?? 0)))
  };
}

/* ---------- localStorage Fallback Helpers ---------- */
function lsReadUsers() {
  try {
    return JSON.parse(localStorage.getItem(FALLBACK_USERS_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function lsWriteUsers(map) {
  try {
    localStorage.setItem(FALLBACK_USERS_KEY, JSON.stringify(map));
  } catch {}
}
function lsReadLogs() {
  try {
    const arr = JSON.parse(localStorage.getItem(FALLBACK_LOGS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function lsWriteLogs(arr) {
  try {
    localStorage.setItem(FALLBACK_LOGS_KEY, JSON.stringify(arr));
  } catch {}
}

/* ---------- IndexedDB Initialization ---------- */
function init() {
  if (initPromise) return initPromise;
  initPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined' || !indexedDB) {
      useLsFallback = true;
      resolve({ mode: isSupabaseConfigured ? 'supabase+localStorage' : 'localStorage' });
      return;
    }

    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (db.objectStoreNames.contains(STORE_USERS)) {
          db.deleteObjectStore(STORE_USERS);
        }
        db.createObjectStore(STORE_USERS, { keyPath: 'id_hash' });

        if (db.objectStoreNames.contains(STORE_LOGS)) {
          db.deleteObjectStore(STORE_LOGS);
        }
        const logStore = db.createObjectStore(STORE_LOGS, { keyPath: 'id', autoIncrement: true });
        logStore.createIndex('by_id_hash', 'id_hash', { unique: false });
      };

      req.onsuccess = (event) => {
        idbInstance = event.target.result;
        useLsFallback = false;
        resolve({ mode: isSupabaseConfigured ? 'supabase+indexedDB' : 'indexedDB' });
      };

      req.onerror = () => {
        useLsFallback = true;
        resolve({ mode: isSupabaseConfigured ? 'supabase+localStorage' : 'localStorage' });
      };

      req.onblocked = () => {
        useLsFallback = true;
        resolve({ mode: isSupabaseConfigured ? 'supabase+localStorage' : 'localStorage' });
      };
    } catch {
      useLsFallback = true;
      resolve({ mode: isSupabaseConfigured ? 'supabase+localStorage' : 'localStorage' });
    }
  });
  return initPromise;
}

function idbTx(storeName, mode, runner) {
  return new Promise((resolve, reject) => {
    try {
      const tx = idbInstance.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      runner(store, resolve, reject);
      tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    } catch (err) {
      reject(err);
    }
  });
}

/* ---------- Local Mirror Operations (IndexedDB -> localStorage) ---------- */
async function localGetUser(idHash) {
  await init();
  if (useLsFallback) {
    return normalizeUser(lsReadUsers()[idHash] || null);
  }
  try {
    const found = await idbTx(STORE_USERS, 'readonly', (store, resolve) => {
      const r = store.get(idHash);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
    return normalizeUser(found);
  } catch {
    return normalizeUser(lsReadUsers()[idHash] || null);
  }
}

async function localSaveUser(userRecord) {
  await init();
  const clean = normalizeUser(userRecord);
  if (!clean) return null;

  if (useLsFallback) {
    const map = lsReadUsers();
    map[clean.id_hash] = clean;
    lsWriteUsers(map);
    return clean;
  }

  try {
    await idbTx(STORE_USERS, 'readwrite', (store, resolve, reject) => {
      const r = store.put(clean);
      r.onsuccess = () => resolve(true);
      r.onerror = () => reject(r.error);
    });
  } catch {
    const map = lsReadUsers();
    map[clean.id_hash] = clean;
    lsWriteUsers(map);
  }
  return clean;
}

async function localAddLog(cleanLog) {
  await init();
  if (useLsFallback) {
    const logs = lsReadLogs();
    const row = { ...cleanLog, id: logs.length > 0 ? Math.max(...logs.map((l) => Number(l.id || 0))) + 1 : 1 };
    logs.push(row);
    lsWriteLogs(logs);
    return row;
  }

  try {
    const newId = await idbTx(STORE_LOGS, 'readwrite', (store, resolve, reject) => {
      const copy = { ...cleanLog };
      delete copy.id;
      const r = store.add(copy);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return { ...cleanLog, id: newId };
  } catch {
    const logs = lsReadLogs();
    const row = { ...cleanLog, id: logs.length > 0 ? Math.max(...logs.map((l) => Number(l.id || 0))) + 1 : 1 };
    logs.push(row);
    lsWriteLogs(logs);
    return row;
  }
}

async function localGetLogs(idHash) {
  await init();
  let rows = [];
  if (useLsFallback) {
    rows = lsReadLogs().filter((r) => String(r.id_hash || '').toLowerCase() === idHash);
  } else {
    try {
      rows = await idbTx(STORE_LOGS, 'readonly', (store, resolve) => {
        const idx = store.index('by_id_hash');
        const r = idx.getAll(idHash);
        r.onsuccess = () => resolve(r.result || []);
        r.onerror = () => resolve([]);
      });
    } catch {
      rows = lsReadLogs().filter((r) => String(r.id_hash || '').toLowerCase() === idHash);
    }
  }
  return rows.map(normalizeLog).sort((a, b) => String(b.playedAt).localeCompare(String(a.playedAt)));
}

/* ---------- Cloud-First Public API (Supabase RPC -> Owner-Scoped -> IndexedDB Fallback) ---------- */
let rpcAvailable = true;

function isMissingRpcError(err) {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '').toLowerCase();
  return code === 'PGRST202' || code === '42883' || msg.includes('could not find the function') || msg.includes('does not exist');
}

async function syncUserToCloud(user) {
  if (!user || !isSupabaseConfigured || !supabase) return user;
  try {
    const ownerId = await getSupabaseOwnerId();
    if (!ownerId) return user;

    if (rpcAvailable) {
      const { data, error } = await supabase.rpc('safari_upsert_user', {
        p_id_hash: user.id_hash,
        p_id_last4: user.id_last4,
        p_name: user.name,
        p_dob: user.dob,
        p_progress: user.progress || emptyProgress()
      });
      if (!error && data) {
        const synced = normalizeUser(data);
        if (synced) {
          await localSaveUser(synced);
          return synced;
        }
      }
      if (isMissingRpcError(error)) {
        rpcAvailable = false;
      } else if (error) {
        return user;
      }
    }

    const { data, error } = await supabase
      .from('safari_users')
      .upsert(
        {
          owner_id: ownerId,
          id_hash: user.id_hash,
          id_last4: user.id_last4,
          name: user.name,
          dob: user.dob,
          progress: user.progress || emptyProgress(),
          created_at: user.createdAt,
          last_login_at: new Date().toISOString()
        },
        { onConflict: 'owner_id,id_hash' }
      )
      .select('id_hash, id_last4, name, dob, progress, created_at, last_login_at')
      .single();

    if (!error && data) {
      const synced = normalizeUser(data);
      if (synced) {
        await localSaveUser(synced);
        return synced;
      }
    }
  } catch {}
  return user;
}

async function getUserByHash(idHash) {
  await init();
  if (!/^[0-9a-f]{64}$/.test(String(idHash || ''))) return null;

  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await getSupabaseOwnerId();
      if (!ownerId) throw new Error('Supabase Auth session unavailable');

      // 1. Cross-device lookup via SECURITY DEFINER RPC (works on any browser/device)
      if (rpcAvailable) {
        const { data: rpcData, error: rpcErr } = await supabase.rpc('safari_get_user_by_hash', {
          p_id_hash: idHash
        });
        if (!rpcErr) {
          if (rpcData) {
            const user = normalizeUser(rpcData);
            await localSaveUser(user);
            return user;
          }
          const localMatch = await localGetUser(idHash);
          if (localMatch) return syncUserToCloud(localMatch);
          return null;
        }
        if (isMissingRpcError(rpcErr)) {
          rpcAvailable = false;
        } else {
          console.warn('Supabase RPC getUser fallback:', rpcErr.message);
        }
      }

      // 2. Fallback to owner-scoped table query (for pre-RPC schema)
      const { data, error } = await supabase
        .from('safari_users')
        .select('id_hash, id_last4, name, dob, progress, created_at, last_login_at')
        .eq('owner_id', ownerId)
        .eq('id_hash', idHash)
        .maybeSingle();

      if (!error) {
        if (data) {
          const user = normalizeUser(data);
          await localSaveUser(user);
          return user;
        }
        // Preserve profiles saved locally before cloud sync
        const localMatch = await localGetUser(idHash);
        if (localMatch) return syncUserToCloud(localMatch);
        return null;
      }
      console.warn('Supabase getUser fallback to IndexedDB:', error.message);
    } catch (err) {
      console.warn('Supabase offline; reading from IndexedDB:', err);
    }
  }

  return localGetUser(idHash);
}

async function getUser(rawIdOrHash) {
  const idHash = await hashId(rawIdOrHash);
  return getUserByHash(idHash);
}

async function createUser({ aadhaarNumber, name, dob }) {
  await init();
  const digits = sanitizeAadhaar(aadhaarNumber);
  const idHash = await hashId(digits);
  const idLast4 = digits.slice(-4);
  const nowIso = new Date().toISOString();

  // Never recreate or wipe an existing profile if it already exists anywhere
  const existing = await getUserByHash(idHash);
  if (existing) {
    return (await touchLogin(idHash)) || existing;
  }

  const record = normalizeUser({
    id_hash: idHash,
    id_last4: idLast4,
    name: String(name || '').trim(),
    dob: String(dob || '').trim(),
    created_at: nowIso,
    last_login_at: nowIso,
    progress: emptyProgress()
  });

  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await getSupabaseOwnerId();
      if (!ownerId) throw new Error('Supabase Auth session unavailable');

      if (rpcAvailable) {
        const { data: rpcData, error: rpcErr } = await supabase.rpc('safari_upsert_user', {
          p_id_hash: record.id_hash,
          p_id_last4: record.id_last4,
          p_name: record.name,
          p_dob: record.dob,
          p_progress: record.progress
        });
        if (!rpcErr && rpcData) {
          const saved = normalizeUser(rpcData);
          await localSaveUser(saved);
          return saved;
        }
        if (isMissingRpcError(rpcErr)) {
          rpcAvailable = false;
        } else if (rpcErr) {
          console.warn('Supabase RPC createUser fallback:', rpcErr.message);
        }
      }

      const { data, error } = await supabase
        .from('safari_users')
        .upsert(
          {
            owner_id: ownerId,
            id_hash: record.id_hash,
            id_last4: record.id_last4,
            name: record.name,
            dob: record.dob,
            progress: record.progress,
            created_at: record.createdAt,
            last_login_at: record.lastLoginAt
          },
          { onConflict: 'owner_id,id_hash' }
        )
        .select('id_hash, id_last4, name, dob, progress, created_at, last_login_at')
        .single();

      if (!error && data) {
        const saved = normalizeUser(data);
        await localSaveUser(saved);
        return saved;
      }
      if (error) console.warn('Supabase createUser fallback to IndexedDB:', error.message);
    } catch (err) {
      console.warn('Supabase offline; saving new user locally:', err);
    }
  }

  return localSaveUser(record);
}

async function touchLogin(rawIdOrHash) {
  const idHash = await hashId(rawIdOrHash);
  const nowIso = new Date().toISOString();
  const user = await getUserByHash(idHash);
  if (!user) return null;
  user.lastLoginAt = nowIso;

  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await getSupabaseOwnerId();
      if (!ownerId) throw new Error('Supabase Auth session unavailable');
      if (rpcAvailable) {
        const { error: rpcErr } = await supabase.rpc('safari_touch_login', { p_id_hash: idHash });
        if (!rpcErr) return localSaveUser(user);
        if (isMissingRpcError(rpcErr)) rpcAvailable = false;
      }
      await supabase
        .from('safari_users')
        .update({ last_login_at: nowIso })
        .eq('owner_id', ownerId)
        .eq('id_hash', idHash);
    } catch {}
  }

  return localSaveUser(user);
}

async function updateUserProgress(rawIdOrHash, sectionId, level, score, stars) {
  const idHash = await hashId(rawIdOrHash);
  const user = await getUserByHash(idHash);
  if (!user) return null;

  const p = user.progress;
  const key = String(level);
  if (!p.starsBySectionAndLevel[sectionId]) p.starsBySectionAndLevel[sectionId] = {};
  if (!p.highScores[sectionId]) p.highScores[sectionId] = {};

  if (score > Number(p.highScores[sectionId][key] || 0)) p.highScores[sectionId][key] = score;
  if (stars > Number(p.starsBySectionAndLevel[sectionId][key] || 0)) p.starsBySectionAndLevel[sectionId][key] = stars;

  const prevUnlocked = Math.max(1, Number(p.unlockedLevels[sectionId] || 1));
  if (stars >= 1 && level < 5 && prevUnlocked < level + 1) {
    p.unlockedLevels[sectionId] = level + 1;
  } else if (!p.unlockedLevels[sectionId]) {
    p.unlockedLevels[sectionId] = prevUnlocked;
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await getSupabaseOwnerId();
      if (!ownerId) throw new Error('Supabase Auth session unavailable');
      if (rpcAvailable) {
        const { error: rpcErr } = await supabase.rpc('safari_update_progress', {
          p_id_hash: idHash,
          p_progress: p
        });
        if (!rpcErr) return localSaveUser(user);
        if (isMissingRpcError(rpcErr)) rpcAvailable = false;
      }
      const { error } = await supabase
        .from('safari_users')
        .update({ progress: p, last_login_at: new Date().toISOString() })
        .eq('owner_id', ownerId)
        .eq('id_hash', idHash);
      if (error) console.warn('Supabase progress update fallback to local:', error.message);
    } catch (err) {
      console.warn('Supabase offline; progress cached locally:', err);
    }
  }

  return localSaveUser(user);
}

async function addSessionLog(entry) {
  await init();
  const idHash = await hashId(entry.id_hash || entry.aadhaarNumber);
  const clean = {
    id_hash: idHash,
    playedAt: entry.playedAt || new Date().toISOString(),
    sectionName: String(entry.sectionName || ''),
    speedLevel: Number(entry.speedLevel || 1),
    mode: String(entry.mode || 'Mix'),
    totalTries: Number(entry.totalTries || 0),
    correctCount: Number(entry.correctCount || 0),
    failCount: Number(entry.failCount || 0),
    score: Number(entry.score || 0),
    starsEarned: Number(entry.starsEarned || 0),
    result: entry.result === 'WIN' ? 'WIN' : 'GAME_OVER',
    durationSeconds: Math.max(0, Math.round(Number(entry.durationSeconds || 0)))
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await getSupabaseOwnerId();
      if (!ownerId) throw new Error('Supabase Auth session unavailable');

      if (rpcAvailable) {
        const { data: rpcData, error: rpcErr } = await supabase.rpc('safari_add_session_log', {
          p_id_hash: clean.id_hash,
          p_played_at: clean.playedAt,
          p_section_name: clean.sectionName,
          p_speed_level: clean.speedLevel,
          p_mode: clean.mode,
          p_total_tries: clean.totalTries,
          p_correct_count: clean.correctCount,
          p_fail_count: clean.failCount,
          p_score: clean.score,
          p_stars_earned: clean.starsEarned,
          p_result: clean.result,
          p_duration_seconds: clean.durationSeconds
        });
        if (!rpcErr && rpcData) {
          await localAddLog(clean);
          return normalizeLog(rpcData);
        }
        if (isMissingRpcError(rpcErr)) {
          rpcAvailable = false;
        } else if (rpcErr) {
          console.warn('Supabase RPC session log fallback:', rpcErr.message);
        }
      }

      const { data, error } = await supabase
        .from('safari_session_logs')
        .insert({
          owner_id: ownerId,
          id_hash: clean.id_hash,
          played_at: clean.playedAt,
          section_name: clean.sectionName,
          speed_level: clean.speedLevel,
          mode: clean.mode,
          total_tries: clean.totalTries,
          correct_count: clean.correctCount,
          fail_count: clean.failCount,
          score: clean.score,
          stars_earned: clean.starsEarned,
          result: clean.result,
          duration_seconds: clean.durationSeconds
        })
        .select()
        .single();

      if (!error && data) {
        await localAddLog(clean);
        return normalizeLog(data);
      }
      if (error) console.warn('Supabase session log fallback to IndexedDB:', error.message);
    } catch (err) {
      console.warn('Supabase offline; session log saved locally:', err);
    }
  }

  return localAddLog(clean);
}

async function getSessionLogs(rawIdOrHash) {
  await init();
  const idHash = await hashId(rawIdOrHash);

  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await getSupabaseOwnerId();
      if (!ownerId) throw new Error('Supabase Auth session unavailable');

      if (rpcAvailable) {
        const { data: rpcData, error: rpcErr } = await supabase.rpc('safari_get_session_logs', {
          p_id_hash: idHash
        });
        if (!rpcErr && Array.isArray(rpcData)) {
          if (rpcData.length > 0) return rpcData.map(normalizeLog);
          return localGetLogs(idHash);
        }
        if (isMissingRpcError(rpcErr)) {
          rpcAvailable = false;
        } else if (rpcErr) {
          console.warn('Supabase RPC getSessionLogs fallback:', rpcErr.message);
        }
      }

      const { data, error } = await supabase
        .from('safari_session_logs')
        .select('*')
        .eq('owner_id', ownerId)
        .eq('id_hash', idHash)
        .order('played_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        if (data.length > 0) return data.map(normalizeLog);
        return localGetLogs(idHash);
      }
      if (error) console.warn('Supabase getSessionLogs fallback to IndexedDB:', error.message);
    } catch (err) {
      console.warn('Supabase offline; reading logs locally:', err);
    }
  }

  return localGetLogs(idHash);
}

function computeSummary(user, logs) {
  const safeLogs = Array.isArray(logs) ? logs : [];
  const totalGames = safeLogs.length;
  let totalTries = 0;
  let totalCorrect = 0;
  let totalFails = 0;
  for (const row of safeLogs) {
    totalTries += Number(row.totalTries || 0);
    totalCorrect += Number(row.correctCount || 0);
    totalFails += Number(row.failCount || 0);
  }
  const accuracyPct = totalTries > 0 ? Math.round((totalCorrect / totalTries) * 100) : 0;

  let totalStars = 0;
  const starMap = user?.progress?.starsBySectionAndLevel || {};
  Object.values(starMap).forEach((secObj) => {
    if (!secObj || typeof secObj !== 'object') return;
    Object.values(secObj).forEach((val) => {
      totalStars += Number(val || 0);
    });
  });

  return { totalGames, totalTries, totalCorrect, totalFails, accuracyPct, totalStars };
}

function csvCell(value) {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function exportUserLogsCSV(user, logs) {
  if (!user) return false;
  const headers = [
    'ID (Masked)',
    'Name',
    'DOB',
    'Date & Time',
    'Section',
    'Speed Level',
    'Mode',
    'Total Tries',
    'Correct',
    'Fails',
    'Score',
    'Stars Earned',
    'Result',
    'Duration (sec)'
  ];
  const last4 = user.id_last4 || String(user.aadhaarNumber || '').slice(-4);
  const masked = maskAadhaar(last4);
  const lines = [headers.map(csvCell).join(',')];

  for (const row of logs || []) {
    const dt = row.playedAt ? new Date(row.playedAt).toLocaleString('en-IN') : '';
    lines.push(
      [
        masked,
        user.name,
        user.dob,
        dt,
        row.sectionName,
        row.speedLevel,
        row.mode,
        row.totalTries,
        row.correctCount,
        row.failCount,
        row.score,
        row.starsEarned,
        row.result,
        row.durationSeconds
      ]
        .map(csvCell)
        .join(',')
    );
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (user.name || 'student').replace(/[^\w\u0900-\u097F-]+/g, '_');
  a.href = url;
  a.download = `BittuSafari_${safeName}_${last4}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
  return true;
}

/* ---------- Active Session Persistence (stores ONLY hash + last4!) ---------- */
function getActiveSession() {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && /^[0-9a-f]{64}$/.test(parsed.id_hash)) {
      return { id_hash: parsed.id_hash, id_last4: String(parsed.id_last4 || '').slice(-4) };
    }
    return null;
  } catch {
    return null;
  }
}

function setActiveSession(idHash, idLast4) {
  try {
    if (/^[0-9a-f]{64}$/.test(idHash)) {
      localStorage.setItem(
        ACTIVE_SESSION_KEY,
        JSON.stringify({ id_hash: idHash, id_last4: String(idLast4 || '').slice(-4) })
      );
    }
  } catch {}
}

function clearActiveSession() {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {}
}

const BittuDB = {
  DB_NAME,
  init,
  sanitizeAadhaar,
  formatAadhaarInput,
  maskAadhaar,
  hashId,
  emptyProgress,
  getUserByHash,
  getUser,
  createUser,
  touchLogin,
  updateUserProgress,
  addSessionLog,
  getSessionLogs,
  computeSummary,
  exportUserLogsCSV,
  getActiveSession,
  setActiveSession,
  clearActiveSession,
  // Backward-compatible aliases (hash-backed — never raw IDs)
  getActiveAadhaar: () => getActiveSession()?.id_hash || null,
  setActiveAadhaar: (hash, last4) => setActiveSession(hash, last4 || ''),
  clearActiveAadhaar: clearActiveSession,
  isCloudEnabled: () => isSupabaseConfigured,
  isFallbackMode: () => useLsFallback
};

window.BittuDB = BittuDB;
export default BittuDB;
