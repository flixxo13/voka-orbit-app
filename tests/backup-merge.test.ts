import test from 'node:test';
import assert from 'node:assert/strict';
import {planBackupMerge} from '../src/core/backup-merge';
import {backupCounts, type BackupData} from '../src/core/backup-format';

const fixture = (id=10, name='Deck'): BackupData => {
  const review = {id:id+2, cardId:id+1, grade:3, reviewedAt:100, nextDueAt:200, interval:1, ease:2.5};
  return {decks:[{id,name,language:'en',createdAt:1,isActive:true}],
    cards:[{id:id+1,deckId:id,front:'a',back:'b',createdAt:2}],
    reviews:[review],quizReviews:[{...review}],clozeReviews:[{...review}]};
};
const empty = ():BackupData => ({decks:[],cards:[],reviews:[],quizReviews:[],clozeReviews:[]});
const combine = (...rows:BackupData[]):BackupData => ({
  decks:rows.flatMap(r=>r.decks),cards:rows.flatMap(r=>r.cards),reviews:rows.flatMap(r=>r.reviews),
  quizReviews:rows.flatMap(r=>r.quizReviews),clozeReviews:rows.flatMap(r=>r.clozeReviews),
});
const zero = backupCounts(empty());
test('fresh import copies all five tables, without mutating either input',()=>{
  const local=empty(),incoming=fixture(), before=structuredClone(incoming);
  const plan=planBackupMerge(local,incoming);
  assert.deepEqual(plan.insert,incoming);
  assert.deepEqual(plan.result.added,backupCounts(incoming));
  assert.deepEqual(plan.result.skipped,zero);
  assert.deepEqual(incoming,before);
  assert.deepEqual(local,empty());
});
test('equivalent content even with different IDs is skipped',()=>{
  const incoming=fixture(100), local=fixture(10);
  const plan=planBackupMerge(local,incoming);
  assert.deepEqual(plan.result.added,zero);
  assert.deepEqual(plan.result.skipped,backupCounts(incoming));
});
test('ID collision does not imply equality; same name with different contents preserved',()=>{
  const local=fixture(), incoming=fixture(); incoming.cards[0].back='different';
  const p=planBackupMerge(local,incoming);
  assert.deepEqual(p.insert,incoming); assert.equal(p.result.separateDecks,1);
});
test('same cards in different language/deck context remain separate',()=>{
  const local=fixture(),incoming=fixture(100); incoming.decks[0].language='fr';
  assert.deepEqual(planBackupMerge(local,incoming).insert,incoming);
});
test('unique matching graph adds only new review events in every mode',()=>{
  const local=fixture(), incoming=fixture(100);
  for(const mode of ['reviews','quizReviews','clozeReviews'] as const){
    incoming[mode].push({...incoming[mode][0],id:103,reviewedAt:300,nextDueAt:400});
  }
  const p=planBackupMerge(local,incoming);
  assert.deepEqual(p.result.added,{...zero,reviews:1,quizReviews:1,clozeReviews:1});
  assert.equal(p.existingCards.get(101),11);
  const merged=structuredClone(local);
  for(const mode of ['reviews','quizReviews','clozeReviews'] as const) merged[mode].push({...p.insert[mode][0],id:13,cardId:11});
  assert.deepEqual(planBackupMerge(merged,incoming).result.added,zero);
});
test('older subset of history leaves more recent existing records unchanged',()=>{
  const local=fixture(), incoming=fixture(100);
  local.reviews.push({...local.reviews[0],id:13,reviewedAt:999,nextDueAt:1000});
  assert.deepEqual(planBackupMerge(local,incoming).result.added,zero);
});
test('distinct review IDs with identical payload preserve multiplicity',()=>{
  const local=fixture(), incoming=fixture(100);
  incoming.reviews.push({...incoming.reviews[0],id:103});
  const p=planBackupMerge(local,incoming);
  assert.equal(p.result.added.reviews,1);
  local.reviews.push({...local.reviews[0],id:13});
  assert.deepEqual(planBackupMerge(local,incoming).result.added,zero);
});
test('conflicting event at identical timestamp preserves entire source deck',()=>{
  const local=fixture(), incoming=fixture(100);
  incoming.quizReviews[0].grade=4;
  assert.deepEqual(planBackupMerge(local,incoming).insert,incoming);
  assert.deepEqual(planBackupMerge(combine(local,incoming),incoming).result.added,zero);
});
test('identical deck multiplicity is not silently collapsed',()=>{
  const local=fixture(), one=fixture(100),two=fixture(200),incoming=combine(one,two);
  assert.deepEqual(planBackupMerge(local,incoming).result.added,backupCounts(one));
  assert.deepEqual(planBackupMerge(combine(local,two),incoming).result.added,zero);
});
test('ambiguous deck identities with different histories are not guessed',()=>{
  const local=combine(fixture(),fixture(20)), incoming=fixture(100);
  incoming.reviews[0].reviewedAt=999;
  assert.deepEqual(planBackupMerge(local,incoming).insert,incoming);
  assert.deepEqual(planBackupMerge(combine(local,incoming),incoming).result.added,zero);
});
test('duplicate card contents with distinct histories: exact graph skips, changed graph copies',()=>{
  const local=fixture(), incoming=fixture(100);
  local.cards.push({...local.cards[0],id:14});
  incoming.cards.unshift({...incoming.cards[0],id:104});
  local.reviews.push({...local.reviews[0],id:15,cardId:14,grade:4});
  incoming.reviews.unshift({...incoming.reviews[0],id:105,cardId:104,grade:4});
  assert.deepEqual(planBackupMerge(local,incoming).result.added,zero);
  incoming.reviews[0].reviewedAt=999;
  assert.deepEqual(planBackupMerge(local,incoming).insert,incoming);
});
test('key order and undefined optional fields do not affect comparisons, changed examples do',()=>{
  const local=fixture(), incoming=fixture(100);
  incoming.cards[0]={back:'b',front:'a',id:101,deckId:100,createdAt:2,exampleFront:undefined};
  assert.deepEqual(planBackupMerge(local,incoming).result.added,zero);
  incoming.cards[0].exampleFront='example';
  assert.deepEqual(planBackupMerge(local,incoming).insert,incoming);
});
test('empty decks and delimiter-like text are compared structurally',()=>{
  const local=empty(), incoming=empty();
  local.decks.push({...fixture().decks[0],name:'a:b|c',language:'de'});
  incoming.decks.push({...local.decks[0],id:100});
  assert.deepEqual(planBackupMerge(local,incoming).result.added,zero);
  incoming.decks[0].name='a:b';
  incoming.decks[0].language='c|de';
  assert.equal(planBackupMerge(local,incoming).result.added.decks,1);
});
