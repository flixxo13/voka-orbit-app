export const REVIEW_TABLES = ['reviews','quizReviews','clozeReviews'] as const;
export type ReviewTable = typeof REVIEW_TABLES[number];
export interface IntegrityReport {
  cardsWithoutDeck: number;
  reviewsWithoutCard: Record<ReviewTable, number>;
  reviewsWithOrphanCard: Record<ReviewTable, number>;
  total: number;
}

/** Incremental accumulator: only IDs and counters are retained, never vocabulary text. */
export function createIntegrityScan(deckIds: Iterable<number>) {
  const decks=new Set(deckIds), cards=new Set<number>(), orphanCards=new Set<number>();
  let cardsWithoutDeck=0;
  const reviewsWithoutCard={reviews:0,quizReviews:0,clozeReviews:0};
  const reviewsWithOrphanCard={reviews:0,quizReviews:0,clozeReviews:0};
  return {
    addCard(card: {id?:number;deckId:number}) {
      if(card.id!==undefined) cards.add(card.id);
      if(!decks.has(card.deckId)){
        cardsWithoutDeck++;
        if(card.id!==undefined) orphanCards.add(card.id);
      }
    },
    addReview(table:ReviewTable, review:{cardId:number}) {
      if(!cards.has(review.cardId)) reviewsWithoutCard[table]++;
      else if(orphanCards.has(review.cardId)) reviewsWithOrphanCard[table]++;
    },
    report():IntegrityReport {
      const total=cardsWithoutDeck+Object.values(reviewsWithoutCard).reduce((a,b)=>a+b,0)
        +Object.values(reviewsWithOrphanCard).reduce((a,b)=>a+b,0);
      return {cardsWithoutDeck,reviewsWithoutCard:{...reviewsWithoutCard},reviewsWithOrphanCard:{...reviewsWithOrphanCard},total};
    }
  };
}
