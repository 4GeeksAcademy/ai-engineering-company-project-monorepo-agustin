
import {
  sampleMembers,
  sampleLocations,
  sampleMenuItems,
  sampleVisits,
  sampleOrderLines,
} from "./types/models.js";

import { filterBy, sortBy, groupBy } from "./utils/collections.js";

import { linearSearch, binarySearch } from "./utils/search.js";

import {
  reportMembersPerTier,
  reportVisitsPerLocation,
  reportAverageSpendPerVisit,
  reportMonthlyPoints,
  reportPopularItems,
  reportRevenuePerLocation,
  sumValues,
  averageValues,
  findMax,
  findMin,
} from "./utils/transformations.js";

import {
  validateMember,
  validateMenuItem,
  validateVisit,
  validateLocation,
  validateOrderLine,
} from "./utils/validations.js";

function printMap(label: string, map: Map<unknown, unknown>): void {
  console.log(`  ${label}:`);
  for (const [key, value] of map) {
    console.log(`    ${String(key)} → ${value}`);
  }
}

function main(): void {
  console.log("\n========== A. COLLECTION UTILITIES ==========");
  console.log("\n--- filterBy ---");

  const goldMembers = filterBy(sampleMembers, m => m.tier === "Gold");
  console.log(`  Gold members (${goldMembers.length}):`, goldMembers.map(m => m.name));

  const availableItems = filterBy(sampleMenuItems, i => i.is_available);
  console.log(`  Available menu items (${availableItems.length}):`, availableItems.map(i => i.name));

  const activeLocations = filterBy(sampleLocations, l => l.is_active);
  console.log(`  Active locations (${activeLocations.length}):`, activeLocations.map(l => l.name));


  console.log("\n--- sortBy ---");

  const membersByPoints = sortBy(sampleMembers, m => m.points_balance, "desc");
  console.log("  Members by points (desc):");
  membersByPoints.forEach(m => console.log(`    ${m.name} → ${m.points_balance}`));

  const itemsByPrice = sortBy(sampleMenuItems, i => i.price, "asc");
  console.log("  Menu items by price (asc):");
  itemsByPrice.forEach(i => console.log(`    ${i.name} → $${i.price.toFixed(2)}`));

  const visitsByDate = sortBy(sampleVisits, v => v.visit_date, "asc");
  console.log("  Visits by date (asc):");
  visitsByDate.forEach(v => console.log(`    Visit #${v.id} → ${v.visit_date.toISOString().slice(0, 10)}`));


  console.log("\n--- groupBy ---");

  const byCategory = groupBy(sampleMenuItems, i => i.category);
  console.log("  Menu items grouped by category:");
  for (const [category, items] of byCategory) {
    console.log(`    ${category}: ${items.map(i => i.name).join(", ")}`);
  }

  const byCountry = groupBy(sampleLocations, l => l.country);
  console.log("  Locations grouped by country:");
  for (const [country, locs] of byCountry) {
    console.log(`    ${country}: ${locs.map(l => l.name).join(", ")}`);
  }

  console.log("\n========== B. SEARCH UTILITIES ==========");


  console.log("\n--- linearSearch ---");

  const anaIndex = linearSearch(sampleMembers, m => m.name === "Ana María López");
  console.log(`  Index of "Ana María López": ${anaIndex}`);

  const noMatch = linearSearch(sampleMembers, m => m.name === "Nobody");
  console.log(`  Index of "Nobody": ${noMatch}`);


  console.log("\n--- binarySearch ---");


  const sortedMembers = sortBy(sampleMembers, m => m.id, "asc");
  const id3Index = binarySearch(sortedMembers, 3, (m: { id: number }) => m.id);
  console.log(`  Index of member id=3: ${id3Index} (name: "${sortedMembers[id3Index]?.name}")`);

  const idMissing = binarySearch(sortedMembers, 99, (m: { id: number }) => m.id);
  console.log(`  Index of member id=99 (not found): ${idMissing}`);


  console.log("\n========== C. TRANSFORMATIONS & REPORTS ==========");


  console.log("\n--- Generic aggregation helpers ---");

  const totalRevenue = sumValues(sampleVisits, v => v.total_amount);
  console.log(`  Total revenue from all visits: $${totalRevenue.toFixed(2)}`);

  const avgSpend = averageValues(sampleVisits, v => v.total_amount);
  console.log(`  Average spend per visit: $${avgSpend?.toFixed(2)}`);

  const biggestVisit = findMax(sampleVisits, v => v.total_amount);
  console.log(`  Biggest visit: id=${biggestVisit?.id}, amount=$${biggestVisit?.total_amount.toFixed(2)}`);

  const smallestVisit = findMin(sampleVisits, v => v.total_amount);
  console.log(`  Smallest visit: id=${smallestVisit?.id}, amount=$${smallestVisit?.total_amount.toFixed(2)}`);

  const noItems = averageValues([], () => 0);
  console.log(`  Average of empty array: ${noItems}`);

 
  console.log("\n--- Brasaland-specific reports ---");

  printMap("Members per tier", reportMembersPerTier(sampleMembers));
  printMap("Visits per location", reportVisitsPerLocation(sampleVisits));

  const avgPerVisit = reportAverageSpendPerVisit(sampleVisits);
  console.log(`  Average spend per visit (report): $${avgPerVisit?.toFixed(2)}`);

  printMap("Monthly points earned", reportMonthlyPoints(sampleVisits));

  console.log("  Popular items (sorted by quantity desc):");
  const popular = reportPopularItems(sampleOrderLines, sampleMenuItems);
  popular.forEach(entry => {
    console.log(`    ${entry.item.name} × ${entry.totalQuantity}`);
  });

  printMap("Revenue per location", reportRevenuePerLocation(sampleVisits));


  console.log("\n========== D. VALIDATIONS ==========");


  console.log("\n--- validateMember ---");

  const validMember = validateMember(sampleMembers[0]);
  console.log(`  Valid member (Ana):`, JSON.stringify(validMember));

  const invalidMember = validateMember({
    id: 99,
    name: "",
    email: "bad-email",
    phone: "+57 000 000 0000",
    join_date: new Date("2025-01-01"),
    points_balance: -5,
    tier: "Diamond" as any,
  });
  console.log(`  Invalid member:`, JSON.stringify(invalidMember));


  console.log("\n--- validateMenuItem ---");

  const validItem = validateMenuItem(sampleMenuItems[0]);
  console.log(`  Valid item (Bandeja Parrillera):`, JSON.stringify(validItem));

  const invalidItem = validateMenuItem({
    id: 99,
    name: "",
    category: "Other" as any,
    price: 0,
    is_available: true,
  });
  console.log(`  Invalid item:`, JSON.stringify(invalidItem));


  console.log("\n--- validateVisit ---");

  const validVisit = validateVisit(sampleVisits[0], sampleLocations, sampleOrderLines);
  console.log(`  Valid visit #1:`, JSON.stringify(validVisit));

  const futureVisit = validateVisit(
    { id: 99, member_id: null, location_id: 1, visit_date: new Date("2099-01-01"), total_amount: 10, points_earned: 0 },
    sampleLocations,
    sampleOrderLines,
  );
  console.log(`  Future visit:`, JSON.stringify(futureVisit));

  const orphanVisit = validateVisit(
    { id: 99, member_id: null, location_id: 999, visit_date: new Date("2026-11-01"), total_amount: 10, points_earned: 0 },
    sampleLocations,
    sampleOrderLines,
  );
  console.log(`  Visit to non-existent location:`, JSON.stringify(orphanVisit));

  const noLinesVisit = validateVisit(
    { id: 99, member_id: null, location_id: 1, visit_date: new Date("2026-11-01"), total_amount: 10, points_earned: 0 },
    sampleLocations,
    sampleOrderLines,
  );
  console.log(`  Visit with no order lines:`, JSON.stringify(noLinesVisit));


  console.log("\n--- validateLocation ---");

  const validLocation = validateLocation(sampleLocations[0]);
  console.log(`  Valid location (Medellín):`, JSON.stringify(validLocation));

  const invalidLocation = validateLocation({
    id: 99,
    name: "",
    address: "",
    city: "",
    state: "",
    country: "Canada" as any,
    opening_date: new Date(),
    is_active: true,
  });
  console.log(`  Invalid location:`, JSON.stringify(invalidLocation));


  console.log("\n--- validateOrderLine ---");

  const validLine = validateOrderLine(sampleOrderLines[0]);
  console.log(`  Valid order line:`, JSON.stringify(validLine));

  const invalidLine = validateOrderLine({
    id: 99,
    visit_id: 1,
    menu_item_id: 1,
    quantity: 0,
    unit_price: -2,
  });
  console.log(`  Invalid order line:`, JSON.stringify(invalidLine));

  console.log("\n✅ Demo complete — all functions exercised successfully.\n");
}

main();