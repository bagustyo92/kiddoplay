import type {
  AppStorageState,
  BrickBlitzProgress,
  CosmoGulpDifficulty,
  CosmoGulpProgress,
  DiscoveryAvatarGender,
  DiscoveryWorldProgress,
  IceBonkProgress,
  JellyBlocksProgress,
  LogicLandProgress,
  LogicWorldId,
  MagicTraceProgress,
  MathPlayProgress,
  MazeTalesProgress,
  PetId,
  PetPalsProgress,
  PixelPalsProgress,
  ProfileData,
  ProfileId,
  RollProgress,
  SnakeProgress,
  StarPopProgress,
  TankRoyaleId,
  TankRoyaleProgress,
  TankRoyaleUpgradeKey,
  TinyTurboProgress,
} from './types';

export const IDB_DB_NAME = 'kiddoplay_backup_v1';
export const IDB_STORE_NAME = 'state';
export const IDB_STATE_KEY = 'kiddoplay_state_v1';
export const CORE_COOKIE_NAME = 'kiddoplay_core_v1';
export const CORE_COOKIE_MAX_ENCODED_BYTES = 3500;
export const CORE_COOKIE_MAX_AGE_SECONDS = 31536000;

const PROFILE_ORDER = ['dino', 'bunny', 'fox'] as const satisfies readonly ProfileId[];
const PROFILE_SHORT: Record<ProfileId, 'd' | 'b' | 'f'> = {
  dino: 'd',
  bunny: 'b',
  fox: 'f',
};
const SHORT_TO_PROFILE: Record<string, ProfileId> = {
  d: 'dino',
  b: 'bunny',
  f: 'fox',
};

const LOGIC_WORLD_ORDER = [
  'numbers',
  'letters',
  'colors',
  'shapes',
  'logic',
  'art',
  'music',
  'nature',
  'countries',
] as const satisfies readonly LogicWorldId[];

const PET_ORDER = ['mochi', 'bobo', 'lulu', 'pipi', 'koko', 'dodo'] as const satisfies readonly PetId[];
const TANK_UPGRADE_ORDER = ['cannon', 'armor', 'engine', 'radar'] as const satisfies readonly TankRoyaleUpgradeKey[];

const B64_URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_LOOKUP: Record<string, number> = Object.fromEntries(
  Array.from(B64_URL).map((ch, idx) => [ch, idx])
);

const MAX_PACKED_LEVELS = 240;

export interface CookieStorageLike {
  getCookie(): string;
  setCookie(cookieString: string): void;
  isSecure?(): boolean;
}

export interface StorageBackupAdapter {
  readIdbState(): Promise<string | null>;
  writeIdbState(json: string): Promise<void>;
  readCookieState(): string | null;
  writeCookieState(encodedValue: string): void;
  requestPersistentStorage?(): void;
}

let persistenceRequested = false;
let cachedDbPromise: Promise<IDBDatabase | null> | null = null;

function getBrowserIndexedDb(): IDBFactory | null {
  try {
    if (typeof indexedDB !== 'undefined' && indexedDB) {
      return indexedDB;
    }
  } catch {
    return null;
  }
  return null;
}

function openBackupDb(): Promise<IDBDatabase | null> {
  const idb = getBrowserIndexedDb();
  if (!idb) return Promise.resolve(null);
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      if (!db) cachedDbPromise = null;
      resolve(db);
    };

    try {
      const req = idb.open(IDB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
            db.createObjectStore(IDB_STORE_NAME);
          }
        } catch {
          // Ignore upgrade errors; onerror/onsuccess will settle.
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // Ignore close errors.
          }
          cachedDbPromise = null;
        };
        db.onclose = () => {
          cachedDbPromise = null;
        };
        finish(db);
      };
      req.onerror = () => finish(null);
      req.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });

  return cachedDbPromise;
}

export function requestPersistentStorageOnce(): void {
  if (persistenceRequested) return;
  persistenceRequested = true;
  try {
    if (typeof navigator === 'undefined') return;
    const persistFn = navigator.storage?.persist;
    if (typeof persistFn === 'function') {
      void persistFn.call(navigator.storage).catch(() => {
        // Best-effort only; ignore rejection on unsupported browsers.
      });
    }
  } catch {
    // Ignore restricted/private-browsing errors.
  }
}

export async function readIdbState(): Promise<string | null> {
  try {
    const db = await openBackupDb();
    if (!db) return null;
    return await new Promise<string | null>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE_NAME, 'readonly');
        const store = tx.objectStore(IDB_STORE_NAME);
        const req = store.get(IDB_STATE_KEY);
        req.onsuccess = () => {
          resolve(typeof req.result === 'string' ? req.result : null);
        };
        req.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      } catch {
        cachedDbPromise = null;
        resolve(null);
      }
    });
  } catch {
    return null;
  }
}

export async function writeIdbState(json: string): Promise<void> {
  try {
    const db = await openBackupDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
        const store = tx.objectStore(IDB_STORE_NAME);
        store.put(json, IDB_STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        cachedDbPromise = null;
        resolve();
      }
    });
  } catch {
    // Graceful fallback when IndexedDB is unavailable or quota-blocked.
  }
}

function getDefaultCookieAdapter(): CookieStorageLike | null {
  try {
    if (typeof document === 'undefined') return null;
    return {
      getCookie: () => document.cookie || '',
      setCookie: (cookieString: string) => {
        document.cookie = cookieString;
      },
      isSecure: () => {
        try {
          return typeof location !== 'undefined' && location.protocol === 'https:';
        } catch {
          return false;
        }
      },
    };
  } catch {
    return null;
  }
}

