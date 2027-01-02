import { failedReward, type ReviewReward } from './review-attempt';
import { validateBackupSettings } from './backup-format';

/* ============================================================
   TYPES
   ============================================================ */
export interface XPGain {
  amount: number;
  reason: string;
}

export interface UserProfile {
  callsign: string;   // z.B. "Felix", "Orbit-247"
  avatarId: number;   // 0–5 (6 Preset-Avatare)
  createdAt: number;
  isDefault: boolean; // true = wurde weggeklickt
}

export interface Settings {
  theme: 'dark' | 'light';
  dailyGoal: number;
  streak: number;
  lastReviewDate: string | null;
  xp: number;
  level: number;
  totalCardsLearned: number;
  hintsUsedToday: number;
  lastHintResetDate: string | null;
  profile: UserProfile | null;
  soundEnabled: boolean;
}

/* ============================================================
   XP CONSTANTS
   ============================================================ */
export const XP_REWARDS = {
  CARD_CORRECT: 10,
  CARD_NO_HINT: 20,       // Bonus for no hints used
  CARD_EASY: 5,           // Extra for "Leicht"
  EARLY_SOLVE: 15,        // Bonus for solving with < 3 hints (deprecated)
  DAILY_STREAK_BONUS: 10,
  CARD_AGAIN: 0,
  HINT_CORRECT_LETTER: 1, // Reward per correct letter
  HINT_STREAK_BONUS: 1,   // Extra bonus starting from 2nd consecutive correct
  HINT_COMPLETION_BONUS: 1, // Bonus for fully completing the hint
} as const;

export const XP_COSTS = {
  HINT_ENTRY: 3,          // Cost to enter hint mode
  HINT_LETTER: 3,         // (deprecated)
  HINT_WRONG_LETTER: 1,   // Cost per wrong guess
  HINT_ESCALATION: 2,     // Escalated cost for 3+ consecutive wrong guesses
  HINT_EXAMPLE_SENTENCE: 2, // Cost to reveal the example sentence
  HINT_FULL_REVEAL: 15,   // (deprecated)
} as const;

export function getRevealCost(remainingLetters: number): number {
  return Math.max(5, remainingLetters);
}

/** XP needed to reach a given level (simple formula: level * 120) */
export function xpForLevel(level: number): number {
  return level * 120;
}

/** Total XP accumulated to reach the START of a level */
export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 1; i < level; i++) total += xpForLevel(i);
  return total;
}

/** Get current level data from raw total XP */
export function getLevelData(totalXp: number) {
  const safeXp = Math.max(0, totalXp);
  let level = 1;
  let accumulated = 0;
  while (true) {
    const needed = xpForLevel(level);
    if (accumulated + needed > safeXp) {
      return {
        level,
        xpIntoLevel: safeXp - accumulated,
        xpNeededForLevel: needed,
        progressPercent: Math.floor(((safeXp - accumulated) / needed) * 100),
      };
    }
    accumulated += needed;
    level++;
    if (level > 999) break;
  }
  return { level: 999, xpIntoLevel: 0, xpNeededForLevel: 1, progressPercent: 100 };
}

/* ============================================================
   DEFAULT STATE
   ============================================================ */
const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  dailyGoal: 15,
  streak: 0,
  lastReviewDate: null,
  xp: 0,
  level: 1,
  totalCardsLearned: 0,
  hintsUsedToday: 0,
  lastHintResetDate: null,
  profile: null,
  soundEnabled: true,
};

export const SETTINGS_KEY = 'vokaorbit_settings_v2';

type StorageAdapter = Pick<Storage, 'getItem' | 'setItem'>;
type Snapshot = { settings: Settings; storageError: string | null };

function checkedSettings(value: unknown): Settings {
  const validated = validateBackupSettings(value);
  if (!validated) throw new Error('Settings object required');
  const defined = Object.fromEntries(Object.entries(validated).filter(([, value]) => value !== undefined));
  const settings = { ...DEFAULT_SETTINGS, ...defined } as Settings;
  return { ...settings, level: getLevelData(settings.xp).level };
}

function parseSettings(raw: string | null): Settings {
  return raw === null ? { ...DEFAULT_SETTINGS } : checkedSettings(JSON.parse(raw));
}

const READ_ERROR = 'Lokale Einstellungen konnten nicht gelesen werden. Änderungen werden erst nach erfolgreichem Lesen gespeichert.';
const WRITE_ERROR = 'Lokale Einstellungen konnten nicht gespeichert werden. Die letzte gespeicherte Einstellung bleibt erhalten.';

function validAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount >= 0 && amount <= Number.MAX_SAFE_INTEGER;
}

/** One synchronous, persistence-first state owner per document. No writes on boot.
 * Storage failures never publish optimistic progress or overwrite unreadable data.
 * Reading before each write detects already committed changes from other tabs,
 * but is not a cross-tab lock or an IndexedDB transaction. */
