import { db, type Card } from './storage-local';
import { calculateNextReview } from './fsrs';
import { latestReview } from './review-state';

import { createIntegrityScan, REVIEW_TABLES, type ReviewTable, type IntegrityReport } from './integrity-report';
export type { IntegrityReport, ReviewTable } from './integrity-report';
const allTables = [db.decks,db.cards,db.reviews,db.quizReviews,db.clozeReviews];

export class MissingParentError extends Error {
  constructor(kind: 'Deck' | 'Karte') {
    super(kind === 'Deck' ? 'Deck ist nicht mehr vorhanden. Bitte wähle ein anderes Deck.' :
      'Karte oder zugehöriges Deck ist nicht mehr vorhanden. Bitte starte die Lernrunde erneut.');
    this.name = 'MissingParentError';
  }
}

async function requireDeck(id: number) {
  const deck = await db.decks.get(id);
  if (!deck) throw new MissingParentError('Deck');
  return deck;
}

async function removeReviews(cardIds: number[]) {
  if (!cardIds.length) return;
  // IndexedDB transaction holds locks on all five stores. Chunk large key lists.
  for (let i=0;i<cardIds.length;i+=1000) {
    const keys = cardIds.slice(i,i+1000);
    for (const table of REVIEW_TABLES) await db[table].where('cardId').anyOf(keys).delete();
  }
}

/** Only explicitly selected existing records are removed; unrelated old orphans stay untouched. */
export async function deleteDeckCascade(deckId: number) {
  return db.transaction('rw',allTables,async()=>{
    await requireDeck(deckId);
    const cardIds = (await db.cards.where('deckId').equals(deckId).primaryKeys()) as number[];
    await removeReviews(cardIds);
    await db.cards.where('deckId').equals(deckId).delete();
    await db.decks.delete(deckId);
    return cardIds.length;
  });
}

export async function deleteCardCascade(cardId: number, expectedDeckId: number) {
  return db.transaction('rw',allTables,async()=>{
    const card=await db.cards.get(cardId);
    if (!card || card.deckId !== expectedDeckId) throw new MissingParentError('Karte');
    await removeReviews([cardId]);
    await db.cards.delete(cardId);
  });
}

/** Parent existence and card creation are checked under the same write lock. */
export async function addCardsToDeck(deckId: number, entries: readonly Omit<Card,'id'|'deckId'>[]) {
  return db.transaction('rw',[db.decks,db.cards],async()=>{
    await requireDeck(deckId);
    if (entries.length) await db.cards.bulkAdd(entries.map(entry=>({...entry,deckId})));
    return entries.length;
  });
}

/** A pending review cannot recreate an orphan after a concurrent card/deck deletion. */
export async function saveReview(table: ReviewTable, cardId: number, grade: number) {
  const reviews=db[table];
  return db.transaction('rw',[db.decks,db.cards,reviews],async()=>{
    const card=await db.cards.get(cardId);
    if (!card || !await db.decks.get(card.deckId)) throw new MissingParentError('Karte');
    const previous=latestReview(await reviews.where('cardId').equals(cardId).toArray());
    const next=calculateNextReview(grade,previous?.interval || 0,previous?.ease || 2.5);
    const row={cardId,grade,reviewedAt:Date.now(),nextDueAt:next.nextDueAt,interval:next.nextInterval,ease:next.nextEase};
    if (previous?.id !== undefined) await reviews.update(previous.id,row);
    else await reviews.add(row);
  });
}

/** Read-only structural check; scans keys and references, never exports or mutates user data. */
export async function inspectDataIntegrity(): Promise<IntegrityReport> {
  return db.transaction('r',allTables,async()=>{
    const scan=createIntegrityScan(await db.decks.toCollection().primaryKeys() as number[]);
    await db.cards.each(card=>scan.addCard(card));
    for (const table of REVIEW_TABLES) {
      await db[table].each(review=>scan.addReview(table,review));
    }
    return scan.report();
  });
}
