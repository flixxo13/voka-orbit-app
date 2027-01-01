import type { Card, ClozeReview, Deck, QuizReview, Review } from './storage-local';

// Backup schema version is independent of IndexedDB schema version.
export const BACKUP_VERSION = 3;
export const MAX_BACKUP_BYTES = 32 * 1024 * 1024;
export const MAX_RECORDS = 200_000;

export interface BackupData {
  decks: Deck[];
  cards: Card[];
  reviews: Review[];
  quizReviews: QuizReview[];
  clozeReviews: ClozeReview[];
}

/** Normalized import. v1/v2 never exported Cloze reviews; missing legacy arrays are empty. */
export interface VokaOrbitBackup {
  version: 1 | 2 | 3;
  app: 'VokaOrbit';
  exportedAt: number;
  settings: Record<string, unknown> | null;
  data: BackupData;
}

export type ImportResult = { [K in keyof BackupData]: number };

export function backupCounts(data: BackupData): ImportResult {
  return { decks: data.decks.length, cards: data.cards.length, reviews: data.reviews.length,
    quizReviews: data.quizReviews.length, clozeReviews: data.clozeReviews.length };
}

function invalid(path: string, reason: string): never {
  // Paths identify fields, never echo vocabulary or other user data.
  throw new Error(`Ungültiges Backup (${path}): ${reason}.`);
}
function object(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) {
    invalid(path, 'Objekt erwartet');
  }
  return value as Record<string, unknown>;
}
function checkJson(value: unknown, path: string, depth = 0): void {
  if (depth > 32) invalid(path, 'zu tief verschachtelt');
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number' && Number.isFinite(value)) return;
  if (Array.isArray(value)) {
    for (const item of value) checkJson(item, path, depth + 1);
    return;
  }
  const row = object(value, path);
  for (const [key, item] of Object.entries(row)) {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) invalid(path, 'unzulässiges Feld');
    // IndexedDB may contain optional undefined properties; JSON omits them.
    if (item !== undefined) checkJson(item, path, depth + 1);
  }
}
function positiveId(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) invalid(path, 'positive ganzzahlige ID erwartet');
  return value;
}
function number(value: unknown, path: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) invalid(path, 'Zahl außerhalb des gültigen Bereichs');
  return value;
}
function integer(value: unknown, path: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = number(value, path, min, max);
  if (!Number.isSafeInteger(n)) invalid(path, 'Ganzzahl erwartet');
  return n;
}
function time(value: unknown, path: string): number {
  return integer(value, path, 0, 8_640_000_000_000_000);
}
function string(value: unknown, path: string): string {
  if (typeof value !== 'string') invalid(path, 'Text erwartet');
  return value;
}
function boolean(value: unknown, path: string): void {
  if (typeof value !== 'boolean') invalid(path, 'Boolean erwartet');
}
function uniqueId(row: Record<string, unknown>, path: string, seen: Set<number>): number {
  const id = positiveId(row.id, `${path}.id`);
  if (seen.has(id)) invalid(`${path}.id`, 'doppelte ID');
  seen.add(id);
  return id;
}
function rows(value: unknown, path: string): Record<string, unknown>[] {
  if (!Array.isArray(value)) invalid(path, 'Liste erwartet');
  if (value.length > MAX_RECORDS) invalid(path, 'zu viele Datensätze');
  return Array.from(value, (entry, i) => object(entry, `${path}[${i}]`));
}

