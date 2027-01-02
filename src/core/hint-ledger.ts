/** Ephemeral per-hint accounting, only successful storage operations count. */
export function createHintLedger() {
  let phase: 'idle' | 'open' | 'closed' = 'idle';
  let delta = 0;
  return {
    start(cost: number, pay: () => boolean) {
      if (phase !== 'idle' || !pay()) return false;
      phase = 'open';
      delta -= cost;
      return true;
    },
    book(amount: number, persist: () => boolean) {
      if (phase !== 'open' || !persist()) return false;
      delta += amount;
      return true;
    },
    finish() {
      if (phase !== 'open') return null;
      phase = 'closed';
      return delta;
    },
    isOpen: () => phase === 'open',
  };
}
