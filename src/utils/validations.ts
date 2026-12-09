
import type { Member, MenuItem, Visit, Location, OrderLine } from "../types/models.js";
import { Tier, Country, MenuCategory } from "../types/models.js";


export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

function ok(): ValidationResult {
  return { valid: true, errors: [] };
}

function fail(errors: string[]): ValidationResult {
  return { valid: false, errors };
}

const VALID_TIERS: Tier[] = ["Bronze", "Silver", "Gold", "Platinum"];

export function validateMember(member: Member): ValidationResult {
  const errors: string[] = [];

  if (member.name.trim() === "") {
    errors.push("Name is required");
  }

  if (member.email.trim() === "") {
    errors.push("Email is required");
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email)) {
    errors.push("Email format is invalid");
  }

  if (member.points_balance < 0) {
    errors.push("Points balance cannot be negative");
  }

  if (!VALID_TIERS.includes(member.tier)) {
    errors.push("Tier must be one of: Bronze, Silver, Gold, Platinum");
  }

  return errors.length === 0 ? ok() : fail(errors);
}

const VALID_CATEGORIES: MenuCategory[] = ["Starter", "Main", "Dessert", "Drink", "Side"];

export function validateMenuItem(item: MenuItem): ValidationResult {
  const errors: string[] = [];

  if (item.name.trim() === "") {
    errors.push("Name is required");
  }

  if (item.price <= 0) {
    errors.push("Price must be greater than 0");
  }

  if (!VALID_CATEGORIES.includes(item.category)) {
    errors.push("Category must be one of: Starter, Main, Dessert, Drink, Side");
  }

  return errors.length === 0 ? ok() : fail(errors);
}

export function validateVisit(
  visit: Visit,
  locations: Location[],
  visitOrderLines: OrderLine[],
): ValidationResult {
  const errors: string[] = [];

  const today = new Date();
  today.setHours(23, 59, 59, 999); // end of today
  if (visit.visit_date.getTime() > today.getTime()) {
    errors.push("Visit date cannot be in the future");
  }

  const location = locations.find(loc => loc.id === visit.location_id);
  if (!location) {
    errors.push("Location does not exist or is not active");
  } else if (!location.is_active) {
    errors.push("Location does not exist or is not active");
  }

  const matchingLines = visitOrderLines.filter(ol => ol.visit_id === visit.id);
  if (matchingLines.length === 0) {
    errors.push("Visit must have at least one order line");
  }

  return errors.length === 0 ? ok() : fail(errors);
}

const VALID_COUNTRIES: Country[] = ["Colombia", "United States"];

export function validateLocation(location: Location): ValidationResult {
  const errors: string[] = [];

  if (location.name.trim() === "") {
    errors.push("Name is required");
  }

  if (!VALID_COUNTRIES.includes(location.country)) {
    errors.push("Country must be Colombia or United States");
  }

  return errors.length === 0 ? ok() : fail(errors);
}

export function validateOrderLine(orderLine: OrderLine): ValidationResult {
  const errors: string[] = [];

  if (orderLine.quantity < 1) {
    errors.push("Quantity must be at least 1");
  }

  if (orderLine.unit_price <= 0) {
    errors.push("Unit price must be greater than 0");
  }

  return errors.length === 0 ? ok() : fail(errors);
}