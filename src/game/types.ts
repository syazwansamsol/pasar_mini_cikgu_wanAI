export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ShopMode = 'overview' | 'edit' | 'till';

export type DayPhase = 'prep' | 'open' | 'summary';

export type ActiveModal =
  | 'none'
  | 'cat-setup'
  | 'wholesaler'
  | 'notebook'
  | 'daily-bonus'
  | 'missions'
  | 'settings';

export type ShelfCategory = 'wooden' | 'candy' | 'fridge' | 'produce' | 'bread';

export type ShelfTypeId =
  | 'wooden_shelf'
  | 'candy_stand'
  | 'wide_shelf'
  | 'fridge'
  | 'produce_stand'
  | 'bread_rack';

export interface CatCoat {
  id: string;
  label: string;
  bodyHex: string;
  secondaryHex: string;
  earInnerHex: string;
  stripeHex: string;
  collarHex: string;
  pattern: 'stripes' | 'solid' | 'tuxedo' | 'calico' | 'siamese' | 'split';
}

export interface ShelfType {
  id: ShelfTypeId;
  name: string;
  category: ShelfCategory;
  price: number;
  unlockLevel: number;
  maxStock: number;
  width: number;
  depth: number;
  height: number;
  accentHex: string;
  description: string;
}

export interface FloorSlot {
  id: string;
  label: string;
  x: number;
  z: number;
  rotY: number;
  zone: 'wall' | 'center';
}

export interface PlacedShelf {
  id: string;
  slotId: string;
  typeId: ShelfTypeId;
  productId: string | null;
  quantity: number;
}

export interface ProductDef {
  id: string;
  name: string;
  shelfCategory: ShelfCategory;
  shelfNameHint: string;
  boxPrice: number;
  piecesPerBox: number;
  suggestedRetailPrice: number;
  licenseId: string | null;
  primaryColor: string;
  secondaryColor: string;
  shape: 'bag' | 'box' | 'can' | 'bottle' | 'pastry' | 'fruit';
}

export interface LicenseDef {
  id: string;
  name: string;
  description: string;
  price: number;
  unlockLevel: number;
  productIds: string[];
}

export interface StockBox {
  id: string;
  productId: string;
  pieces: number;
}

export interface CustomerItem {
  id: string;
  productId: string;
  price: number;
  scanned: boolean;
}

export type CustomerStage =
  | 'entering'
  | 'browsing'
  | 'queuing'
  | 'at-till'
  | 'leaving';

export interface Customer {
  id: string;
  name: string;
  seed: number;
  shirtHex: string;
  hairHex: string;
  skinHex: string;
  stage: CustomerStage;
  targetShelfId: string | null;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  items: CustomerItem[];
  paymentMethod: 'cash' | 'card';
  cashTendered: number;
  totalAmount: number;
  happy: boolean;
  moodText?: string;
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCash: number;
  rewardXp: number;
  metric:
    | 'shelvesPlaced'
    | 'boxesOrdered'
    | 'itemsRestocked'
    | 'customersServed'
    | 'catPets'
    | 'revenueEarned';
}

export interface DailyStats {
  customersServed: number;
  customersMissed: number;
  revenue: number;
  wholesaleSpent: number;
  xpEarned: number;
  itemsSold: number;
}

export interface GameState {
  shopName: string;
  phase: GamePhase;
  shopMode: ShopMode;
  dayPhase: DayPhase;
  activeModal: ActiveModal;
  hasCompletedCatSetup: boolean;
  catName: string;
  catCoatId: string;
  catHappiness: number;
  catPetsTotal: number;
  catDialogue: string | null;
  cash: number;
  day: number;
  clockMinutes: number; // 480 (08:00) to 1080 (18:00)
  level: number;
  xp: number;
  rating: number;
  placedShelves: PlacedShelf[];
  stockroom: StockBox[];
  unlockedLicenses: string[];
  retailPrices: Record<string, number>;
  discountedProductIds: string[];
  customers: Customer[];
  dailyStats: DailyStats;
  lifetimeStats: {
    shelvesPlaced: number;
    boxesOrdered: number;
    itemsRestocked: number;
    customersServed: number;
    revenueEarned: number;
  };
  claimedMissionIds: string[];
  lastDailyBonusDay: number;
  muted: boolean;
}
