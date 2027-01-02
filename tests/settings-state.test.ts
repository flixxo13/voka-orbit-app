import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsStore, SETTINGS_KEY, getLevelData } from '../src/core/settings-state';

function fixture(initial: string | null = null) {
  let raw = initial;
  let writes = 0;
  let readFails = false;
  let writeFails = false;
  const store = createSettingsStore({
    getItem(key) {
      assert.equal(key, SETTINGS_KEY);
      if (readFails) throw new Error('read');
      return raw;
    },
    setItem(key, value) {
      assert.equal(key, SETTINGS_KEY);
      if (writeFails) throw new Error('quota');
      writes++;
      raw = value;
    },
  });
  return { store, raw: () => raw, writes: () => writes,
    external: (value: string | null) => { raw = value; },
    failRead: (value: boolean) => { readFails = value; },
    failWrite: (value: boolean) => { writeFails = value; } };
}

test('fresh settings are read-only until first mutation; original defaults survive', () => {
  const f = fixture();
  const first = f.store.getSnapshot();
  assert.equal(first.settings.dailyGoal, 15);
  assert.equal(first.settings.xp, 0);
  assert.equal(first.settings.theme, 'dark');
  assert.equal(first.settings.soundEnabled, true);
  assert.equal(f.writes(), 0);
  f.store.refresh();
  assert.equal(f.store.getSnapshot(), first);
});

test('legacy settings and unknown fields survive, stale derived level corrected without writing', () => {
  const old = JSON.stringify({ xp: 120, level: 1, theme: 'light', future: { mode: 'x' } });
  const f = fixture(old);
  assert.equal(f.store.getSnapshot().settings.level, 2);
  assert.equal(f.raw(), old);
  assert.equal(f.store.setTheme('dark'), true);
  assert.deepEqual(JSON.parse(f.raw()!).future, { mode: 'x' });
  assert.equal(JSON.parse(f.raw()!).level, 2);
});

test('two observers see same committed XP; synchronous returns, level up and down', () => {
  const f = fixture(JSON.stringify({ xp: 119 }));
  const a: number[] = [], b: number[] = [];
  const offA = f.store.subscribe(() => a.push(f.store.getSnapshot().settings.xp));
  const offB = f.store.subscribe(() => b.push(f.store.getSnapshot().settings.xp));
  assert.equal(f.store.gainXP(1), true);
  assert.equal(f.store.getSnapshot().settings.level, 2);
  assert.equal(f.store.spendXP(3), true);
  assert.equal(f.store.getSnapshot().settings.level, 1);
  assert.equal(f.store.spendXP(118), false);
  assert.equal(f.store.gainXP(1), false);
  assert.deepEqual(a, [120,117,118]);
  assert.deepEqual(b, a);
  offA(); offB();
  f.store.gainXP(1);
  assert.equal(a.length, 3);
  assert.equal(JSON.parse(f.raw()!).xp, 119);
});

