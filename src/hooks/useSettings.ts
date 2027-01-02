import { useEffect, useSyncExternalStore } from 'react';
import { createSettingsStore, getLevelData, SETTINGS_KEY } from '../core/settings-state';

export { XP_REWARDS, XP_COSTS, getRevealCost, xpForLevel, totalXpForLevel, getLevelData } from '../core/settings-state';
export type { XPGain, UserProfile } from '../core/settings-state';

const store = createSettingsStore({
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
});

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === SETTINGS_KEY || event.key === null) store.refresh();
  });
}

let persistenceRequested = false;

export function useSettings() {
  const { settings, storageError } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => {
    if (persistenceRequested) return;
    persistenceRequested = true;
    if (navigator.storage?.persist) {
      void navigator.storage.persist().then(granted => {
        if (!granted) console.warn('[VokaOrbit] Persistent storage not granted');
      }).catch(() => console.warn('[VokaOrbit] Persistent storage unavailable'));
    }
  }, []);

  return {
    ...store,
    settings,
    storageError,
    hasProfile: settings.profile !== null,
    levelData: getLevelData(settings.xp),
  };
}
