import type { Review } from './storage-local';

// A database ID is only a deterministic tie-breaker within this local database.
// Scheduling always uses the most recent review timestamp, not insertion order.
export function isNewerReview(candidate: Review, current: Review): boolean {
  return candidate.reviewedAt > current.reviewedAt ||
    (candidate.reviewedAt === current.reviewedAt && (candidate.id ?? 0) > (current.id ?? 0));
}

export function latestReview<T extends Review>(rows: Iterable<T>): T | undefined {
  let latest: T | undefined;
  for (const row of rows) if (!latest || isNewerReview(row,latest)) latest = row;
  return latest;
}

export function latestReviewsByCard<T extends Review>(rows: Iterable<T>): Map<number,T> {
  const latest = new Map<number,T>();
  for (const row of rows) {
    const current = latest.get(row.cardId);
    if (!current || isNewerReview(row,current)) latest.set(row.cardId,row);
  }
  return latest;
}
