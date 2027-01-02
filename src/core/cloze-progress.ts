export type ClozeRow = { input: string; hadError: boolean; status: 'typing' | 'saving' | 'saved' | 'failed'; error: string | null };
type Save = (grade: 2 | 4) => Promise<void>;

/** Each correctly completed row is its own durable review. The round timer
 * is only a presentation transition, never a persistence trigger. */
export function createClozeRound(size: number) {
  let rows: ClozeRow[] = Array.from({length: size}, () => ({input: '', hadError: false, status: 'typing', error: null}));
  const replace = (index: number, row: ClozeRow) => { rows = rows.map((r,i) => i === index ? row : r); };
  async function commit(index: number, save: Save) {
    const row = rows[index];
    replace(index, {...row, status: 'saving', error: null});
    try {
      await save(row.hadError ? 2 : 4);
      replace(index, {...row, status: 'saved', error: null});
    } catch (error) {
      replace(index, {...row, status: 'failed', error: error instanceof Error ? error.message : 'Bewertung nicht gespeichert.'});
    }
  }
  return {
    snapshot: () => rows,
    complete: () => rows.length > 0 && rows.every(r => r.status === 'saved'),
    type(index: number, value: string, target: string, save: Save) {
      const row = rows[index];
      if (!row || row.status !== 'typing') return;
      // Preserve current input policy; broader Unicode/phrase support is planned separately.
      const input = value.replace(/[^a-zA-ZäöüßÄÖÜ\-']/g, '');
      const hadError = row.hadError || (input.length > 0 && input.toLowerCase() !== target.substring(0,input.length).toLowerCase());
      replace(index, {...row, input, hadError});
      if (target.length && input.toLowerCase() === target.toLowerCase()) return commit(index,save);
    },
    retry(index: number, save: Save) {
      if (rows[index]?.status !== 'failed') return;
      return commit(index,save);
    },
  };
}
