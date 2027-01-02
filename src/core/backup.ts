import { SETTINGS_KEY } from './settings-state';
import { db } from './storage-local';
import type { Review } from './storage-local';
import { planBackupMerge, type MergeResult } from './backup-merge';
import { BACKUP_VERSION, MAX_BACKUP_BYTES, MAX_RECORDS, backupCounts, parseBackupText, validateBackup, validateBackupSettings, type VokaOrbitBackup, type ImportResult } from './backup-format';

export type { VokaOrbitBackup, ImportResult } from './backup-format';
export type { MergeResult } from './backup-merge';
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

/** Non-destructive, transactional merge; compute identities inside the write transaction. */
export async function mergeBackup(input: VokaOrbitBackup): Promise<MergeResult> {
  const { data } = validateBackup(input);
  return db.transaction('rw', allTables, async () => {
    const [decks, cards, reviews, quizReviews, clozeReviews] = await Promise.all([
      db.decks.toArray(), db.cards.toArray(), db.reviews.toArray(), db.quizReviews.toArray(), db.clozeReviews.toArray(),
    ]);
    // Do not guess links in a damaged local database or silently discard data.
    let local;
    try {
      local = validateBackup({version: BACKUP_VERSION, app: 'VokaOrbit', exportedAt: Date.now(), settings: null,
        data: {decks, cards, reviews, quizReviews, clozeReviews}}).data;
    } catch (error) {
      throw new Error('Lokale Daten sind nicht konsistent. Zusammenführen wurde ohne Änderung abgebrochen. ' +
        (error instanceof Error ? error.message : ''));
    }
    const {insert, existingCards, result} = planBackupMerge(local, data);
    const total = Object.values(backupCounts(local)).reduce((sum,n)=>sum+n,0) +
      Object.values(result.added).reduce((sum,n)=>sum+n,0);
    if (total > MAX_RECORDS) throw new Error('Das zusammengeführte Backup hätte mehr als 200.000 Datensätze. Es wurde nichts geändert.');
    const deckIdMap = new Map<number, number>();
    const cardIdMap = new Map(existingCards);
    // Bulk writes limit per-row async overhead on mobile; key order matches input.
    if (insert.decks.length) {
      const keys = await db.decks.bulkAdd(insert.decks.map(({id: _id,...row})=>row), {allKeys: true});
      insert.decks.forEach((deck,i)=>deckIdMap.set(deck.id!, Number(keys[i])));
    }
    if (insert.cards.length) {
      const keys = await db.cards.bulkAdd(insert.cards.map(({id: _id,deckId,...row})=>{
        const mapped = deckIdMap.get(deckId);
        if (mapped === undefined) throw new Error('Backup-Deck konnte nicht zugeordnet werden.');
        return {...row, deckId: mapped};
      }), {allKeys: true});
      insert.cards.forEach((card,i)=>cardIdMap.set(card.id!, Number(keys[i])));
    }
    const remap = (records: Review[]): Review[] => records.map(({id: _id,cardId,...row})=>{
      const mapped = cardIdMap.get(cardId);
      if (mapped === undefined) throw new Error('Backup-Karte konnte nicht zugeordnet werden.');
      return {...row, cardId: mapped};
    });
    if (insert.reviews.length) await db.reviews.bulkAdd(remap(insert.reviews));
    if (insert.quizReviews.length) await db.quizReviews.bulkAdd(remap(insert.quizReviews));
    if (insert.clozeReviews.length) await db.clozeReviews.bulkAdd(remap(insert.clozeReviews));
    return result;
  });
}
