
import type { Member, Visit, MenuItem, OrderLine, Tier } from "../types/models.js";

export function countByKey<T, K>(collection: T[], keySelector: (item: T) => K): Map<K, number> {
  const counts = new Map<K, number>();

  for (const item of collection) {
    const key = keySelector(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return counts;
}

export function sumValues<T>(collection: T[], valueSelector: (item: T) => number): number {
  let total = 0;

  for (const item of collection) {
    total += valueSelector(item);
  }

  return total;
}


export function averageValues<T>(collection: T[], valueSelector: (item: T) => number): number | null {
  if (collection.length === 0) {
    return null;
  }

  return sumValues(collection, valueSelector) / collection.length;
}


export function findMax<T>(collection: T[], valueSelector: (item: T) => number): T | null {
  if (collection.length === 0) {
    return null;
  }

  let maxElement = collection[0];
  let maxValue = valueSelector(maxElement);

  for (let i = 1; i < collection.length; i++) {
    const currentValue = valueSelector(collection[i]);
    if (currentValue > maxValue) {
      maxValue = currentValue;
      maxElement = collection[i];
    }
  }

  return maxElement;
}


export function findMin<T>(collection: T[], valueSelector: (item: T) => number): T | null {
  if (collection.length === 0) {
    return null;
  }

  let minElement = collection[0];
  let minValue = valueSelector(minElement);

  for (let i = 1; i < collection.length; i++) {
    const currentValue = valueSelector(collection[i]);
    if (currentValue < minValue) {
      minValue = currentValue;
      minElement = collection[i];
    }
  }

  return minElement;
}


export function reportMembersPerTier(members: Member[]): Map<Tier, number> {
  return countByKey(members, member => member.tier);
}


export function reportVisitsPerLocation(visits: Visit[]): Map<number, number> {
  return countByKey(visits, visit => visit.location_id);
}


export function reportAverageSpendPerVisit(visits: Visit[]): number | null {
  return averageValues(visits, visit => visit.total_amount);
}


export function reportMonthlyPoints(visits: Visit[]): Map<string, number> {
  const monthly = new Map<string, number>();

  for (const visit of visits) {
    const year = visit.visit_date.getFullYear();
    const month = String(visit.visit_date.getMonth() + 1).padStart(2, "0");
    const key = `${year}-${month}`;
    monthly.set(key, (monthly.get(key) ?? 0) + visit.points_earned);
  }

  return monthly;
}


export interface PopularItemEntry {
  item: MenuItem;
  totalQuantity: number;
}

export function reportPopularItems(
  orderLines: OrderLine[],
  menuItems: MenuItem[],
): PopularItemEntry[] {

  const menuMap = new Map<number, MenuItem>();
  for (const item of menuItems) {
    menuMap.set(item.id, item);
  }


  const quantityByItem = new Map<number, number>();
  for (const ol of orderLines) {
    quantityByItem.set(ol.menu_item_id, (quantityByItem.get(ol.menu_item_id) ?? 0) + ol.quantity);
  }


  const result: PopularItemEntry[] = [];
  for (const [itemId, totalQuantity] of quantityByItem) {
    const item = menuMap.get(itemId);
    if (item) {
      result.push({ item, totalQuantity });
    }
  }

  result.sort((a, b) => b.totalQuantity - a.totalQuantity);
  return result;
}

export function reportRevenuePerLocation(visits: Visit[]): Map<number, number> {
  const revenue = new Map<number, number>();

  for (const visit of visits) {
    revenue.set(visit.location_id, (revenue.get(visit.location_id) ?? 0) + visit.total_amount);
  }

  return revenue;
}