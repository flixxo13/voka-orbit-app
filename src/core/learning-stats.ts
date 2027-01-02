import type { Card, Deck, Review } from './storage-local';
import { isNewerReview } from './review-state';

type CardKey = Pick<Card,'id'|'deckId'>;
export type CardCounts = {
  totalCards: number; newCards: number; learning: number; review: number;
  totalReviewed: number; dueNow: number; overdueCount: number; totalDue: number;
  gradeSum: number; avgGrade: number; progressPercent: number;
};
const empty = (): CardCounts => ({
  totalCards:0,newCards:0,learning:0,review:0,totalReviewed:0,
  dueNow:0,overdueCount:0,totalDue:0,gradeSum:0,avgGrade:0,progressPercent:0,
});
export const utcDayStart = (time:number) => Math.floor(time / 86_400_000)*86_400_000;

/** Keep only card keys, current classical review and earliest surviving timestamp
 * for each card on this UTC day. Other modes contribute to daily activity only. */
export function createLearningStatsInput(decks: readonly Deck[], cards: readonly CardKey[], dayStart: number) {
  const validDecks = new Set(decks.map(d=>d.id));
  const cardDeck = new Map<number,number>();
  for (const card of cards) if (card.id !== undefined && validDecks.has(card.deckId)) cardDeck.set(card.id,card.deckId);
  const latest = new Map<number,Review>();
  const today = new Map<number,number>();
  return {
    addReview(row: Review, mode: 'classic'|'quiz'|'cloze') {
      if (!cardDeck.has(row.cardId)) return;
      if (mode === 'classic') {
        const previous=latest.get(row.cardId);
        if (!previous || isNewerReview(row,previous)) latest.set(row.cardId,row);
      }
      if (row.reviewedAt >= dayStart && row.reviewedAt < dayStart + 86_400_000) {
        const old=today.get(row.cardId);
        if (old===undefined || row.reviewedAt<old) today.set(row.cardId,row.reviewedAt);
      }
    },
    finish:()=>({decks,cardDeck,latest,today,dayStart}),
  };
}
export type LearningStatsInput=ReturnType<ReturnType<typeof createLearningStatsInput>['finish']>;

function countCard(counts:CardCounts, r:Review|undefined, now:number, localDayStart:number) {
  counts.totalCards++;
  if (!r) {counts.newCards++;counts.totalDue++;return;}
  counts.totalReviewed++;
  counts.gradeSum+=r.grade;
  // A forgotten card is learning again, regardless of earlier successful rows.
  if (r.grade===1 || r.interval<1) counts.learning++;
  else counts.review++;
  if (r.nextDueAt<=now) {counts.dueNow++;counts.totalDue++;}
  if (r.nextDueAt<localDayStart) counts.overdueCount++;
}
function finalize(c:CardCounts) {
  c.avgGrade=c.totalReviewed?c.gradeSum/c.totalReviewed:0;
  c.progressPercent=c.totalCards?Math.round(c.review/c.totalCards*100):0;
  return c;
}

export function summarizeLearningStats(input:LearningStatsInput, now:number) {
  const localStart=new Date(now);localStart.setHours(0,0,0,0);
  const active=input.decks.filter(d=>d.isActive!==false);
  const activeIds=new Set(active.map(d=>d.id));
  const byDeck=new Map<number,CardCounts>();
  for (const d of input.decks) if(d.id!==undefined) byDeck.set(d.id,empty());
  const global=empty();
  for (const [id,deckId] of input.cardDeck) {
    const current=input.latest.get(id);
    countCard(byDeck.get(deckId)!,current,now,localStart.getTime());
    if(activeIds.has(deckId))countCard(global,current,now,localStart.getTime());
  }
  for(const counts of byDeck.values()) finalize(counts);
  // All extant decks, even if inactive: switching a deck off is not undoing work.
  const dayMatches=utcDayStart(now)===input.dayStart;
  let todayReviewed=0;
  if(dayMatches) for(const time of input.today.values()) if(time<=now)todayReviewed++;
  return {global:{...finalize(global),activeDecksCount:active.length,totalDecksCount:input.decks.length,
    activeDecksNames:active.map(d=>d.name)}, byDeck, todayReviewed:dayMatches?todayReviewed:null, now};
}

export function dailyGoalProgress(reviewed:number,goal:number) {
  if(goal<=0)return {remaining:0,percent:0,reached:false,enabled:false};
  return {remaining:Math.max(0,goal-reviewed),percent:Math.min(100,Math.round(reviewed/goal*100)),reached:reviewed>=goal,enabled:true};
}