export function createSettingsStore(storage: StorageAdapter) {
  let snapshot: Snapshot = { settings: { ...DEFAULT_SETTINGS }, storageError: null };
  let lastRaw: string | null | undefined;
  const listeners = new Set<() => void>();

  function publish(settings: Settings, storageError: string | null) {
    if (snapshot.settings === settings && snapshot.storageError === storageError) return;
    snapshot = { settings, storageError };
    for (const listener of listeners) listener();
  }

  function read() {
    const raw = storage.getItem(SETTINGS_KEY);
    if (raw === lastRaw) return snapshot.settings;
    const settings = parseSettings(raw);
    lastRaw = raw;
    return settings;
  }

  function refresh() {
    try { publish(read(), null); }
    catch { publish(snapshot.settings, READ_ERROR); }
  }

  function transact<T>(operation: (prev: Settings) => { next: Settings; result: T }, fallback: T): T {
    let prev: Settings;
    try { prev = read(); }
    catch { publish(snapshot.settings, READ_ERROR); return fallback; }
    let committed: Settings;
    let result: T;
    try {
      const change = operation(prev);
      result = change.result;
      if (change.next === prev) {
        publish(prev, snapshot.storageError === READ_ERROR ? null : snapshot.storageError);
        return result;
      }
      // Ignore stale but valid stored level; derive it for every XP operation.
      const next = checkedSettings(change.next);
      const raw = JSON.stringify(next);
      // Validate the actual serialized shape, including legacy optional fields.
      committed = parseSettings(raw);
      storage.setItem(SETTINGS_KEY, raw);
      lastRaw = raw;
    } catch {
      publish(prev, WRITE_ERROR);
      return fallback;
    }
    publish(committed, null);
    return result;
  }

  const updateSettings = (patch: Partial<Settings>) =>
    transact(prev => ({ next: { ...prev, ...Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) }, result: true }), false);

  refresh();
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    refresh,
    updateSettings,
    setTheme: (theme: Settings['theme']) => updateSettings({ theme }),
    setProfile: (profile: UserProfile) => updateSettings({ profile }),
    toggleSound: () => transact(prev => ({ next: { ...prev, soundEnabled: !prev.soundEnabled }, result: true }), false),
    /** Actual booking success, unlike gainXP which reports level-up. */
    creditXP(amount: number): boolean {
      if (!validAmount(amount) || amount === 0) return false;
      return transact(prev => ({next: {...prev, xp: prev.xp + amount}, result: true}), false);
    },
    gainXP(amount: number): boolean {
      if (!validAmount(amount) || amount === 0) return false;
      return transact(prev => {
        const xp = prev.xp + amount;
        return { next: { ...prev, xp }, result: getLevelData(xp).level > prev.level };
      }, false);
    },
    /** Book the existing signed review reward and positive-grade daily bonus together.
     * Insufficient XP preserves the historical no-debit rule; report zero instead. */
    bookReviewXP(delta: number, now = new Date()): ReviewReward {
      if (!Number.isSafeInteger(delta)) return failedReward();
      return transact<ReviewReward>(prev => {
        const xpDelta = delta < 0 && prev.xp < -delta ? 0 : delta;
        const today = now.toISOString().slice(0, 10);
        const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
        const newDay = delta > 0 && prev.lastReviewDate !== today;
        const streakBonus = newDay ? XP_REWARDS.DAILY_STREAK_BONUS : 0;
        const next = newDay ? {
          ...prev, lastReviewDate: today, streak: prev.lastReviewDate === yesterday ? prev.streak + 1 : 1,
          xp: prev.xp + xpDelta + streakBonus,
        } : xpDelta !== 0 ? { ...prev, xp: prev.xp + xpDelta } : prev;
        return { next, result: { ok: true, xpDelta, streakBonus } };
      }, failedReward());
    },
    spendXP(amount: number): boolean {
      if (!validAmount(amount)) return false;
      return transact(prev => {
        if (prev.xp < amount) return { next: prev, result: false };
        return { next: amount === 0 ? prev : { ...prev, xp: prev.xp - amount }, result: true };
      }, false);
    },
    canAffordHint: (lettersToReveal = 1) =>
      snapshot.storageError === null && validAmount(lettersToReveal) &&
      snapshot.settings.xp >= XP_COSTS.HINT_LETTER * lettersToReveal,
    incrementStreak(now = new Date()) {
      // Preserve historical UTC dates; use UTC for yesterday too (DST-safe).
      const today = now.toISOString().slice(0, 10);
      const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
      return transact(prev => {
        if (prev.lastReviewDate === today) return { next: prev, result: false };
        return { next: { ...prev, lastReviewDate: today,
          streak: prev.lastReviewDate === yesterday ? prev.streak + 1 : 1,
          xp: prev.xp + XP_REWARDS.DAILY_STREAK_BONUS }, result: true };
      }, false);
    },
    recordCardLearned: () => transact(prev => ({
      next: { ...prev, totalCardsLearned: prev.totalCardsLearned + 1 }, result: true,
    }), false),
  };
}
