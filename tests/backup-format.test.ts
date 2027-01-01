import test from 'node:test';
import assert from 'node:assert/strict';
import { backupCounts, parseBackupText, validateBackup, MAX_BACKUP_BYTES } from '../src/core/backup-format';

const fixture = () => ({
  app: 'VokaOrbit', version: 3, exportedAt: 1700000000000,
  settings: { theme: 'dark', xp: 120, level: 2, profile: null, soundEnabled: true },
  data: { decks: [{ id: 1, name: 'Test', language: 'en', createdAt: 1, isActive: false }],
    cards: [{ id: 2, deckId: 1, front: 'hello', back: '', createdAt: 1, exampleFront: 'Hello!', extra: 'preserve' }],
    ...Object.fromEntries(['reviews','quizReviews','clozeReviews'].map(t => [t, [{ id: 3, cardId: 2, grade: 4, reviewedAt: 1, nextDueAt: 86400001, interval: 1.5, ease: 2.5 }]]))
  },
});

test('v3 roundtrip preserves all five tables, settings, optional/unknown fields', () => {
  const b = fixture();
  const parsed = parseBackupText(JSON.stringify(b));
  assert.deepEqual(parsed, b);
  assert.deepEqual(backupCounts(parsed.data), { decks: 1, cards: 1, reviews: 1, quizReviews: 1, clozeReviews: 1 });
});
test('historical v1 defaults missing settings/quiz/cloze/active', () => {
  const b = fixture() as any;
  b.version = 1; delete b.settings; delete b.data.quizReviews; delete b.data.clozeReviews; delete b.data.decks[0].isActive;
  const parsed = validateBackup(b);
  assert.equal(parsed.settings, null);
  assert.deepEqual(parsed.data.quizReviews, []);
  assert.deepEqual(parsed.data.clozeReviews, []);
  assert.equal(parsed.data.decks[0].isActive, true);
});
test('historical v2 preserves quiz; missing cloze only normalized', () => {
  const b = fixture() as any; b.version = 2; delete b.data.clozeReviews;
  const parsed = validateBackup(b);
  assert.equal(parsed.data.quizReviews.length, 1); assert.deepEqual(parsed.data.clozeReviews, []);
});
const cases: [string, (b: any) => void, RegExp][] = [
  ['foreign app', b => b.app='other', /Format/],
  ['unsupported version', b => b.version=4, /Format/],
  ['missing v3 settings', b => delete b.settings, /settings/],
  ['missing v3 cloze', b => delete b.data.clozeReviews, /clozeReviews/],
  ['missing v2 quiz', b => {b.version=2; delete b.data.quizReviews;}, /quizReviews/],
  ['duplicate deck', b => b.data.decks.push(b.data.decks[0]), /doppelte ID/],
  ['duplicate card', b => b.data.cards.push(b.data.cards[0]), /doppelte ID/],
  ['duplicate review', b => b.data.clozeReviews.push(b.data.clozeReviews[0]), /doppelte ID/],
  ['orphan card', b => b.data.cards[0].deckId=999, /Deck fehlt/],
  ...['reviews','quizReviews','clozeReviews'].map(t => [`orphan ${t}`, (b:any) => b.data[t][0].cardId=999, /Karte fehlt/] as [string,(b:any)=>void,RegExp]),
  ['invalid grade', b => b.data.reviews[0].grade=5, /grade/],
  ['invalid timestamp', b => b.data.cards[0].createdAt=-1, /createdAt/],
  ['nonfinite number', b => b.data.reviews[0].ease=Infinity, /Ungültiges Backup/],
  ['bad theme', b => b.settings.theme='blue', /theme/],
  ['bad date', b => b.settings.lastReviewDate='2026-02-31', /lastReviewDate/],
  ['bad profile', b => b.settings.profile={callsign:'Test',avatarId:6,createdAt:1,isDefault:false}, /avatarId/],
  ['bad XP', b => b.settings.xp=-5, /xp/],
  ['sparse rows', b => b.data.cards=Array(1), /Objekt erwartet/],
];
for (const [name, mutate, pattern] of cases) test(name, () => { const b=fixture(); mutate(b); assert.throws(()=>validateBackup(b), pattern); });
test('unsafe JSON field rejected', () => {
  const b=fixture(); const json=JSON.stringify(b).replace('"extra":"preserve"','"__proto__":{"polluted":true}');
  assert.throws(()=>parseBackupText(json), /unzulässiges Feld/);
});
test('invalid JSON and size limit', () => {
  assert.throws(()=>parseBackupText('{'), /JSON/);
  assert.throws(()=>parseBackupText(' '.repeat(MAX_BACKUP_BYTES+1)), /32 MiB/);
});
test('multiple review records for same card, with distinct IDs, allowed', () => {
  const b=fixture() as any; b.data.reviews.push({...b.data.reviews[0],id:4});
  assert.equal(validateBackup(b).data.reviews.length, 2);
});
