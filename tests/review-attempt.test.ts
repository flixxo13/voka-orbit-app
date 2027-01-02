import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createReviewAttempt, cardGradeXP } from '../src/core/review-attempt';
import { createSettingsStore } from '../src/core/settings-state';

const booking = { ok: true, xpDelta: 1, streakBonus: 0 };

test('save starts immediately; reward and feedback wait for actual completion; double tap blocked', async () => {
  const attempt = createReviewAttempt();
  const events: string[] = [];
  let resolve!: (value: string) => void;
  const save = () => { events.push('save started'); return new Promise<string>(r => { resolve = r; }); };
  const reward = () => { events.push('reward'); return booking; };
  const pending = attempt.submit(save, reward);
  assert.deepEqual(events, ['save started']);
  assert.equal(await attempt.submit(save, reward), null);
  assert.equal(attempt.advance(() => events.push('advanced')), false);
  resolve('saved');
  assert.deepEqual(await pending, { saved: 'saved', booking });
  assert.deepEqual(events, ['save started','reward']);
  assert.equal(await attempt.submit(save, reward), null);
  assert.equal(attempt.advance(() => events.push('advanced')), true);
  assert.equal(attempt.advance(() => events.push('advanced again')), false);
  assert.equal(attempt.isBusy(), true);
  attempt.reset();
  assert.equal(attempt.isBusy(), false);
  assert.deepEqual(events, ['save started','reward','advanced']);
});

test('failed save never rewards or advances and allows retry', async () => {
  const attempt = createReviewAttempt();
  let rewards = 0;
  const reward = () => { rewards++; return booking; };
  await assert.rejects(attempt.submit(async () => { throw Error('DB'); }, reward), /DB/);
  assert.equal(rewards, 0);
  assert.equal(attempt.advance(() => assert.fail()), false);
  assert.equal(attempt.isBusy(), false);
  assert.ok(await attempt.submit(async () => true, reward));
  assert.equal(rewards, 1);
});

test('reward failure after committed review is not a failed save or retryable duplicate', async () => {
  const attempt = createReviewAttempt();
  let writes = 0;
  const save = async () => ++writes;
  const result = await attempt.submit(save, () => { throw Error('settings'); });
  assert.deepEqual(result, { saved: 1, booking: { ok: false, xpDelta: 0, streakBonus: 0 } });
  assert.equal(await attempt.submit(save, () => booking), null);
  assert.equal(writes, 1);
  assert.equal(attempt.advance(() => {}), true);
});

test('existing grade values unchanged; review plus streak one settings write', () => {
  assert.deepEqual([1,2,3,4].map(g => cardGradeXP(g as 1|2|3|4)), [-2,-1,1,2]);
  let raw = '{"xp":115}';
  let writes = 0;
  const store = createSettingsStore({ getItem: () => raw, setItem: (_, value) => { raw = value; writes++; } });
  const date = new Date('2027-01-02T10:00:00Z');
  assert.deepEqual(store.bookReviewXP(1,date), {ok:true,xpDelta:1,streakBonus:10});
  assert.equal(store.getSnapshot().settings.xp,126);
  assert.equal(store.getSnapshot().settings.level,2);
  assert.equal(writes,1);
  assert.deepEqual(store.bookReviewXP(2,date), {ok:true,xpDelta:2,streakBonus:0});
  assert.equal(store.getSnapshot().settings.xp,128);
  assert.equal(writes,2);
});

test('insufficient balance and quota failure never report fictitious XP', () => {
  let raw = '{"xp":1}';let writes=0; let fail = false;
  const store = createSettingsStore({getItem:()=>raw,setItem:(_,value)=>{if(fail)throw Error('quota');raw=value;writes++;}});
  assert.deepEqual(store.bookReviewXP(-2), {ok:true,xpDelta:0,streakBonus:0});
  assert.equal(writes,0);
  assert.deepEqual(store.bookReviewXP(-1), {ok:true,xpDelta:-1,streakBonus:0});
  assert.equal(store.getSnapshot().settings.xp,0);
  fail=true;
  assert.deepEqual(store.bookReviewXP(2), {ok:false,xpDelta:0,streakBonus:0});
  assert.equal(store.getSnapshot().settings.xp,0);
  assert.equal(store.getSnapshot().settings.streak,0);
  assert.equal(writes,1);
  assert.ok(store.getSnapshot().storageError);
});