export function validateBackupSettings(value: unknown): Record<string, unknown> | null {
  if (value === null) return null;
  const settings = object(value, 'settings');
  checkJson(settings, 'settings');
  if (settings.theme !== undefined && settings.theme !== 'dark' && settings.theme !== 'light') invalid('settings.theme', 'unbekanntes Theme');
  for (const key of ['dailyGoal','streak','totalCardsLearned','hintsUsedToday']) {
    if (settings[key] !== undefined) integer(settings[key], `settings.${key}`);
  }
  if (settings.xp !== undefined) number(settings.xp, 'settings.xp');
  if (settings.level !== undefined) integer(settings.level, 'settings.level', 1, 999);
  if (settings.soundEnabled !== undefined) boolean(settings.soundEnabled, 'settings.soundEnabled');
  for (const key of ['lastReviewDate','lastHintResetDate']) {
    if (settings[key] !== undefined && settings[key] !== null) {
      const date = string(settings[key], `settings.${key}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) invalid(`settings.${key}`, 'Datum YYYY-MM-DD erwartet');
    }
  }
  if (settings.profile !== undefined && settings.profile !== null) {
    const profile = object(settings.profile, 'settings.profile');
    string(profile.callsign, 'settings.profile.callsign');
    integer(profile.avatarId, 'settings.profile.avatarId', 0, 5);
    time(profile.createdAt, 'settings.profile.createdAt');
    boolean(profile.isDefault, 'settings.profile.isDefault');
  }
  return { ...settings };
}

/** Validates the complete file before any database/LocalStorage side effect. */
export function validateBackup(value: unknown): VokaOrbitBackup {
  const b = object(value, 'backup');
  if (b.app !== 'VokaOrbit' || (b.version !== 1 && b.version !== 2 && b.version !== BACKUP_VERSION)) invalid('version', 'unbekanntes Format');
  const version = b.version;
  const exportedAt = time(b.exportedAt, 'exportedAt');
  const data = object(b.data, 'data');
  const settings = validateBackupSettings(b.settings === undefined && version !== 3 ? null : b.settings);
  const deckRows = rows(data.decks, 'data.decks');
  const cardRows = rows(data.cards, 'data.cards');
  const reviewRows = rows(data.reviews, 'data.reviews');
  const quizRows = rows(data.quizReviews === undefined && version === 1 ? [] : data.quizReviews, 'data.quizReviews');
  const clozeRows = rows(data.clozeReviews === undefined && version !== 3 ? [] : data.clozeReviews, 'data.clozeReviews');
  if (deckRows.length + cardRows.length + reviewRows.length + quizRows.length + clozeRows.length > MAX_RECORDS) invalid('data', 'zu viele Datensätze');
  const deckIds = new Set<number>();
  const cardIds = new Set<number>();
  const decks = deckRows.map((row, i) => {
    const p = `data.decks[${i}]`;
    checkJson(row, p); uniqueId(row, p, deckIds);
    string(row.name, `${p}.name`); string(row.language, `${p}.language`); time(row.createdAt, `${p}.createdAt`);
    if (row.isActive !== undefined) boolean(row.isActive, `${p}.isActive`);
    // Missing isActive historically means active; preserve that behavior.
    return { ...row, isActive: row.isActive ?? true } as unknown as Deck;
  });
  const cards = cardRows.map((row, i) => {
    const p = `data.cards[${i}]`;
    checkJson(row, p); uniqueId(row, p, cardIds);
    if (!deckIds.has(positiveId(row.deckId, `${p}.deckId`))) invalid(`${p}.deckId`, 'zugehöriges Deck fehlt');
    // Empty strings can exist in historical imports; do not silently discard them.
    string(row.front, `${p}.front`); string(row.back, `${p}.back`); time(row.createdAt, `${p}.createdAt`);
    if (row.exampleFront !== undefined) string(row.exampleFront, `${p}.exampleFront`);
    if (row.exampleBack !== undefined) string(row.exampleBack, `${p}.exampleBack`);
    return { ...row } as unknown as Card;
  });
  function reviews(input: Record<string, unknown>[], table: string): Review[] {
    const ids = new Set<number>();
    return input.map((row, i) => {
      const p = `data.${table}[${i}]`;
      checkJson(row, p); uniqueId(row, p, ids);
      if (!cardIds.has(positiveId(row.cardId, `${p}.cardId`))) invalid(`${p}.cardId`, 'zugehörige Karte fehlt');
      integer(row.grade, `${p}.grade`, 1, 4); time(row.reviewedAt, `${p}.reviewedAt`); time(row.nextDueAt, `${p}.nextDueAt`);
      number(row.interval, `${p}.interval`); number(row.ease, `${p}.ease`, Number.MIN_VALUE);
      return { ...row } as unknown as Review;
    });
  }
  return { app: 'VokaOrbit', version, exportedAt, settings, data: { decks, cards, reviews: reviews(reviewRows, 'reviews'), quizReviews: reviews(quizRows, 'quizReviews'), clozeReviews: reviews(clozeRows, 'clozeReviews') } };
}

export function parseBackupText(json: string): VokaOrbitBackup {
  if (new Blob([json]).size > MAX_BACKUP_BYTES) invalid('Datei', 'größer als 32 MiB');
  let value: unknown;
  try { value = JSON.parse(json); }
  catch { throw new Error('Backup ist keine gültige JSON-Datei.'); }
  return validateBackup(value);
}
