import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLearningStatsInput, summarizeLearningStats, dailyGoalProgress, utcDayStart } from '../src/core/learning-stats';
import type { Deck, Review } from '../src/core/storage-local';
const now=Date.parse('2027-01-02T12:00:00Z');
const start=utcDayStart(now);
const decks:Deck[]=[{id:1,name:'Aktiv',language:'EN',createdAt:0,isActive:true},{id:2,name:'Inaktiv',language:'EN',createdAt:0,isActive:false}];
const row=(cardId:number,grade:number,reviewedAt:number,nextDueAt:number,interval=grade===1?0:4,id=cardId):Review=>({id,cardId,grade,reviewedAt,nextDueAt,interval,ease:2.5});
test('new cards are open, not learned; inactive deck remains visible but excluded from global classic totals',()=>{
  const col=createLearningStatsInput(decks,[{id:1,deckId:1},{id:2,deckId:1},{id:3,deckId:2},{id:4,deckId:99}],start);
  col.addReview(row(2,3,now-1000,now+1000),'classic');
  col.addReview(row(3,3,now-1000,now+1000),'classic');
  col.addReview(row(4,4,now-1000,now+1000),'classic');
  const r=summarizeLearningStats(col.finish(),now);
  assert.equal(r.global.totalCards,2);assert.equal(r.global.newCards,1);
  assert.equal(r.global.totalDue,1);assert.equal(r.global.review,1);assert.equal(r.global.progressPercent,50);
  assert.equal(r.byDeck.get(2)!.review,1);assert.equal(r.todayReviewed,2);
});
test('latest review controls stage, due, and average; forgotten card returns to learning even with old future row',()=>{
  const col=createLearningStatsInput(decks,[{id:1,deckId:1},{id:2,deckId:1}],start);
  col.addReview(row(1,1,now,now,0,9),'classic');
  col.addReview(row(1,4,now-1000,now+100000,4,99),'classic');
  col.addReview(row(2,1,now-10000,now-10000,0,4),'classic');
  col.addReview(row(2,3,now-10000,now+50000,2,5),'classic');
  const {global}=summarizeLearningStats(col.finish(),now);
  assert.equal(global.learning,1);assert.equal(global.review,1);
  assert.equal(global.dueNow,1);assert.equal(global.totalReviewed,2);
  assert.equal(global.avgGrade,2);assert.equal(global.progressPercent,50);
});
test('20/7/13 example: one card across modes/retries counts once, incorrect review counts as activity',()=>{
  const cards=Array.from({length:20},(_,i)=>({id:i+1,deckId:1}));
  const col=createLearningStatsInput(decks,cards,start);
  for(let id=1;id<=7;id++){
    col.addReview(row(id,1,now-1000,now),'classic');
    col.addReview(row(id,4,now,now+1000),'quiz');
    col.addReview(row(id,2,now,now+1000),'cloze');
  }
  const r=summarizeLearningStats(col.finish(),now);
  assert.equal(r.todayReviewed,7);
  assert.deepEqual(dailyGoalProgress(r.todayReviewed!,20),{remaining:13,percent:35,reached:false,enabled:true});
  assert.equal(r.global.totalDue,20);
});
test('day boundaries, future timestamps and expired snapshots; no fabricated activity on day rollover',()=>{
  const col=createLearningStatsInput(decks,[{id:1,deckId:1},{id:2,deckId:1},{id:3,deckId:1},{id:4,deckId:1}],start);
  col.addReview(row(1,4,start-1,now+1000),'classic');
  col.addReview(row(2,2,start,now+1000),'quiz');
  col.addReview(row(3,4,now+1000,now+2000),'cloze');
  col.addReview(row(4,4,start+86400000,now+2000),'quiz');
  assert.equal(summarizeLearningStats(col.finish(),now).todayReviewed,1);
  assert.equal(summarizeLearningStats(col.finish(),now+1000).todayReviewed,2);
  assert.equal(summarizeLearningStats(col.finish(),start+86400000).todayReviewed,null);
  assert.equal(summarizeLearningStats(createLearningStatsInput(decks,[],start+86400000).finish(),start+86400000).todayReviewed,0);
});
test('clock advances due without reloading; goal disabled and exceeded; empty database neutral',()=>{
  const col=createLearningStatsInput(decks,[{id:1,deckId:1}],start);
  col.addReview(row(1,4,now-1000,now+1000),'classic');
  const input=col.finish();
  assert.equal(summarizeLearningStats(input,now).global.dueNow,0);
  assert.equal(summarizeLearningStats(input,now+1000).global.dueNow,1);
  assert.deepEqual(dailyGoalProgress(22,20),{remaining:0,percent:100,reached:true,enabled:true});
  assert.equal(dailyGoalProgress(3,0).enabled,false);
  const empty=summarizeLearningStats(createLearningStatsInput([],[],start).finish(),now);
  assert.equal(empty.global.totalDue,0);assert.equal(empty.global.avgGrade,0);assert.equal(empty.global.progressPercent,0);
});
test('rebuilding from saved rows after toggle/deletion keeps only extant cards and counts inactive activity',()=>{
  const reviews=[row(1,3,now,now+100),row(2,4,now,now+100)];
  const build=(ds:Deck[],ids:number[])=>{
    const col=createLearningStatsInput(ds,ids.map(id=>({id,deckId:id})),start);
    reviews.forEach(r=>col.addReview(r,'classic'));
    return summarizeLearningStats(col.finish(),now);
  };
  const initial=build(decks,[1,2]);
  const toggled=build(decks.map(d=>({...d,isActive:false})),[1,2]);
  assert.equal(initial.todayReviewed,2);assert.equal(toggled.todayReviewed,2);assert.equal(toggled.global.totalCards,0);
  const deleted=build(decks,[1]);
  assert.equal(deleted.todayReviewed,1);assert.equal(deleted.global.totalCards,1);
});
