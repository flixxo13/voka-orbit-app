import { db } from './storage-local';
import type { Review } from './storage-local';
import { BACKUP_VERSION, MAX_BACKUP_BYTES, backupCounts, parseBackupText, validateBackup, validateBackupSettings, type VokaOrbitBackup, type ImportResult } from './backup-format';

export type { VokaOrbitBackup, ImportResult } from './backup-format';
const SETTINGS_KEY = 'vokaorbit_settings_v2';
const allTables = [db.decks, db.cards, db.reviews, db.quizReviews, db.clozeReviews];

/** Complete snapshot, including all three review modes; one IndexedDB read transaction. */
export async function readBackupSnapshot(): Promise<VokaOrbitBackup> {
  return db.transaction('r', allTables, async () => {
    const [decks, cards, reviews, quizReviews, clozeReviews] = await Promise.all([
      db.decks.toArray(), db.cards.toArray(), db.reviews.toArray(), db.quizReviews.toArray(), db.clozeReviews.toArray(),
    ]);
    const raw = localStorage.getItem(SETTINGS_KEY);
    let settings: Record<string, unknown> | null = null;
    if (raw !== null) {
      try { settings = validateBackupSettings(JSON.parse(raw)); }
      catch { throw new Error('Lokale Einstellungen sind ungültig. Es wurde kein unvollständiges Backup erstellt.'); }
    }
    // Reject damaged relationships rather than export a file that cannot be restored.
    return validateBackup({ version: BACKUP_VERSION, app: 'VokaOrbit', exportedAt: Date.now(), settings, data: { decks, cards, reviews, quizReviews, clozeReviews } });
  });
}

export async function exportBackup(): Promise<void> {
  const backup = await readBackupSnapshot();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  if (blob.size > MAX_BACKUP_BYTES) throw new Error('Backup überschreitet das aktuelle Limit von 32 MiB. Es wurden keine Daten geändert.');
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = `vokaorbit-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

export async function parseBackupFile(file: File): Promise<VokaOrbitBackup> {
  if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup ist größer als 32 MiB.');
  let text: string;
  try { text = await file.text(); }
  catch { throw new Error('Datei konnte nicht gelesen werden.'); }
  return parseBackupText(text);
}

/** Replace all five tables. Legacy backups have no Cloze records: confirm in UI before invoking. */
export async function restoreBackup(input: VokaOrbitBackup): Promise<ImportResult> {
  const backup = validateBackup(input);
  const { data } = backup;
  // LocalStorage is a separate storage engine. Read/prepare before destructive writes.
  const oldSettings = backup.settings === null ? null : localStorage.getItem(SETTINGS_KEY);
  let nextSettings: string | null = null;
  if (backup.settings !== null) {
    let currentTheme: 'dark' | 'light' | undefined;
    try {
      const current = oldSettings === null ? null : JSON.parse(oldSettings);
      if (current?.theme === 'dark' || current?.theme === 'light') currentTheme = current.theme;
    } catch { /* The valid backup can replace corrupt local settings. */ }
    nextSettings = JSON.stringify({ ...backup.settings, theme: currentTheme ?? backup.settings.theme ?? 'dark' });
  }
  let settingsWritten = false;
  try {
    await db.transaction('rw', allTables, async () => {
      // Children first, then parents. All changes are in one IndexedDB transaction.
      await Promise.all([db.reviews.clear(), db.quizReviews.clear(), db.clozeReviews.clear()]);
      await db.cards.clear();
      await db.decks.clear();
      await db.decks.bulkAdd(data.decks);
      await db.cards.bulkAdd(data.cards);
      await db.reviews.bulkAdd(data.reviews);
      await db.quizReviews.bulkAdd(data.quizReviews);
      await db.clozeReviews.bulkAdd(data.clozeReviews);
      // A synchronous storage failure aborts IndexedDB; if commit fails after this write,
      // restore the previous raw settings in the catch block. Not crash-atomic across engines.
      if (nextSettings !== null) {
        localStorage.setItem(SETTINGS_KEY, nextSettings);
        settingsWritten = true;
      }
    });
  } catch (error) {
    if (settingsWritten) {
      try {
        if (oldSettings === null) localStorage.removeItem(SETTINGS_KEY);
        else localStorage.setItem(SETTINGS_KEY, oldSettings);
      } catch { throw new Error('Wiederherstellung fehlgeschlagen; Einstellungen konnten nicht zurückgesetzt werden. App bitte nicht weiter verändern und Sicherung behalten.'); }
    }
    throw error;
  }
  return backupCounts(data);
}

/** Append import with a complete transaction and strict ID mapping. Deduplication is a separate planned step. */
export async function mergeBackup(input: VokaOrbitBackup): Promise<ImportResult> {
  const { data } = validateBackup(input);
  return db.transaction('rw', allTables, async () => {
    const deckIdMap = new Map<number, number>();
    const cardIdMap = new Map<number, number>();
    for (const deck of data.decks) {
      const { id, ...deckData } = deck;
      deckIdMap.set(id!, await db.decks.add(deckData) as number);
    }
    for (const card of data.cards) {
      const { id, deckId, ...cardData } = card;
      const mappedDeckId = deckIdMap.get(deckId);
      if (mappedDeckId === undefined) throw new Error('Backup-Deck konnte nicht zugeordnet werden.');
      cardIdMap.set(id!, await db.cards.add({ ...cardData, deckId: mappedDeckId }) as number);
    }
    function remap(records: Review[]): Review[] {
      return records.map(({ id: _id, cardId, ...review }) => {
        const mappedCardId = cardIdMap.get(cardId);
        if (mappedCardId === undefined) throw new Error('Backup-Karte konnte nicht zugeordnet werden.');
        return { ...review, cardId: mappedCardId };
      });
    }
    await db.reviews.bulkAdd(remap(data.reviews));
    await db.quizReviews.bulkAdd(remap(data.quizReviews));
    await db.clozeReviews.bulkAdd(remap(data.clozeReviews));
    return backupCounts(data);
  });
}