export function readCookieValue(
  name: string,
  cookieAdapter?: CookieStorageLike | null
): string | null {
  const adapter = cookieAdapter !== undefined ? cookieAdapter : getDefaultCookieAdapter();
  if (!adapter || !name) return null;
  try {
    const all = adapter.getCookie();
    if (!all) return null;
    const prefix = `${name}=`;
    const parts = all.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return trimmed.slice(prefix.length);
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function writeCookieValue(
  name: string,
  value: string,
  cookieAdapter?: CookieStorageLike | null
): void {
  const adapter = cookieAdapter !== undefined ? cookieAdapter : getDefaultCookieAdapter();
  if (!adapter || !name) return;
  try {
    const secure = adapter.isSecure?.() ? '; Secure' : '';
    const cookieString = `${name}=${value}; Path=/; Max-Age=${CORE_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
    adapter.setCookie(cookieString);
  } catch {
    // Ignore cookie write failures in restricted contexts.
  }
}

/** Packs integer keys (1..maxLevel) with 2-bit values (0..3) into URL-safe base64. */
function packTwoBitMap(map: Record<number, number>, maxLevelHint = MAX_PACKED_LEVELS): string {
  let maxLvl = 0;
  for (const [k, v] of Object.entries(map)) {
    const lvl = Number(k);
    const val = Number(v);
    if (
      Number.isInteger(lvl) &&
      lvl >= 1 &&
      lvl <= maxLevelHint &&
      Number.isFinite(val) &&
      Math.floor(val) > 0 &&
      lvl > maxLvl
    ) {
      maxLvl = lvl;
    }
  }
  if (maxLvl === 0) return '';

  let out = '';
  for (let lvl = 1; lvl <= maxLvl; lvl += 3) {
    const v0 = Math.max(0, Math.min(3, Math.floor(Number(map[lvl] ?? 0) || 0)));
    const v1 = Math.max(0, Math.min(3, Math.floor(Number(map[lvl + 1] ?? 0) || 0)));
    const v2 = Math.max(0, Math.min(3, Math.floor(Number(map[lvl + 2] ?? 0) || 0)));
    const packed = (v0 << 4) | (v1 << 2) | v2;
    out += B64_URL[packed];
  }
  return out;
}

function unpackTwoBitMap(encoded: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (typeof encoded !== 'string' || encoded.length === 0) return out;
  let lvl = 1;
  for (let i = 0; i < encoded.length; i++) {
    const sextet = B64_LOOKUP[encoded[i]];
    if (sextet === undefined) break;
    const v0 = (sextet >> 4) & 3;
    const v1 = (sextet >> 2) & 3;
    const v2 = sextet & 3;
    if (v0 > 0) out[lvl] = v0;
    if (v1 > 0) out[lvl + 1] = v1;
    if (v2 > 0) out[lvl + 2] = v2;
    lvl += 3;
  }
  return out;
}

function packFlatScoreMap(map: Record<number, number>): number[] {
  const out: number[] = [];
  const entries = Object.entries(map)
    .map(([k, v]) => [Number(k), Math.floor(Number(v))] as const)
    .filter(([k, v]) => Number.isInteger(k) && k >= 1 && Number.isFinite(v) && v > 0)
    .sort((a, b) => a[0] - b[0]);
  for (const [lvl, score] of entries) {
    out.push(lvl, score);
  }
  return out;
}

function unpackFlatScoreMap(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (!Array.isArray(raw)) return out;
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const lvl = Number(raw[i]);
    const val = Number(raw[i + 1]);
    if (Number.isInteger(lvl) && lvl >= 1 && Number.isFinite(val) && val > 0) {
      out[lvl] = Math.floor(val);
    }
  }
  return out;
}

function packPetStars(starsByPet: Record<PetId, number>): string {
  const asNum: Record<number, number> = {};
  PET_ORDER.forEach((pid, idx) => {
    const v = starsByPet[pid];
    if (v > 0) asNum[idx + 1] = v;
  });
  return packTwoBitMap(asNum, PET_ORDER.length);
}

function unpackPetStars(encoded: unknown): Record<PetId, number> {
  const numMap = unpackTwoBitMap(encoded);
  const out: Record<PetId, number> = {
    mochi: 0,
    bobo: 0,
    lulu: 0,
    pipi: 0,
    koko: 0,
    dodo: 0,
  };
  PET_ORDER.forEach((pid, idx) => {
    if (numMap[idx + 1]) out[pid] = numMap[idx + 1];
  });
  return out;
}

/**
 * Keeps selected ID present when trimmed so sanitizeState preserves equipped selection.
 */
function pickUnlockedList(ids: readonly string[], selectedId: string | null, tier: number): string[] {
  if (tier <= 2) return Array.from(new Set(ids));
  if (tier <= 4 && selectedId) return [selectedId];
  return [];
}

function isNonEmptyObj(obj: Record<number, number>): boolean {
  for (const k in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) return true;
  }
  return false;
}

function encodeSnake(p: SnakeProgress, tier: number): unknown {
  const hasAny = p.highestUnlockedLevel > 1 || isNonEmptyObj(p.starsByLevel) || isNonEmptyObj(p.highScoresByLevel);
  if (!hasAny && tier >= 3) return 0;
  if (!hasAny && p.selectedSkinId === 'sunny' && p.selectedHatId === 'none') return 0;
  const base: unknown[] = [p.highestUnlockedLevel, packTwoBitMap(p.starsByLevel)];
  if (tier <= 4) {
    base.push(p.selectedSkinId, p.selectedHatId);
    if (tier === 0 && isNonEmptyObj(p.highScoresByLevel)) {
      base.push(packFlatScoreMap(p.highScoresByLevel));
    }
  }
  return base;
}

function decodeSnake(raw: unknown): Partial<SnakeProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    highestUnlockedLevel: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByLevel: unpackTwoBitMap(raw[1]),
    selectedSkinId: typeof raw[2] === 'string' ? raw[2] : undefined,
    selectedHatId: typeof raw[3] === 'string' ? raw[3] : undefined,
    highScoresByLevel: unpackFlatScoreMap(raw[4]),
  };
}

function encodeRoll(p: RollProgress, tier: number): unknown {
  const hasAny =
    p.highestUnlockedLevel > 1 ||
    isNonEmptyObj(p.starsByLevel) ||
    p.coinBank > 0 ||
    p.totalCoinsEarned > 0 ||
    p.unlockedSkinIds.length > 2 ||
    isNonEmptyObj(p.highScoresByLevel);
  if (!hasAny && p.selectedSkinId === 'rainbow') return 0;
  const base: unknown[] = [
    p.highestUnlockedLevel,
    packTwoBitMap(p.starsByLevel),
    p.coinBank,
    p.totalCoinsEarned,
  ];
  if (tier <= 4) {
    base.push(p.selectedSkinId, pickUnlockedList(p.unlockedSkinIds, p.selectedSkinId, tier));
    if (tier === 0 && isNonEmptyObj(p.highScoresByLevel)) {
      base.push(packFlatScoreMap(p.highScoresByLevel));
    }
  }
  return base;
}

function decodeRoll(raw: unknown): Partial<RollProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const selectedSkinId = typeof raw[4] === 'string' ? raw[4] : undefined;
  const unlockedSkinIds = Array.isArray(raw[5])
    ? raw[5].filter((v): v is string => typeof v === 'string')
    : undefined;
  return {
    highestUnlockedLevel: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByLevel: unpackTwoBitMap(raw[1]),
    coinBank: typeof raw[2] === 'number' ? raw[2] : 0,
    totalCoinsEarned: typeof raw[3] === 'number' ? raw[3] : 0,
    selectedSkinId,
    unlockedSkinIds,
    highScoresByLevel: unpackFlatScoreMap(raw[6]),
  };
}

function encodeStarPop(p: StarPopProgress, tier: number): unknown {
  const hasAny = p.highestUnlockedLevel > 1 || isNonEmptyObj(p.starsByLevel) || isNonEmptyObj(p.highScoresByLevel);
  if (!hasAny && p.selectedShipId === 'star-rocket' && p.selectedShotId === 'starlight') return 0;
  const base: unknown[] = [p.highestUnlockedLevel, packTwoBitMap(p.starsByLevel)];
  if (tier <= 4) {
    base.push(p.selectedShipId, p.selectedShotId);
    if (tier === 0 && isNonEmptyObj(p.highScoresByLevel)) {
      base.push(packFlatScoreMap(p.highScoresByLevel));
    }
  }
  return base;
}

function decodeStarPop(raw: unknown): Partial<StarPopProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    highestUnlockedLevel: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByLevel: unpackTwoBitMap(raw[1]),
    selectedShipId: typeof raw[2] === 'string' ? raw[2] : undefined,
    selectedShotId: typeof raw[3] === 'string' ? raw[3] : undefined,
    highScoresByLevel: unpackFlatScoreMap(raw[4]),
  };
}

function encodeJellyBlocks(p: JellyBlocksProgress): unknown {
  if (
    p.bestScoreFalling === 0 &&
    p.bestScorePlacement === 0 &&
    p.starsFalling === 0 &&
    p.starsPlacement === 0
  ) {
    return 0;
  }
  return [p.bestScoreFalling, p.bestScorePlacement, p.starsFalling, p.starsPlacement];
}

function decodeJellyBlocks(raw: unknown): Partial<JellyBlocksProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    bestScoreFalling: typeof raw[0] === 'number' ? raw[0] : 0,
    bestScorePlacement: typeof raw[1] === 'number' ? raw[1] : 0,
    starsFalling: typeof raw[2] === 'number' ? raw[2] : 0,
    starsPlacement: typeof raw[3] === 'number' ? raw[3] : 0,
  };
}

function encodeTurbo(p: TinyTurboProgress, tier: number): unknown {
  const hasAny =
    p.highestUnlockedLevel > 1 ||
    isNonEmptyObj(p.starsByLevel) ||
    p.coinBank > 0 ||
    p.totalCoinsEarned > 0 ||
    p.unlockedCarIds.length > 2 ||
    isNonEmptyObj(p.highScoresByLevel);
  if (
    !hasAny &&
    p.selectedCarId === 'classic' &&
    p.selectedPaintId === 'sunny-red' &&
    p.selectedTrailId === 'rainbow'
  ) {
    return 0;
  }
  const base: unknown[] = [
    p.highestUnlockedLevel,
    packTwoBitMap(p.starsByLevel),
    p.coinBank,
    p.totalCoinsEarned,
  ];
  if (tier <= 4) {
    base.push(
      p.selectedCarId,
      p.selectedPaintId,
      p.selectedTrailId,
      pickUnlockedList(p.unlockedCarIds, p.selectedCarId, tier)
    );
    if (tier === 0 && isNonEmptyObj(p.highScoresByLevel)) {
      base.push(packFlatScoreMap(p.highScoresByLevel));
    }
  }
  return base;
}

function decodeTurbo(raw: unknown): Partial<TinyTurboProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    highestUnlockedLevel: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByLevel: unpackTwoBitMap(raw[1]),
    coinBank: typeof raw[2] === 'number' ? raw[2] : 0,
    totalCoinsEarned: typeof raw[3] === 'number' ? raw[3] : 0,
    selectedCarId: typeof raw[4] === 'string' ? raw[4] : undefined,
    selectedPaintId: typeof raw[5] === 'string' ? raw[5] : undefined,
    selectedTrailId: typeof raw[6] === 'string' ? raw[6] : undefined,
    unlockedCarIds: Array.isArray(raw[7])
      ? raw[7].filter((v): v is string => typeof v === 'string')
      : undefined,
    highScoresByLevel: unpackFlatScoreMap(raw[8]),
  };
}

function encodeMathPlay(p: MathPlayProgress, tier: number): unknown {
  const worlds = [1, 2, 3, 4, 5, 6].map((w) => p.unlockedStageByWorld[w] ?? 1);
  const hasAny =
    worlds.some((w) => w > 1) ||
    isNonEmptyObj(p.starsByStage) ||
    p.totalEggsHatched > 0 ||
    p.unlockedStickerIds.length > 3;
  if (!hasAny) return 0;
  const base: unknown[] = [worlds, packTwoBitMap(p.starsByStage, 30), p.totalEggsHatched];
  if (tier <= 1) {
    base.push(p.unlockedStickerIds);
  }
  return base;
}

function decodeMathPlay(raw: unknown): Partial<MathPlayProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const unlockedStageByWorld: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 };
  if (Array.isArray(raw[0])) {
    for (let i = 0; i < 6; i++) {
      if (typeof raw[0][i] === 'number') unlockedStageByWorld[i + 1] = raw[0][i];
    }
  }
  return {
    unlockedStageByWorld,
    starsByStage: unpackTwoBitMap(raw[1]),
    totalEggsHatched: typeof raw[2] === 'number' ? raw[2] : 0,
    unlockedStickerIds: Array.isArray(raw[3])
      ? raw[3].filter((v): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodeMazeTales(p: MazeTalesProgress, tier: number): unknown {
  const eps = [1, 2, 3, 4, 5, 6, 7, 8].map((ch) => p.unlockedEpisodeByChapter[ch] ?? 1);
  const hasAny =
    eps.some((e) => e > 1) ||
    isNonEmptyObj(p.starsByLevel) ||
    p.unlockedHatIds.length > 0 ||
    p.dpadEnabled;
  if (!hasAny) return 0;
  const base: unknown[] = [eps, packTwoBitMap(p.starsByLevel, 40)];
  if (tier <= 4) {
    base.push(
      p.selectedHatId,
      tier <= 1 ? p.unlockedHatIds : p.selectedHatId !== 'none' ? [p.selectedHatId] : [],
      p.dpadEnabled ? 1 : 0
    );
  }
  return base;
}

function decodeMazeTales(raw: unknown): Partial<MazeTalesProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const unlockedEpisodeByChapter: Record<number, number> = {
    1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1,
  };
  if (Array.isArray(raw[0])) {
    for (let i = 0; i < 8; i++) {
      if (typeof raw[0][i] === 'number') unlockedEpisodeByChapter[i + 1] = raw[0][i];
    }
  }
  return {
    unlockedEpisodeByChapter,
    starsByLevel: unpackTwoBitMap(raw[1]),
    selectedHatId: typeof raw[2] === 'string' ? raw[2] : undefined,
    unlockedHatIds: Array.isArray(raw[3])
      ? raw[3].filter((v): v is string => typeof v === 'string')
      : undefined,
    dpadEnabled: raw[4] === 1,
  };
}

function encodePixelPals(p: PixelPalsProgress, tier: number): unknown {
  const hasAny =
    p.highestUnlockedLevel > 1 ||
    isNonEmptyObj(p.starsByLevel) ||
    p.unlockedEffectIds.length > 1 ||
    isNonEmptyObj(p.bestScoreByLevel);
  if (!hasAny && p.selectedEffectId === 'classic') return 0;
  const base: unknown[] = [p.highestUnlockedLevel, packTwoBitMap(p.starsByLevel, 36)];
  if (tier <= 4) {
    base.push(
      p.selectedEffectId,
      pickUnlockedList(p.unlockedEffectIds, p.selectedEffectId, tier)
    );
    if (tier === 0 && isNonEmptyObj(p.bestScoreByLevel)) {
      base.push(packFlatScoreMap(p.bestScoreByLevel));
    }
  }
  return base;
}

function decodePixelPals(raw: unknown): Partial<PixelPalsProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    highestUnlockedLevel: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByLevel: unpackTwoBitMap(raw[1]),
    selectedEffectId: typeof raw[2] === 'string' ? raw[2] : undefined,
    unlockedEffectIds: Array.isArray(raw[3])
      ? raw[3].filter((v): v is string => typeof v === 'string')
      : undefined,
    bestScoreByLevel: unpackFlatScoreMap(raw[4]),
  };
}

function encodeMagicTrace(p: MagicTraceProgress, tier: number): unknown {
  const hasAny =
    p.totalCompletions > 0 ||
    p.chestProgress > 0 ||
    p.completedSheetIds.length > 0 ||
    p.unlockedBrushIds.length > 1 ||
    p.unlockedGuideIds.length > 1;
  if (!hasAny) return 0;
  const base: unknown[] = [p.totalCompletions, p.chestProgress];
  if (tier <= 4) {
    base.push(
      p.selectedBrushId,
      p.selectedGuideId,
      pickUnlockedList(p.unlockedBrushIds, p.selectedBrushId, tier),
      pickUnlockedList(p.unlockedGuideIds, p.selectedGuideId, tier)
    );
    if (tier <= 1 && p.completedSheetIds.length > 0) {
      base.push(p.completedSheetIds);
    }
  }
  return base;
}

function decodeMagicTrace(raw: unknown): Partial<MagicTraceProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    totalCompletions: typeof raw[0] === 'number' ? raw[0] : 0,
    chestProgress: typeof raw[1] === 'number' ? raw[1] : 0,
    selectedBrushId: typeof raw[2] === 'string' ? raw[2] : undefined,
    selectedGuideId: typeof raw[3] === 'string' ? raw[3] : undefined,
    unlockedBrushIds: Array.isArray(raw[4])
      ? raw[4].filter((v): v is string => typeof v === 'string')
      : undefined,
    unlockedGuideIds: Array.isArray(raw[5])
      ? raw[5].filter((v): v is string => typeof v === 'string')
      : undefined,
    completedSheetIds: Array.isArray(raw[6])
      ? raw[6].filter((v): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodeLogicLand(p: LogicLandProgress, tier: number): unknown {
  const worlds = LOGIC_WORLD_ORDER.map((w) => p.unlockedStageByWorld[w] ?? 1);
  const hasAny =
    worlds.some((v) => v > 1) ||
    isNonEmptyObj(p.starsByStage) ||
    p.totalStagesCompleted > 0 ||
    p.mixCompletedCount > 0 ||
    p.unlockedToyIds.length > 1 ||
    p.unlockedAchievementIds.length > 0;
  if (!hasAny) return 0;
  const base: unknown[] = [
    worlds,
    packTwoBitMap(p.starsByStage, 90),
    p.totalStagesCompleted,
    p.mixCompletedCount,
    p.chestProgress,
    p.bestFirstTryStreak,
  ];
  if (tier <= 1) {
    base.push(p.unlockedToyIds, p.unlockedAchievementIds);
  }
  return base;
}

function decodeLogicLand(raw: unknown): Partial<LogicLandProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const unlockedStageByWorld: Record<LogicWorldId, number> = {
    numbers: 1,
    letters: 1,
    colors: 1,
    shapes: 1,
    logic: 1,
    art: 1,
    music: 1,
    nature: 1,
    countries: 1,
  };
  if (Array.isArray(raw[0])) {
    LOGIC_WORLD_ORDER.forEach((w, idx) => {
      if (typeof raw[0][idx] === 'number') unlockedStageByWorld[w] = raw[0][idx];
    });
  }
  return {
    unlockedStageByWorld,
    starsByStage: unpackTwoBitMap(raw[1]),
    totalStagesCompleted: typeof raw[2] === 'number' ? raw[2] : 0,
    mixCompletedCount: typeof raw[3] === 'number' ? raw[3] : 0,
    chestProgress: typeof raw[4] === 'number' ? raw[4] : 0,
    bestFirstTryStreak: typeof raw[5] === 'number' ? raw[5] : 0,
    unlockedToyIds: Array.isArray(raw[6])
      ? raw[6].filter((v): v is string => typeof v === 'string')
      : undefined,
    unlockedAchievementIds: Array.isArray(raw[7])
      ? raw[7].filter((v): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodePetPals(p: PetPalsProgress, tier: number): unknown {
  const hasAny =
    p.totalStarsEarned > 0 ||
    p.totalCareCycles > 0 ||
    p.unlockedPetIds.length > 2 ||
    p.unlockedAccessoryIds.length > 2 ||
    p.selectedPetId !== 'mochi';
  if (!hasAny) return 0;
  const base: unknown[] = [packPetStars(p.starsByPet), p.totalStarsEarned, p.totalCareCycles];
  if (tier <= 4) {
    base.push(p.selectedPetId, pickUnlockedList(p.unlockedPetIds, p.selectedPetId, tier));
    if (tier <= 1 && p.unlockedAccessoryIds.length > 2) {
      base.push(p.unlockedAccessoryIds);
    }
  }
  return base;
}

function decodePetPals(raw: unknown): Partial<PetPalsProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    starsByPet: unpackPetStars(raw[0]),
    totalStarsEarned: typeof raw[1] === 'number' ? raw[1] : 0,
    totalCareCycles: typeof raw[2] === 'number' ? raw[2] : 0,
    selectedPetId: typeof raw[3] === 'string' ? (raw[3] as PetId) : undefined,
    unlockedPetIds: Array.isArray(raw[4])
      ? (raw[4].filter((v): v is string => typeof v === 'string') as PetId[])
      : undefined,
    unlockedAccessoryIds: Array.isArray(raw[5])
      ? raw[5].filter((v): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodeTankRoyale(p: TankRoyaleProgress, tier: number): unknown {
  const upgrades = TANK_UPGRADE_ORDER.map((k) => p.globalUpgrades[k] ?? 1);
  const hasAny =
    p.highestUnlockedStage > 1 ||
    isNonEmptyObj(p.starsByStage) ||
    p.pointBank > 0 ||
    p.totalPointsEarned > 0 ||
    p.unlockedTankIds.length > 1 ||
    upgrades.some((u) => u > 1) ||
    p.bestExpeditionWave > 0 ||
    p.totalKOs > 0 ||
    p.cameraTutorialSeen;
  if (!hasAny) return 0;
  const base: unknown[] = [
    p.highestUnlockedStage,
    packTwoBitMap(p.starsByStage, 20),
    p.pointBank,
    p.totalPointsEarned,
    upgrades,
    p.bestExpeditionWave,
    p.totalKOs,
    p.cameraTutorialSeen ? 1 : 0,
  ];
  if (tier <= 4) {
    base.push(
      p.selectedTankId,
      p.selectedSkinId,
      pickUnlockedList(p.unlockedTankIds, p.selectedTankId, tier)
    );
  }
  return base;
}

function decodeTankRoyale(raw: unknown): Partial<TankRoyaleProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const globalUpgrades: Record<TankRoyaleUpgradeKey, number> = {
    cannon: 1,
    armor: 1,
    engine: 1,
    radar: 1,
  };
  if (Array.isArray(raw[4])) {
    TANK_UPGRADE_ORDER.forEach((k, idx) => {
      if (typeof raw[4][idx] === 'number') globalUpgrades[k] = raw[4][idx];
    });
  }
  return {
    highestUnlockedStage: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByStage: unpackTwoBitMap(raw[1]),
    pointBank: typeof raw[2] === 'number' ? raw[2] : 0,
    totalPointsEarned: typeof raw[3] === 'number' ? raw[3] : 0,
    globalUpgrades,
    bestExpeditionWave: typeof raw[5] === 'number' ? raw[5] : 0,
    totalKOs: typeof raw[6] === 'number' ? raw[6] : 0,
    cameraTutorialSeen: raw[7] === 1,
    selectedTankId: typeof raw[8] === 'string' ? (raw[8] as TankRoyaleId) : undefined,
    selectedSkinId: typeof raw[9] === 'string' ? raw[9] : undefined,
    unlockedTankIds: Array.isArray(raw[10])
      ? (raw[10].filter((v): v is string => typeof v === 'string') as TankRoyaleId[])
      : undefined,
  };
}

function encodeDiscoveryWorld(p: DiscoveryWorldProgress, tier: number): unknown {
  const hasAny =
    p.avatarGender !== 'boy' ||
    p.earnedStarIds.length > 0 ||
    p.unlockedCosmeticIds.length > 0 ||
    p.completedProjects.length > 0;
  if (!hasAny) return 0;
  const base: unknown[] = [p.avatarGender === 'girl' ? 1 : 0];
  if (tier <= 3) {
    base.push(p.earnedStarIds);
  }
  if (tier <= 1 && p.completedProjects.length > 0) {
    base.push(p.completedProjects);
  }
  return base;
}

function decodeDiscoveryWorld(raw: unknown): Partial<DiscoveryWorldProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const avatarGender: DiscoveryAvatarGender = raw[0] === 1 ? 'girl' : 'boy';
  return {
    avatarGender,
    earnedStarIds: Array.isArray(raw[1])
      ? raw[1].filter((v): v is string => typeof v === 'string')
      : undefined,
    completedProjects: Array.isArray(raw[2])
      ? raw[2].filter((v): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodeBrickBlitz(p: BrickBlitzProgress, tier: number): unknown {
  const hasAny =
    p.highestUnlockedSegment > 1 ||
    isNonEmptyObj(p.starsByLevel) ||
    p.bestCampaignScore > 0 ||
    p.bestIronmanLevel > 0 ||
    p.bestIronmanScore > 0 ||
    p.maxSimultaneousBalls > 0 ||
    p.totalBricksSmashed > 0;
  if (!hasAny) return 0;
  const base: unknown[] = [
    p.highestUnlockedSegment,
    packTwoBitMap(p.starsByLevel, 80),
    p.bestCampaignScore,
    p.bestIronmanLevel,
    p.bestIronmanScore,
    p.maxSimultaneousBalls,
    p.totalBricksSmashed,
  ];
  if (tier <= 4) {
    base.push(
      p.selectedPaddleId,
      p.selectedTrailId,
      pickUnlockedList(p.unlockedPaddleIds, p.selectedPaddleId, tier),
      pickUnlockedList(p.unlockedTrailIds, p.selectedTrailId, tier)
    );
  }
  return base;
}

function decodeBrickBlitz(raw: unknown): Partial<BrickBlitzProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    highestUnlockedSegment: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByLevel: unpackTwoBitMap(raw[1]),
    bestCampaignScore: typeof raw[2] === 'number' ? raw[2] : 0,
    bestIronmanLevel: typeof raw[3] === 'number' ? raw[3] : 0,
    bestIronmanScore: typeof raw[4] === 'number' ? raw[4] : 0,
    maxSimultaneousBalls: typeof raw[5] === 'number' ? raw[5] : 0,
    totalBricksSmashed: typeof raw[6] === 'number' ? raw[6] : 0,
    selectedPaddleId: typeof raw[7] === 'string' ? raw[7] : undefined,
    selectedTrailId: typeof raw[8] === 'string' ? raw[8] : undefined,
    unlockedPaddleIds: Array.isArray(raw[9])
      ? raw[9].filter((v): v is string => typeof v === 'string')
      : undefined,
    unlockedTrailIds: Array.isArray(raw[10])
      ? raw[10].filter((v): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodeIceBonk(p: IceBonkProgress, tier: number): unknown {
  const hasAny =
    p.highestCupRound > 1 ||
    isNonEmptyObj(p.cupStarsByRound) ||
    p.wonArenaIds.length > 0 ||
    p.milestoneIds.length > 0 ||
    p.totalGoals > 0 ||
    p.totalBonks > 0 ||
    p.totalWins > 0;
  if (!hasAny) return 0;
  const base: unknown[] = [
    p.highestCupRound,
    packTwoBitMap(p.cupStarsByRound, 5),
    p.totalGoals,
    p.totalBonks,
    p.totalWins,
  ];
  if (tier <= 4) {
    base.push(
      p.selectedSkaterId,
      p.selectedGoalieId,
      p.selectedArenaId,
      p.selectedAmbienceId,
      tier <= 2 ? p.wonArenaIds : [],
      tier <= 2 ? p.milestoneIds : [],
      pickUnlockedList(p.unlockedSkaterIds, p.selectedSkaterId, tier),
      pickUnlockedList(p.unlockedGoalieIds, p.selectedGoalieId, tier)
    );
  }
  return base;
}

function decodeIceBonk(raw: unknown): Partial<IceBonkProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  return {
    highestCupRound: typeof raw[0] === 'number' ? raw[0] : 1,
    cupStarsByRound: unpackTwoBitMap(raw[1]),
    totalGoals: typeof raw[2] === 'number' ? raw[2] : 0,
    totalBonks: typeof raw[3] === 'number' ? raw[3] : 0,
    totalWins: typeof raw[4] === 'number' ? raw[4] : 0,
    selectedSkaterId: typeof raw[5] === 'string' ? raw[5] : undefined,
    selectedGoalieId: typeof raw[6] === 'string' ? raw[6] : undefined,
    selectedArenaId: typeof raw[7] === 'string' ? raw[7] : undefined,
    selectedAmbienceId: typeof raw[8] === 'string' ? raw[8] : undefined,
    wonArenaIds: Array.isArray(raw[9])
      ? raw[9].filter((v): v is string => typeof v === 'string')
      : undefined,
    milestoneIds: Array.isArray(raw[10])
      ? raw[10].filter((v): v is string => typeof v === 'string')
      : undefined,
    unlockedSkaterIds: Array.isArray(raw[11])
      ? raw[11].filter((v): v is string => typeof v === 'string')
      : undefined,
    unlockedGoalieIds: Array.isArray(raw[12])
      ? raw[12].filter((v): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodeCosmoGulp(p: CosmoGulpProgress, tier: number): unknown {
  const hasAny =
    p.tutorialSeen ||
    p.highestUnlockedLevel > 1 ||
    isNonEmptyObj(p.starsByLevel) ||
    p.wonRivalChapters.length > 0 ||
    p.relicMasterChapters.length > 0 ||
    p.coinBank > 0 ||
    p.totalCoinsEarned > 0 ||
    p.totalSwallowed > 0;
  if (!hasAny) return 0;
  const base: unknown[] = [
    p.highestUnlockedLevel,
    packTwoBitMap(p.starsByLevel, 20),
    p.coinBank,
    p.totalCoinsEarned,
    p.tutorialSeen ? 1 : 0,
  ];
  if (tier <= 3) {
    base.push(packTwoBitMap(p.relicsByLevel, 20));
  }
  if (tier <= 4) {
    base.push(
      p.selectedPilotId,
      p.selectedRingId,
      p.selectedTrailId,
      p.selectedVortexId,
      p.selectedBurstId,
      p.selectedDifficulty,
      tier <= 2 ? p.wonRivalChapters : [],
      tier <= 2 ? p.relicMasterChapters : [],
      pickUnlockedList(p.unlockedPilotIds, p.selectedPilotId, tier),
      pickUnlockedList(p.unlockedRingIds, p.selectedRingId, tier),
      pickUnlockedList(p.unlockedTrailIds, p.selectedTrailId, tier),
      pickUnlockedList(p.unlockedVortexIds, p.selectedVortexId, tier),
      pickUnlockedList(p.unlockedBurstIds, p.selectedBurstId, tier)
    );
  }
  return base;
}

function decodeCosmoGulp(raw: unknown): Partial<CosmoGulpProgress> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const hasRelics = typeof raw[5] === 'string' && raw.length >= 19;
  const off = hasRelics ? 6 : 5;
  return {
    highestUnlockedLevel: typeof raw[0] === 'number' ? raw[0] : 1,
    starsByLevel: unpackTwoBitMap(raw[1]),
    coinBank: typeof raw[2] === 'number' ? raw[2] : 0,
    totalCoinsEarned: typeof raw[3] === 'number' ? raw[3] : 0,
    tutorialSeen: raw[4] === 1,
    relicsByLevel: hasRelics ? unpackTwoBitMap(raw[5]) : undefined,
    selectedPilotId: typeof raw[off] === 'string' ? raw[off] : undefined,
    selectedRingId: typeof raw[off + 1] === 'string' ? raw[off + 1] : undefined,
    selectedTrailId: typeof raw[off + 2] === 'string' ? raw[off + 2] : undefined,
    selectedVortexId: typeof raw[off + 3] === 'string' ? raw[off + 3] : undefined,
    selectedBurstId: typeof raw[off + 4] === 'string' ? raw[off + 4] : undefined,
    selectedDifficulty:
      raw[off + 5] === 'cozy' || raw[off + 5] === 'arcade' || raw[off + 5] === 'turbo'
        ? (raw[off + 5] as CosmoGulpDifficulty)
        : undefined,
    wonRivalChapters: Array.isArray(raw[off + 6])
      ? raw[off + 6].filter((v: unknown): v is string => typeof v === 'string')
      : undefined,
    relicMasterChapters: Array.isArray(raw[off + 7])
      ? raw[off + 7].filter((v: unknown): v is string => typeof v === 'string')
      : undefined,
    unlockedPilotIds: Array.isArray(raw[off + 8])
      ? raw[off + 8].filter((v: unknown): v is string => typeof v === 'string')
      : undefined,
    unlockedRingIds: Array.isArray(raw[off + 9])
      ? raw[off + 9].filter((v: unknown): v is string => typeof v === 'string')
      : undefined,
    unlockedTrailIds: Array.isArray(raw[off + 10])
      ? raw[off + 10].filter((v: unknown): v is string => typeof v === 'string')
      : undefined,
    unlockedVortexIds: Array.isArray(raw[off + 11])
      ? raw[off + 11].filter((v: unknown): v is string => typeof v === 'string')
      : undefined,
    unlockedBurstIds: Array.isArray(raw[off + 12])
      ? raw[off + 12].filter((v: unknown): v is string => typeof v === 'string')
      : undefined,
  };
}

function encodeProfileTuple(p: ProfileData, tier: number): unknown[] {
  return [
    encodeSnake(p.snake, tier),
    encodeRoll(p.roll, tier),
    encodeStarPop(p.starPop, tier),
    encodeJellyBlocks(p.jellyBlocks),
    encodeTurbo(p.turbo, tier),
    encodeMathPlay(p.mathPlay, tier),
    encodeMazeTales(p.mazeTales, tier),
    encodePixelPals(p.pixelPals, tier),
    encodeMagicTrace(p.magicTrace, tier),
    encodeLogicLand(p.logicLand, tier),
    encodePetPals(p.petPals, tier),
    encodeTankRoyale(p.tankRoyale, tier),
    encodeDiscoveryWorld(p.discoveryWorld, tier),
    encodeBrickBlitz(p.brickBlitz, tier),
    encodeIceBonk(p.iceBonk, tier),
    encodeCosmoGulp(p.cosmoGulp, tier),
  ];
}

function decodeProfileTuple(id: ProfileId, raw: unknown): Partial<ProfileData> {
  if (!Array.isArray(raw)) return { id };
  return {
    id,
    snake: decodeSnake(raw[0]) as SnakeProgress | undefined,
    roll: decodeRoll(raw[1]) as RollProgress | undefined,
    starPop: decodeStarPop(raw[2]) as StarPopProgress | undefined,
    jellyBlocks: decodeJellyBlocks(raw[3]) as JellyBlocksProgress | undefined,
    turbo: decodeTurbo(raw[4]) as TinyTurboProgress | undefined,
    mathPlay: decodeMathPlay(raw[5]) as MathPlayProgress | undefined,
    mazeTales: decodeMazeTales(raw[6]) as MazeTalesProgress | undefined,
    pixelPals: decodePixelPals(raw[7]) as PixelPalsProgress | undefined,
    magicTrace: decodeMagicTrace(raw[8]) as MagicTraceProgress | undefined,
    logicLand: decodeLogicLand(raw[9]) as LogicLandProgress | undefined,
    petPals: decodePetPals(raw[10]) as PetPalsProgress | undefined,
    tankRoyale: decodeTankRoyale(raw[11]) as TankRoyaleProgress | undefined,
    discoveryWorld: decodeDiscoveryWorld(raw[12]) as DiscoveryWorldProgress | undefined,
    brickBlitz: decodeBrickBlitz(raw[13]) as BrickBlitzProgress | undefined,
    iceBonk: decodeIceBonk(raw[14]) as IceBonkProgress | undefined,
    cosmoGulp: decodeCosmoGulp(raw[15]) as CosmoGulpProgress | undefined,
  };
}

/**
 * Encodes core progress across all 3 profiles into a compact URI-encoded JSON string
 * guaranteed to be <= 3,500 bytes by progressively trimming lower-priority fields.
 */
export function encodeCoreCookie(state: AppStorageState): string {
  const active = state.activeProfileId ? PROFILE_SHORT[state.activeProfileId] : undefined;

  for (let tier = 0; tier <= 5; tier++) {
    const payload: Record<string, unknown> = {
      v: 1,
      p: PROFILE_ORDER.map((pid) => encodeProfileTuple(state.profiles[pid], tier)),
    };
    if (active) payload.a = active;
    const encoded = encodeURIComponent(JSON.stringify(payload));
    if (encoded.length <= CORE_COOKIE_MAX_ENCODED_BYTES) {
      return encoded;
    }
  }

  // Last-resort numeric-only fallback if adversarial keys exceed budget even at tier 5.
  const minimal: Record<string, unknown> = {
    v: 1,
    p: PROFILE_ORDER.map((pid) => {
      const pr = state.profiles[pid];
      return [
        [pr.snake.highestUnlockedLevel, ''],
        [pr.roll.highestUnlockedLevel, '', pr.roll.coinBank, pr.roll.totalCoinsEarned],
        [pr.starPop.highestUnlockedLevel, ''],
        [
          pr.jellyBlocks.bestScoreFalling,
          pr.jellyBlocks.bestScorePlacement,
          pr.jellyBlocks.starsFalling,
          pr.jellyBlocks.starsPlacement,
        ],
        [pr.turbo.highestUnlockedLevel, '', pr.turbo.coinBank, pr.turbo.totalCoinsEarned],
        0,
        0,
        [pr.pixelPals.highestUnlockedLevel, ''],
        [pr.magicTrace.totalCompletions, pr.magicTrace.chestProgress],
        0,
        ['', pr.petPals.totalStarsEarned, pr.petPals.totalCareCycles],
        [pr.tankRoyale.highestUnlockedStage, '', pr.tankRoyale.pointBank, pr.tankRoyale.totalPointsEarned],
        0,
        [pr.brickBlitz.highestUnlockedSegment, '', pr.brickBlitz.bestCampaignScore],
        [pr.iceBonk.highestCupRound, ''],
        [pr.cosmoGulp.highestUnlockedLevel, '', pr.cosmoGulp.coinBank, pr.cosmoGulp.totalCoinsEarned],
      ];
    }),
  };
  if (active) minimal.a = active;
  return encodeURIComponent(JSON.stringify(minimal));
}

export function decodeCoreCookie(raw: string): Partial<AppStorageState> | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const jsonText = trimmed.startsWith('{') ? trimmed : decodeURIComponent(trimmed);
    const parsed = JSON.parse(jsonText) as { v?: unknown; a?: unknown; p?: unknown };
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1 || !Array.isArray(parsed.p)) {
      return null;
    }

    const activeProfileId =
      typeof parsed.a === 'string' && SHORT_TO_PROFILE[parsed.a]
        ? SHORT_TO_PROFILE[parsed.a]
        : null;

    const profiles: Record<ProfileId, ProfileData> = {
      dino: decodeProfileTuple('dino', parsed.p[0]) as ProfileData,
      bunny: decodeProfileTuple('bunny', parsed.p[1]) as ProfileData,
      fox: decodeProfileTuple('fox', parsed.p[2]) as ProfileData,
    };

    return {
      activeProfileId,
      profiles,
    };
  } catch {
    return null;
  }
}

export function createBrowserBackupAdapter(): StorageBackupAdapter {
  return {
    readIdbState,
    writeIdbState,
    readCookieState: () => readCookieValue(CORE_COOKIE_NAME),
    writeCookieState: (encodedValue: string) => writeCookieValue(CORE_COOKIE_NAME, encodedValue),
    requestPersistentStorage: requestPersistentStorageOnce,
  };
}
