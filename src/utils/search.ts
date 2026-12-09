
import type { SortKey } from "./collections.js";


export function linearSearch<T>(
  collection: T[],
  predicate: (item: T) => boolean,
): number {
  for (let i = 0; i < collection.length; i++) {
    if (predicate(collection[i])) {
      return i;
    }
  }
  return -1;
}


export function binarySearch<T>(
  collection: T[],
  key: SortKey,
  keySelector: (item: T) => SortKey,
): number {
  let left = 0;
  let right = collection.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midKey = keySelector(collection[mid]);

    if (midKey < key) {
      left = mid + 1;
    } else if (midKey > key) {
      right = mid - 1;
    } else {
      return mid; 
    }
  }

  return -1; 
}