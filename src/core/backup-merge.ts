import type { BackupData, ImportResult } from './backup-format';
import { backupCounts } from './backup-format';
import type { Card, Deck, Review } from './storage-local';

const modes = ['reviews', 'quizReviews', 'clozeReviews'] as const;
type Mode = typeof modes[number];
type Histories = Record<Mode, Review[]>;
type CardGraph = { row: Card; key: string; histories: Histories };
type DeckGraph = { row: Deck; key: string; cards: CardGraph[] };
export type MergeResult = { added: ImportResult; skipped: ImportResult; separateDecks: number };
export type MergePlan = { insert: BackupData; existingCards: Map<number, number>; result: MergeResult };

const emptyData = (): BackupData => ({ decks: [], cards: [], reviews: [], quizReviews: [], clozeReviews: [] });
const emptyHistories = (): Histories => ({ reviews: [], quizReviews: [], clozeReviews: [] });

// Exact structural comparison, independent of JSON property order and database IDs.
// No lossy delimiter concatenation, case-folding, hash collision or text normalization.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const row = value as Record<string, unknown>;
    return '{' + Object.keys(row).filter(k => row[k] !== undefined).sort()
      .map(k => JSON.stringify(k) + ':' + canonical(row[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}
const pack = (parts: string[]) => parts.map(part => part.length + ':' + part).join('');
const reviewKey = ({ id: _id, cardId: _card, ...rest }: Review) => canonical(rest);

function graphs(data: BackupData): DeckGraph[] {
  const decks = new Map<number, DeckGraph>();
  const cards = new Map<number, CardGraph>();
  for (const deck of data.decks) {
    const {id, ...rest} = deck;
    decks.set(id!, {row: deck, key: canonical(rest), cards: []});
  }
  for (const card of data.cards) {
    const {id, deckId, ...rest} = card;
    const graph = {row: card, key: canonical(rest), histories: emptyHistories()};
    cards.set(id!, graph);
    decks.get(deckId)!.cards.push(graph);
  }
  for (const mode of modes) for (const review of data[mode]) cards.get(review.cardId)!.histories[mode].push(review);
  for (const graph of decks.values()) graph.key = pack([graph.key, ...graph.cards.map(card=>card.key).sort()]);
  return [...decks.values()];
}
function group<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item), existing = groups.get(k);
    if (existing) existing.push(item); else groups.set(k, [item]);
  }
  return groups;
}
const uniqueCards = (deck: DeckGraph) => new Set(deck.cards.map(c=>c.key)).size === deck.cards.length;

// Exact multiset of complete card graphs, including each mode's separate history.
function graphKey(deck: DeckGraph): string {
  return pack(deck.cards.map(card=>pack([card.key, ...modes.map(mode=>pack(card.histories[mode].map(reviewKey).sort()))])).sort());
}

function compareHistories(source: CardGraph, target: CardGraph): Histories | null {
  const insert = emptyHistories();
  for (const mode of modes) {
    const counts = new Map<string, number>();
    const localKeys = new Set<string>();
    const times = new Set<number>();
    for (const review of target.histories[mode]) {
      const key = reviewKey(review);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      localKeys.add(key);
      times.add(review.reviewedAt);
    }
    for (const review of source.histories[mode]) {
      const key = reviewKey(review), count = counts.get(key) ?? 0;
      if (count > 0) { counts.set(key, count - 1); continue; }
      // A different review payload at an identical time may be a conflicting edit.
      // Keep that source deck separate rather than choose which event is authoritative.
      if (times.has(review.reviewedAt) && !localKeys.has(key)) return null;
      insert[mode].push(review);
    }
  }
  return insert;
}

/** Pure plan for already validated data. Identity is conservative until stable IDs exist.
 *  Existing records are never changed. Identical ambiguous graphs match one-to-one.
 *  Unique exact deck+card content permits union of non-conflicting review multisets.
 */
export function planBackupMerge(local: BackupData, incoming: BackupData): MergePlan {
  const localGraphs = graphs(local), sourceGraphs = graphs(incoming);
  const localGroups = group(localGraphs, d=>d.key), sourceGroups = group(sourceGraphs, d=>d.key);
  const names = new Set(local.decks.map(d=>pack([d.name,d.language])));
  const insert = emptyData(), existingCards = new Map<number, number>();
  let separateDecks = 0;
  const copy = (deck: DeckGraph) => {
    if (names.has(pack([deck.row.name, deck.row.language]))) separateDecks++;
    insert.decks.push(deck.row);
    for (const card of deck.cards) {
      insert.cards.push(card.row);
      for (const mode of modes) for (const review of card.histories[mode]) insert[mode].push(review);
    }
  };
  for (const [key, sources] of sourceGroups) {
    const targets = localGroups.get(key) ?? [];
    if (!targets.length) { for (const source of sources) copy(source); continue; }
    if (sources.length === 1 && targets.length === 1 && uniqueCards(sources[0]) && uniqueCards(targets[0])) {
      const source = sources[0], target = targets[0];
      const targetCards = new Map(target.cards.map(c=>[c.key,c]));
      const updates = source.cards.map(card=>{
        const match = targetCards.get(card.key)!;
        return {card, match, histories: compareHistories(card,match)};
      });
      if (updates.some(update=>update.histories === null)) { copy(source); continue; }
      for (const {card,match,histories} of updates) {
        existingCards.set(card.row.id!, match.row.id!);
        for (const mode of modes) for (const review of histories![mode]) insert[mode].push(review);
      }
      continue;
    }
    // More than one indistinguishable deck/card: do not infer identity from IDs,
    // input order or matching name. Only a complete equivalent graph can be skipped.
    const complete = new Map<string, number>();
    for (const target of targets) {
      const fingerprint = graphKey(target);
      complete.set(fingerprint, (complete.get(fingerprint) ?? 0) + 1);
    }
    for (const source of sources) {
      const fingerprint = graphKey(source), count = complete.get(fingerprint) ?? 0;
      if (count) complete.set(fingerprint, count - 1); else copy(source);
    }
  }
  const added = backupCounts(insert), total = backupCounts(incoming);
  const skipped = {decks: total.decks - added.decks, cards: total.cards - added.cards,
    reviews: total.reviews - added.reviews, quizReviews: total.quizReviews - added.quizReviews, clozeReviews: total.clozeReviews - added.clozeReviews};
  return {insert, existingCards, result: {added, skipped, separateDecks}};
}
