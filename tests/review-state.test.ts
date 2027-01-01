import test from 'node:test';
import assert from 'node:assert/strict';
import {latestReview, latestReviewsByCard} from '../src/core/review-state';
const base={id:100,cardId:1,grade:2,reviewedAt:100,nextDueAt:200,interval:1,ease:2.5};
test('newest timestamp, not insertion order or earliest due, defines current review',()=>{
  const latest={...base,id:1,grade:4,reviewedAt:200,nextDueAt:500};
  assert.equal(latestReview([base,latest]),latest);
  assert.equal(latestReview([latest,base]),latest);
  assert.equal(latestReviewsByCard([latest,base]).get(1),latest);
});
test('ties use greater local ID deterministically; modes remain separate by caller',()=>{
  const tie={...base,id:101};
  const other={...base,id:1,cardId:2};
  assert.equal(latestReview([tie,base]),tie);
  assert.deepEqual([...latestReviewsByCard([base,tie,other]).values()],[tie,other]);
  assert.equal(latestReview([]),undefined);
});
