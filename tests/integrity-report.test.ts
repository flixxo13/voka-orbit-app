import test from 'node:test';
import assert from 'node:assert/strict';
import { createIntegrityScan, REVIEW_TABLES } from '../src/core/integrity-report';

test('empty database and healthy references report zero',()=>{
  const scan=createIntegrityScan([1,2]);
  assert.equal(scan.report().total,0);
  scan.addCard({id:11,deckId:1});
  scan.addCard({id:22,deckId:2});
  for(const mode of REVIEW_TABLES) {
    scan.addReview(mode,{cardId:11});
    scan.addReview(mode,{cardId:22});
  }
  assert.equal(scan.report().total,0);
});
test('distinguishes missing card from existing card with missing parent deck in every mode',()=>{
  const scan=createIntegrityScan([1]);
  scan.addCard({id:11,deckId:1});
  scan.addCard({id:22,deckId:999});
  for(const mode of REVIEW_TABLES){
    scan.addReview(mode,{cardId:11});
    scan.addReview(mode,{cardId:22});
    scan.addReview(mode,{cardId:333});
  }
  assert.deepEqual(scan.report(),{
    cardsWithoutDeck:1,reviewsWithoutCard:{reviews:1,quizReviews:1,clozeReviews:1},
    reviewsWithOrphanCard:{reviews:1,quizReviews:1,clozeReviews:1},total:7
  });
});
test('counts distinct review records not unique orphan card references; report is detached',()=>{
  const scan=createIntegrityScan([]);
  scan.addReview('clozeReviews',{cardId:88});
  scan.addReview('clozeReviews',{cardId:88});
  const first=scan.report();
  first.reviewsWithoutCard.clozeReviews=100;
  assert.equal(scan.report().total,2);
  assert.equal(scan.report().reviewsWithoutCard.clozeReviews,2);
});
