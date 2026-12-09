
export type Tier = "Bronze" | "Silver" | "Gold" | "Platinum";


export type Country = "Colombia" | "United States";


export type MenuCategory = "Starter" | "Main" | "Dessert" | "Drink" | "Side";



export interface Member {
  id: number;
  name: string;
  email: string;
  phone: string;
  join_date: Date;
  points_balance: number;
  tier: Tier;
}

export interface Location {
  id: number;
  name: string;
  address: string;
  city: string;
  state: string;
  country: Country;
  opening_date: Date;
  is_active: boolean;
}

export interface Visit {
  id: number;
  member_id: number | null;
  location_id: number;
  visit_date: Date;
  total_amount: number;
  points_earned: number;
}

export interface MenuItem {
  id: number;
  name: string;
  category: MenuCategory;
  price: number;
  is_available: boolean;
}

export interface OrderLine {
  id: number;
  visit_id: number;
  menu_item_id: number;
  quantity: number;

  unit_price: number;
}


export const sampleMembers: Member[] = [
  {
    id: 1,
    name: "Ana María López",
    email: "ana.lopez@email.com",
    phone: "+57 300 111 2233",
    join_date: new Date("2024-06-15"),
    points_balance: 1240,
    tier: "Gold",
  },
  {
    id: 2,
    name: "Carlos Pérez",
    email: "carlos.perez@email.com",
    phone: "+57 310 222 3344",
    join_date: new Date("2025-01-10"),
    points_balance: 320,
    tier: "Bronze",
  },
  {
    id: 3,
    name: "Megan Sullivan",
    email: "megan.sullivan@email.com",
    phone: "+1 305 555 0101",
    join_date: new Date("2023-11-20"),
    points_balance: 2890,
    tier: "Platinum",
  },
  {
    id: 4,
    name: "David Ochoa",
    email: "david.ochoa@email.com",
    phone: "+57 320 333 4455",
    join_date: new Date("2024-09-05"),
    points_balance: 785,
    tier: "Silver",
  },
  {
    id: 5,
    name: "Emily Torres",
    email: "emily.torres@email.com",
    phone: "+1 786 555 0202",
    join_date: new Date("2025-03-01"),
    points_balance: 0,
    tier: "Bronze",
  },
];

export const sampleLocations: Location[] = [
  {
    id: 1,
    name: "Brasaland Medellín Downtown",
    address: "Carrera 43A # 10-25",
    city: "Medellín",
    state: "Antioquia",
    country: "Colombia",
    opening_date: new Date("2008-07-15"),
    is_active: true,
  },
  {
    id: 2,
    name: "Brasaland Bogotá Usaquén",
    address: "Calle 119 # 7-30",
    city: "Bogotá",
    state: "Cundinamarca",
    country: "Colombia",
    opening_date: new Date("2012-03-20"),
    is_active: true,
  },
  {
    id: 3,
    name: "Brasaland Cali",
    address: "Av. 6N # 15-80",
    city: "Cali",
    state: "Valle del Cauca",
    country: "Colombia",
    opening_date: new Date("2015-11-01"),
    is_active: true,
  },
  {
    id: 4,
    name: "Brasaland Miami Brickell",
    address: "1001 S Miami Ave",
    city: "Miami",
    state: "Florida",
    country: "United States",
    opening_date: new Date("2019-06-10"),
    is_active: true,
  },
  {
    id: 5,
    name: "Brasaland Orlando",
    address: "7500 International Dr",
    city: "Orlando",
    state: "Florida",
    country: "United States",
    opening_date: new Date("2021-09-25"),
    is_active: false,
  },
];

export const sampleMenuItems: MenuItem[] = [
  { id: 1, name: "Bandeja Parrillera", category: "Main", price: 18.99, is_available: true },
  { id: 2, name: "Chorizo Artesanal", category: "Starter", price: 7.50, is_available: true },
  { id: 3, name: "Arepa con Queso", category: "Side", price: 4.25, is_available: true },
  { id: 4, name: "Limonada Natural", category: "Drink", price: 3.50, is_available: true },
  { id: 5, name: "Flan Casero", category: "Dessert", price: 6.00, is_available: true },
  { id: 6, name: "Posta Cartagenera", category: "Main", price: 22.00, is_available: true },
  { id: 7, name: "Patacón con Hogao", category: "Starter", price: 5.50, is_available: false },
  { id: 8, name: "Jugo de Maracuyá", category: "Drink", price: 3.75, is_available: true },
];

export const sampleVisits: Visit[] = [
  { id: 1, member_id: 1, location_id: 1, visit_date: new Date("2026-11-20"), total_amount: 36.50, points_earned: 73 },
  { id: 2, member_id: 1, location_id: 1, visit_date: new Date("2026-12-01"), total_amount: 22.00, points_earned: 44 },
  { id: 3, member_id: 2, location_id: 2, visit_date: new Date("2026-11-25"), total_amount: 15.75, points_earned: 31 },
  { id: 4, member_id: null, location_id: 4, visit_date: new Date("2026-11-28"), total_amount: 42.80, points_earned: 0 },
  { id: 5, member_id: 3, location_id: 4, visit_date: new Date("2026-12-05"), total_amount: 67.30, points_earned: 134 },
  { id: 6, member_id: 4, location_id: 3, visit_date: new Date("2026-11-15"), total_amount: 28.90, points_earned: 57 },
  { id: 7, member_id: 5, location_id: 4, visit_date: new Date("2026-11-10"), total_amount: 19.40, points_earned: 38 },
];

export const sampleOrderLines: OrderLine[] = [
  { id: 1, visit_id: 1, menu_item_id: 1, quantity: 1, unit_price: 18.99 },
  { id: 2, visit_id: 1, menu_item_id: 3, quantity: 2, unit_price: 4.25 },
  { id: 3, visit_id: 1, menu_item_id: 4, quantity: 1, unit_price: 3.50 },
  { id: 4, visit_id: 1, menu_item_id: 5, quantity: 1, unit_price: 6.00 },
  { id: 5, visit_id: 2, menu_item_id: 2, quantity: 2, unit_price: 7.50 },
  { id: 6, visit_id: 2, menu_item_id: 4, quantity: 1, unit_price: 3.50 },
  { id: 7, visit_id: 3, menu_item_id: 2, quantity: 1, unit_price: 7.50 },
  { id: 8, visit_id: 3, menu_item_id: 3, quantity: 1, unit_price: 4.25 },
  { id: 9, visit_id: 3, menu_item_id: 8, quantity: 2, unit_price: 3.75 },
  { id: 10, visit_id: 4, menu_item_id: 1, quantity: 1, unit_price: 18.99 },
  { id: 11, visit_id: 4, menu_item_id: 6, quantity: 1, unit_price: 22.00 },
  { id: 12, visit_id: 5, menu_item_id: 6, quantity: 2, unit_price: 22.00 },
  { id: 13, visit_id: 5, menu_item_id: 4, quantity: 2, unit_price: 3.50 },
  { id: 14, visit_id: 5, menu_item_id: 5, quantity: 1, unit_price: 6.00 },
  { id: 15, visit_id: 6, menu_item_id: 1, quantity: 1, unit_price: 18.99 },
  { id: 16, visit_id: 6, menu_item_id: 8, quantity: 1, unit_price: 3.75 },
  { id: 17, visit_id: 7, menu_item_id: 3, quantity: 2, unit_price: 4.25 },
  { id: 18, visit_id: 7, menu_item_id: 4, quantity: 1, unit_price: 3.50 },
];