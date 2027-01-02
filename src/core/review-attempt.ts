/** A committed review and its XP booking are separate results, not a cross-storage transaction. */
export type ReviewReward = { ok: boolean; xpDelta: number; streakBonus: number };
export const failedReward = (): ReviewReward => ({ ok: false, xpDelta: 0, streakBonus: 0 });

/** One attempt per displayed card. Hold the lock through feedback, then consume
 * the advance exactly once. Releasing it is a UI transition, never a write. */
export function createReviewAttempt() {
  let phase: 'idle' | 'saving' | 'committed' | 'advancing' = 'idle';
  return {
    isBusy: () => phase !== 'idle',
    async submit<T>(save: () => Promise<T>, reward: () => ReviewReward) {
      if (phase !== 'idle') return null;
      phase = 'saving';
      let saved: T;
      try { saved = await save(); }
      catch (error) { phase = 'idle'; throw error; }
      // A settings failure must never masquerade as a failed review.
      let booking: ReviewReward;
      try { booking = reward(); }
      catch { booking = failedReward(); }
      phase = 'committed';
      return { saved, booking };
    },
    advance(next: () => void) {
      if (phase !== 'committed') return false;
      phase = 'advancing';
      next();
      return true;
    },
    reset() {
      if (phase === 'advancing') phase = 'idle';
    },
  };
}

export const cardGradeXP = (grade: 1 | 2 | 3 | 4) => ([-2, -1, 1, 2] as const)[grade - 1];