test('invalid XP amounts, overspend and zero are non-destructive', () => {
  const f = fixture(JSON.stringify({ xp: 5 }));
  for (const amount of [-1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(f.store.gainXP(amount), false);
    assert.equal(f.store.spendXP(amount), false);
  }
  assert.equal(f.store.spendXP(6), false);
  assert.equal(f.store.spendXP(0), true);
  assert.equal(f.store.gainXP(0), false);
  assert.equal(f.writes(), 0);
  assert.equal(f.store.getSnapshot().settings.xp, 5);
});

test('UTC streak bonus once daily, level up, consecutive and missed day', () => {
  const f = fixture(JSON.stringify({ xp: 115, streak: 2, lastReviewDate: '2026-03-28' }));
  assert.equal(f.store.incrementStreak(new Date('2026-03-29T23:59:59Z')), true);
  assert.equal(f.store.incrementStreak(new Date('2026-03-29T23:59:59Z')), false);
  assert.equal(f.store.getSnapshot().settings.streak, 3);
  assert.equal(f.store.getSnapshot().settings.level, 2);
  assert.equal(f.store.incrementStreak(new Date('2026-03-30T00:00:00Z')), true);
  assert.equal(f.store.getSnapshot().settings.streak, 4);
  assert.equal(f.store.incrementStreak(new Date('2026-04-02T00:00:00Z')), true);
  assert.equal(f.store.getSnapshot().settings.streak, 1);
  assert.equal(f.store.getSnapshot().settings.xp, 145);
  assert.equal(f.writes(), 3);
});

test('rapid sound, profile, card count and XP changes persist together', () => {
  const f = fixture();
  f.store.toggleSound();
  f.store.toggleSound();
  const profile = { callsign: 'Test', avatarId: 3, createdAt: 10, isDefault: false };
  f.store.setProfile(profile);
  f.store.gainXP(10);
  f.store.recordCardLearned();
  f.store.recordCardLearned();
  f.store.setTheme('light');
  const reload = fixture(f.raw());
  assert.deepEqual(reload.store.getSnapshot().settings, f.store.getSnapshot().settings);
  assert.equal(reload.store.getSnapshot().settings.soundEnabled, true);
  assert.equal(reload.store.getSnapshot().settings.totalCardsLearned, 2);
  assert.deepEqual(reload.store.getSnapshot().settings.profile, profile);
  assert.equal(reload.writes(), 0);
});

test('quota error retains last committed settings and returns failure; successful retry clears error', () => {
  const f = fixture(JSON.stringify({ xp: 120 }));
  const raw = f.raw();
  f.failWrite(true);
  assert.equal(f.store.spendXP(3), false);
  assert.equal(f.store.setTheme('light'), false);
  assert.equal(f.store.getSnapshot().settings.xp, 120);
  assert.equal(f.store.getSnapshot().settings.theme, 'dark');
  assert.ok(f.store.getSnapshot().storageError);
  assert.equal(f.raw(), raw);
  f.failWrite(false);
  assert.equal(f.store.spendXP(3), true);
  assert.equal(f.store.getSnapshot().settings.xp, 117);
  assert.equal(f.store.getSnapshot().storageError, null);
});

test('malformed persisted data is never overwritten; recover only after valid external data', () => {
  for (const raw of ['{broken', 'null', '[]', '{"xp":-10}', '{"theme":"invalid"}']) {
    const f = fixture(raw);
    assert.ok(f.store.getSnapshot().storageError);
    assert.equal(f.store.setTheme('light'), false);
    assert.equal(f.store.spendXP(0), false);
    assert.equal(f.raw(), raw);
    assert.equal(f.writes(), 0);
    f.external('{"xp":15}');
    f.store.refresh();
    assert.equal(f.store.getSnapshot().settings.xp, 15);
    assert.equal(f.store.getSnapshot().storageError, null);
    assert.equal(f.store.spendXP(2), true);
  }
});

test('already committed external state read before mutation; refresh and read failure retain state', () => {
  const f = fixture('{"xp":10}');
  f.external('{"xp":50,"theme":"light"}');
  assert.equal(f.store.spendXP(11), true);
  assert.equal(f.store.getSnapshot().settings.xp, 39);
  assert.equal(f.store.getSnapshot().settings.theme, 'light');
  f.external('{"xp":200}');
  f.store.refresh();
  assert.equal(f.store.getSnapshot().settings.xp, 200);
  assert.equal(f.writes(), 1);
  f.failRead(true);
  assert.equal(f.store.spendXP(1), false);
  assert.equal(f.store.getSnapshot().settings.xp, 200);
  assert.ok(f.store.getSnapshot().storageError);
  f.failRead(false);
  f.store.refresh();
  assert.equal(f.store.getSnapshot().storageError, null);
});

test('invalid update and XP overflow leave raw state untouched', () => {
  const f = fixture(JSON.stringify({ xp: Number.MAX_SAFE_INTEGER }));
  assert.equal(f.store.gainXP(10), false);
  assert.equal(f.store.updateSettings({ dailyGoal: -1 }), false);
  assert.equal(f.writes(), 0);
  assert.equal(f.store.getSnapshot().settings.level, getLevelData(Number.MAX_SAFE_INTEGER).level);
});
