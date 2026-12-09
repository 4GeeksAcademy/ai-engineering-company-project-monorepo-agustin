
export function filterBy<T>(
  collection: T[],
  predicate: (item: T) => boolean,
): T[] {
  const result: T[] = [];
  for (const item of collection) {
    if (predicate(item)) {
      result.push(item);
    }
  }
  return result;
}


export type SortKey = number | string | Date;
export type SortDirection = "asc" | "desc";

export function sortBy<T>(
  collection: T[],
  keySelector: (item: T) => SortKey,
  direction: SortDirection = "asc",
): T[] {
  const copy = [...collection];

  copy.sort((a, b) => {
    const keyA = keySelector(a);
    const keyB = keySelector(b);

    let comparison: number;

    if (keyA < keyB) {
      comparison = -1;
    } else if (keyA > keyB) {
      comparison = 1;
    } else {
      comparison = 0;
    }

    return direction === "asc" ? comparison : -comparison;
  });

  return copy;
}


export function groupBy<T, K>(
  collection: T[],
  keySelector: (item: T) => K,
): Map<K, T[]> {
  const map = new Map<K, T[]>();

  for (const item of collection) {
    const key = keySelector(item);
    const group = map.get(key);

    if (group === undefined) {
      map.set(key, [item]);
    } else {
      group.push(item);
    }
  }

  return map;
}