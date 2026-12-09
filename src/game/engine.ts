import {
  CAT_COATS,
  CUSTOMER_NAMES,
  CUSTOMER_PALETTE,
  DEFAULT_SHOP_NAME,
  FLOOR_SLOTS,
  LICENSES,
  MAX_STOCKROOM_BOXES,
  MISSIONS,
  PRODUCTS,
  SHELF_TYPES,
  XP_PER_LEVEL,
} from './catalog';
import type {
  Customer,
  CustomerItem,
  GameState,
  PlacedShelf,
  ProductDef,
  ShelfTypeId,
} from './types';

const STORAGE_KEY = 'pasar_mini_cikgu_syazwan_v1';

export function roundMoney(val: number): number {
  return Math.round(val * 100) / 100;
}

export function formatRM(val: number): string {
  return `RM ${val.toFixed(2)}`;
}

export function formatClock(minutes: number): string {
  const clamped = Math.max(480, Math.min(1080, Math.floor(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getProductById(id: string): ProductDef | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getShelfTypeById(id: ShelfTypeId) {
  return SHELF_TYPES.find((s) => s.id === id);
}

export function getCatCoatById(id: string) {
  return CAT_COATS.find((c) => c.id === id) ?? CAT_COATS[0];
}

export function getEffectiveBoxPrice(
  product: ProductDef,
  discountedProductIds: string[],
): number {
  const isDiscounted = discountedProductIds.includes(product.id);
  return roundMoney(isDiscounted ? product.boxPrice * 0.75 : product.boxPrice);
}

export function getXpProgress(xp: number, level: number): {
  currentLevelXp: number;
  neededXp: number;
  ratio: number;
} {
  const baseForLevel = (level - 1) * XP_PER_LEVEL;
  const currentLevelXp = Math.max(0, xp - baseForLevel);
  const neededXp = XP_PER_LEVEL;
  return {
    currentLevelXp,
    neededXp,
    ratio: Math.min(1, currentLevelXp / neededXp),
  };
}

export function applyXp(
  currentXp: number,
  currentLevel: number,
  deltaXp: number,
): { xp: number; level: number; leveledUp: boolean } {
  const nextXp = currentXp + Math.max(0, Math.round(deltaXp));
  const nextLevel = Math.max(1, Math.floor(nextXp / XP_PER_LEVEL) + 1);
  return {
    xp: nextXp,
    level: nextLevel,
    leveledUp: nextLevel > currentLevel,
  };
}

export function getDailyDiscountsForDay(day: number): string[] {
  // Day 1 matches reference screenshot (last 3 starter items: gula, garam, kacang)
  if (day === 1) return ['gula', 'garam', 'kacang'];
  const allIds = PRODUCTS.map((p) => p.id);
  const picked: string[] = [];
  for (let i = 0; i < 3; i++) {
    picked.push(allIds[(day * 3 + i * 2) % allIds.length]);
  }
  return picked;
}

export function createInitialState(options?: { autostart?: boolean }): GameState {
  const retailPrices: Record<string, number> = {};
  for (const p of PRODUCTS) {
    retailPrices[p.id] = p.suggestedRetailPrice;
  }
  const autostart = Boolean(options?.autostart);

  return {
    shopName: DEFAULT_SHOP_NAME,
    phase: autostart ? 'playing' : 'title',
    shopMode: 'overview',
    dayPhase: 'prep',
    activeModal: 'none',
    hasCompletedCatSetup: autostart,
    catName: 'Comel',
    catCoatId: 'klasik',
    catHappiness: 85,
    catPetsTotal: 0,
    catDialogue: autostart
      ? 'Selamat datang ke Pasar Mini Cikgu Syazwan Samsol! Klik Ubahsuai untuk letak rak kayu pertama anda.'
      : null,
    cash: 400.0,
    day: 1,
    clockMinutes: 540, // 09:00
    level: 1,
    xp: 0,
    rating: 3.5,
    placedShelves: [],
    stockroom: [],
    unlockedLicenses: [],
    retailPrices,
    discountedProductIds: getDailyDiscountsForDay(1),
    customers: [],
    dailyStats: {
      customersServed: 0,
      customersMissed: 0,
      revenue: 0,
      wholesaleSpent: 0,
      xpEarned: 0,
      itemsSold: 0,
    },
    lifetimeStats: {
      shelvesPlaced: 0,
      boxesOrdered: 0,
      itemsRestocked: 0,
      customersServed: 0,
      revenueEarned: 0,
    },
    claimedMissionIds: [],
    lastDailyBonusDay: 0,
    muted: false,
  };
}

export function getShelfCountByCategory(state: GameState, category: string): number {
  return state.placedShelves.filter((s) => {
    const def = getShelfTypeById(s.typeId);
    return def?.category === category;
  }).length;
}

export function getProductCounts(
  state: GameState,
  productId: string,
): { inStockroomBoxes: number; inStockroomPieces: number; onShelves: number } {
  let inStockroomBoxes = 0;
  let inStockroomPieces = 0;
  for (const b of state.stockroom) {
    if (b.productId === productId) {
      inStockroomBoxes += 1;
      inStockroomPieces += b.pieces;
    }
  }
  let onShelves = 0;
  for (const s of state.placedShelves) {
    if (s.productId === productId) {
      onShelves += s.quantity;
    }
  }
  return { inStockroomBoxes, inStockroomPieces, onShelves };
}

export function placeShelf(
  state: GameState,
  slotId: string,
  shelfTypeId: ShelfTypeId,
): { state: GameState; ok: boolean; error?: string; shelfId?: string } {
  const slot = FLOOR_SLOTS.find((s) => s.id === slotId);
  if (!slot) return { state, ok: false, error: 'Slot lantai tidak sah.' };

  if (state.placedShelves.some((s) => s.slotId === slotId)) {
    return { state, ok: false, error: 'Slot ini sudah mempunyai rak.' };
  }

  const shelfDef = getShelfTypeById(shelfTypeId);
  if (!shelfDef) return { state, ok: false, error: 'Jenis rak tidak ditemui.' };

  if (state.level < shelfDef.unlockLevel) {
    return {
      state,
      ok: false,
      error: `Perlukan Tahap ${shelfDef.unlockLevel} untuk membuka ${shelfDef.name}.`,
    };
  }

  if (state.cash < shelfDef.price) {
    return { state, ok: false, error: 'Wang tidak mencukupi untuk membeli rak ini.' };
  }

  const shelfId = `shelf_${Date.now().toString(36)}_${state.placedShelves.length + 1}`;
  const nextShelf: PlacedShelf = {
    id: shelfId,
    slotId,
    typeId: shelfTypeId,
    productId: null,
    quantity: 0,
  };

  const nextShelvesCount = state.lifetimeStats.shelvesPlaced + 1;
  const xpRes = applyXp(state.xp, state.level, 15);

  return {
    ok: true,
    shelfId,
    state: {
      ...state,
      cash: roundMoney(state.cash - shelfDef.price),
      placedShelves: [...state.placedShelves, nextShelf],
      xp: xpRes.xp,
      level: xpRes.level,
      lifetimeStats: {
        ...state.lifetimeStats,
        shelvesPlaced: nextShelvesCount,
      },
      catDialogue:
        nextShelvesCount === 1
          ? `Cantik! ${shelfDef.name} dah siap dipasang. Sekarang tekan Pemborong untuk pesan barangan!`
          : state.catDialogue,
    },
  };
}

export function removeShelf(
  state: GameState,
  shelfId: string,
): { state: GameState; ok: boolean; refund: number } {
  const target = state.placedShelves.find((s) => s.id === shelfId);
  if (!target) return { state, ok: false, refund: 0 };

  const def = getShelfTypeById(target.typeId);
  const refund = def ? roundMoney(def.price * 0.7) : 0;

  // Return remaining shelf stock as a stockroom box if space allows
  const nextStockroom = [...state.stockroom];
  if (target.productId && target.quantity > 0 && nextStockroom.length < MAX_STOCKROOM_BOXES) {
    nextStockroom.push({
      id: `box_return_${Date.now().toString(36)}`,
      productId: target.productId,
      pieces: target.quantity,
    });
  }

  return {
    ok: true,
    refund,
    state: {
      ...state,
      cash: roundMoney(state.cash + refund),
      placedShelves: state.placedShelves.filter((s) => s.id !== shelfId),
      stockroom: nextStockroom,
    },
  };
}

export function calculateCartTotal(
  cart: Record<string, number>,
  discountedProductIds: string[],
): { totalCost: number; totalBoxes: number } {
  let totalCost = 0;
  let totalBoxes = 0;
  for (const [productId, qty] of Object.entries(cart)) {
    if (qty <= 0) continue;
    const prod = getProductById(productId);
    if (!prod) continue;
    totalCost += getEffectiveBoxPrice(prod, discountedProductIds) * qty;
    totalBoxes += qty;
  }
  return { totalCost: roundMoney(totalCost), totalBoxes };
}

export function placeWholesaleOrder(
  state: GameState,
  cart: Record<string, number>,
): { state: GameState; ok: boolean; error?: string; boxesAdded: number } {
  const { totalCost, totalBoxes } = calculateCartTotal(cart, state.discountedProductIds);

  if (totalBoxes <= 0) {
    return { state, ok: false, error: 'Sila pilih sekurang-kurangnya 1 kotak.', boxesAdded: 0 };
  }

  if (state.stockroom.length + totalBoxes > MAX_STOCKROOM_BOXES) {
    return {
      state,
      ok: false,
      error: `Stor penuh! Maksimum ${MAX_STOCKROOM_BOXES} kotak sahaja.`,
      boxesAdded: 0,
    };
  }

  if (state.cash < totalCost) {
    return { state, ok: false, error: 'Baki tunai tidak mencukupi.', boxesAdded: 0 };
  }

  const newBoxes = [...state.stockroom];
  let seq = 0;
  for (const [productId, qty] of Object.entries(cart)) {
    const prod = getProductById(productId);
    if (!prod || qty <= 0) continue;
    if (prod.licenseId && !state.unlockedLicenses.includes(prod.licenseId)) continue;
    for (let i = 0; i < qty; i++) {
      seq += 1;
      newBoxes.push({
        id: `box_${Date.now().toString(36)}_${seq}_${productId}`,
        productId,
        pieces: prod.piecesPerBox,
      });
    }
  }

  return {
    ok: true,
    boxesAdded: totalBoxes,
    state: {
      ...state,
      cash: roundMoney(state.cash - totalCost),
      stockroom: newBoxes,
      dailyStats: {
        ...state.dailyStats,
        wholesaleSpent: roundMoney(state.dailyStats.wholesaleSpent + totalCost),
      },
      lifetimeStats: {
        ...state.lifetimeStats,
        boxesOrdered: state.lifetimeStats.boxesOrdered + totalBoxes,
      },
      catDialogue:
        state.placedShelves.length > 0
          ? 'Kotak sudah sampai di palet kayu! Klik Susun Stok atau klik rak untuk menyusun barangan.'
          : 'Kotak sudah tiba di stor! Jangan lupa pasang Rak Kayu di Ubahsuai dahulu.',
    },
  };
}

export function restockFromStockroom(
  state: GameState,
  targetShelfId?: string,
): { state: GameState; itemsPlaced: number; message: string } {
  if (state.stockroom.length === 0) {
    return { state, itemsPlaced: 0, message: 'Tiada kotak di stor. Pesan di Pemborong dahulu.' };
  }
  if (state.placedShelves.length === 0) {
    return { state, itemsPlaced: 0, message: 'Pasang rak di Ubahsuai terlebih dahulu.' };
  }

  const shelves = state.placedShelves.map((s) => ({ ...s }));
  const remainingBoxes = state.stockroom.map((b) => ({ ...b }));
  let itemsPlaced = 0;

  const candidateIndices = targetShelfId
    ? shelves.map((s, idx) => (s.id === targetShelfId ? idx : -1)).filter((i) => i >= 0)
    : shelves.map((_, idx) => idx);

  for (const shelfIdx of candidateIndices) {
    const shelf = shelves[shelfIdx];
    const shelfDef = getShelfTypeById(shelf.typeId);
    if (!shelfDef) continue;

    for (let bi = 0; bi < remainingBoxes.length; bi++) {
      const box = remainingBoxes[bi];
      if (box.pieces <= 0) continue;
      const prod = getProductById(box.productId);
      if (!prod || prod.shelfCategory !== shelfDef.category) continue;

      if (shelf.productId !== null && shelf.productId !== prod.id && shelf.quantity > 0) {
        continue;
      }

      const space = shelfDef.maxStock - shelf.quantity;
      if (space <= 0) break;

      const take = Math.min(space, box.pieces);
      shelf.productId = prod.id;
      shelf.quantity += take;
      box.pieces -= take;
      itemsPlaced += take;
    }
  }

  const cleanedBoxes = remainingBoxes.filter((b) => b.pieces > 0);
  if (itemsPlaced === 0) {
    return {
      state,
      itemsPlaced: 0,
      message: 'Rak sudah penuh atau tiada jenis rak yang sepadan dengan kotak di stor.',
    };
  }

  const xpRes = applyXp(state.xp, state.level, Math.min(25, Math.ceil(itemsPlaced / 3)));

  return {
    itemsPlaced,
    message: `${itemsPlaced} unit barangan berjaya disusun ke atas rak!`,
    state: {
      ...state,
      placedShelves: shelves,
      stockroom: cleanedBoxes,
      xp: xpRes.xp,
      level: xpRes.level,
      lifetimeStats: {
        ...state.lifetimeStats,
        itemsRestocked: state.lifetimeStats.itemsRestocked + itemsPlaced,
      },
      catDialogue:
        state.dayPhase === 'prep'
          ? 'Rak sudah penuh dan kemas! Tekan butang hijau Buka di atas untuk mula menerima pelanggan.'
          : state.catDialogue,
    },
  };
}

export function purchaseLicense(
  state: GameState,
  licenseId: string,
): { state: GameState; ok: boolean; error?: string } {
  const lic = LICENSES.find((l) => l.id === licenseId);
  if (!lic) return { state, ok: false, error: 'Lesen tidak ditemui.' };
  if (state.unlockedLicenses.includes(licenseId)) {
    return { state, ok: false, error: 'Lesen sudah dimiliki.' };
  }
  if (state.level < lic.unlockLevel) {
    return { state, ok: false, error: `Perlukan Tahap ${lic.unlockLevel}.` };
  }
  if (state.cash < lic.price) {
    return { state, ok: false, error: 'Wang tidak mencukupi.' };
  }

  const xpRes = applyXp(state.xp, state.level, 35);
  return {
    ok: true,
    state: {
      ...state,
      cash: roundMoney(state.cash - lic.price),
      unlockedLicenses: [...state.unlockedLicenses, licenseId],
      xp: xpRes.xp,
      level: xpRes.level,
    },
  };
}

export function updateProductRetailPrice(
  state: GameState,
  productId: string,
  newPrice: number,
): GameState {
  const prod = getProductById(productId);
  if (!prod) return state;
  const clamped = roundMoney(Math.max(0.5, Math.min(prod.suggestedRetailPrice * 2.5, newPrice)));
  return {
    ...state,
    retailPrices: {
      ...state.retailPrices,
      [productId]: clamped,
    },
  };
}

export function getTotalStockOnShelves(state: GameState): number {
  return state.placedShelves.reduce((sum, s) => sum + s.quantity, 0);
}

export function startBusinessDay(state: GameState): {
  state: GameState;
  ok: boolean;
  warning?: string;
} {
  if (state.dayPhase === 'open') return { state, ok: true };
  const totalStock = getTotalStockOnShelves(state);
  const warning =
    totalStock === 0
      ? 'Rak masih kosong! Pelanggan mungkin kecewa jika tiada barangan.'
      : undefined;

  return {
    ok: true,
    warning,
    state: {
      ...state,
      dayPhase: 'open',
      clockMinutes: 540, // 09:00
      shopMode: 'overview',
      activeModal: 'none',
      catDialogue:
        totalStock > 0
          ? 'Kedai dah dibuka! Apabila pelanggan beratur di kaunter, klik butang Kaunter untuk imbas barangan.'
          : 'Kedai dibuka! Cepat letak rak & susun stok supaya pelanggan gembira.',
    },
  };
}

export function computeRealisticCashTendered(total: number): number {
  const rounded = Math.ceil(total);
  if (rounded <= 5) return 5;
  if (rounded <= 10) return 10;
  if (rounded <= 20) return 20;
  if (rounded <= 50) return 50;
  return Math.ceil(total / 10) * 10;
}

export function spawnCustomer(
  state: GameState,
  rng: () => number = Math.random,
): { state: GameState; customer: Customer | null } {
  const stockedShelves = state.placedShelves.filter(
    (s) => s.productId !== null && s.quantity > 0,
  );
  const seed = Math.floor(rng() * 100000);
  const name = CUSTOMER_NAMES[seed % CUSTOMER_NAMES.length];
  const shirtHex = CUSTOMER_PALETTE.shirts[seed % CUSTOMER_PALETTE.shirts.length];
  const hairHex = CUSTOMER_PALETTE.hair[(seed >> 2) % CUSTOMER_PALETTE.hair.length];
  const skinHex = CUSTOMER_PALETTE.skin[(seed >> 4) % CUSTOMER_PALETTE.skin.length];

  const targetShelf =
    stockedShelves.length > 0
      ? stockedShelves[Math.floor(rng() * stockedShelves.length)]
      : null;

  const customer: Customer = {
    id: `cust_${Date.now().toString(36)}_${seed}`,
    name,
    seed,
    shirtHex,
    hairHex,
    skinHex,
    stage: 'entering',
    targetShelfId: targetShelf ? targetShelf.id : null,
    x: 0.2,
    z: -5.4,
    targetX: 0.2,
    targetZ: -2.4,
    waitTimer: 0,
    items: [],
    paymentMethod: rng() > 0.48 ? 'cash' : 'card',
    cashTendered: 0,
    totalAmount: 0,
    happy: true,
  };

  return {
    customer,
    state: {
      ...state,
      customers: [...state.customers, customer],
    },
  };
}

export function pickItemsFromShelvesForCustomer(
  state: GameState,
  customerId: string,
  rng: () => number = Math.random,
): GameState {
  const shelves = state.placedShelves.map((s) => ({ ...s }));
  const pickedItems: CustomerItem[] = [];
  const desiredCount = 1 + Math.floor(rng() * 3); // 1 to 3 items

  const stockedShelves = shelves.filter((s) => s.productId && s.quantity > 0);
  if (stockedShelves.length === 0) {
    return {
      ...state,
      rating: roundMoney(Math.max(1.0, state.rating - 0.1)),
      dailyStats: {
        ...state.dailyStats,
        customersMissed: state.dailyStats.customersMissed + 1,
      },
      customers: state.customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              stage: 'leaving',
              happy: false,
              moodText: 'Rak kosong!',
              targetX: 0.2,
              targetZ: -6.0,
            }
          : c,
      ),
    };
  }

  for (let i = 0; i < desiredCount; i++) {
    const avail = shelves.filter((s) => s.productId && s.quantity > 0);
    if (avail.length === 0) break;
    const chosen = avail[Math.floor(rng() * avail.length)];
    const prodId = chosen.productId!;
    const prod = getProductById(prodId);
    if (!prod) continue;
    chosen.quantity -= 1;
    if (chosen.quantity === 0) {
      // Keep productId remembered or clear when 0 so restocking is easy
    }
    const price = state.retailPrices[prodId] ?? prod.suggestedRetailPrice;
    pickedItems.push({
      id: `item_${customerId}_${i}_${prodId}`,
      productId: prodId,
      price: roundMoney(price),
      scanned: false,
    });
  }

  const totalAmount = roundMoney(pickedItems.reduce((acc, it) => acc + it.price, 0));
  const cashTendered = computeRealisticCashTendered(totalAmount);

  // Queue position behind till
  const queuedCount = state.customers.filter(
    (c) => c.id !== customerId && (c.stage === 'queuing' || c.stage === 'at-till'),
  ).length;

  return {
    ...state,
    placedShelves: shelves,
    customers: state.customers.map((c) =>
      c.id === customerId
        ? {
            ...c,
            items: pickedItems,
            totalAmount,
            cashTendered,
            stage: queuedCount === 0 ? 'at-till' : 'queuing',
            targetX: -1.75,
            targetZ: -0.6 + queuedCount * 1.15,
            waitTimer: 0,
          }
        : c,
    ),
  };
}

export function scanCustomerItem(
  state: GameState,
  customerId: string,
  itemId: string,
): GameState {
  return {
    ...state,
    customers: state.customers.map((c) => {
      if (c.id !== customerId) return c;
      return {
        ...c,
        items: c.items.map((it) => (it.id === itemId ? { ...it, scanned: true } : it)),
      };
    }),
  };
}

export function completeCustomerCheckout(
  state: GameState,
  customerId: string,
  changeGiven?: number,
): { state: GameState; ok: boolean; error?: string; earned: number } {
  const cust = state.customers.find((c) => c.id === customerId);
  if (!cust) return { state, ok: false, error: 'Tiada pelanggan di kaunter.', earned: 0 };

  const allScanned = cust.items.length > 0 && cust.items.every((it) => it.scanned);
  if (!allScanned) {
    return { state, ok: false, error: 'Sila imbas semua barangan dahulu.', earned: 0 };
  }

  if (cust.paymentMethod === 'cash') {
    const expectedChange = roundMoney(cust.cashTendered - cust.totalAmount);
    if (changeGiven !== undefined && Math.abs(roundMoney(changeGiven) - expectedChange) > 0.015) {
      return {
        state,
        ok: false,
        error: `Baki tidak tepat! Sepatutnya ${formatRM(expectedChange)}.`,
        earned: 0,
      };
    }
  }

  const earned = cust.totalAmount;
  const catTip = state.catHappiness >= 80 ? 0.5 : 0;
  const totalAward = roundMoney(earned + catTip);
  const xpGain = 18 + cust.items.length * 4;
  const xpRes = applyXp(state.xp, state.level, xpGain);
  const nextRating = roundMoney(Math.min(5.0, state.rating + 0.08));

  // Promote next queued customer to at-till
  let promotedOne = false;
  const updatedCustomers = state.customers.map((c) => {
    if (c.id === customerId) {
      return {
        ...c,
        stage: 'leaving' as const,
        happy: true,
        moodText: 'Terima kasih!',
        targetX: 0.2,
        targetZ: -6.0,
      };
    }
    if (!promotedOne && c.stage === 'queuing') {
      promotedOne = true;
      return {
        ...c,
        stage: 'at-till' as const,
        targetX: -1.75,
        targetZ: -0.6,
      };
    }
    return c;
  });

  return {
    ok: true,
    earned: totalAward,
    state: {
      ...state,
      cash: roundMoney(state.cash + totalAward),
      xp: xpRes.xp,
      level: xpRes.level,
      rating: nextRating,
      customers: updatedCustomers,
      dailyStats: {
        ...state.dailyStats,
        customersServed: state.dailyStats.customersServed + 1,
        revenue: roundMoney(state.dailyStats.revenue + totalAward),
        xpEarned: state.dailyStats.xpEarned + xpGain,
        itemsSold: state.dailyStats.itemsSold + cust.items.length,
      },
      lifetimeStats: {
        ...state.lifetimeStats,
        customersServed: state.lifetimeStats.customersServed + 1,
        revenueEarned: roundMoney(state.lifetimeStats.revenueEarned + totalAward),
      },
    },
  };
}

export function petShopCat(state: GameState): GameState {
  const xpRes = applyXp(state.xp, state.level, 5);
  return {
    ...state,
    catHappiness: Math.min(100, state.catHappiness + 10),
    catPetsTotal: state.catPetsTotal + 1,
    xp: xpRes.xp,
    level: xpRes.level,
    catDialogue: `Meow~! ${state.catName} sangat gembira! Pelanggan juga rasa selesa di kedai anda.`,
  };
}

export function finishBusinessDay(state: GameState): GameState {
  return {
    ...state,
    dayPhase: 'summary',
    shopMode: 'overview',
    activeModal: 'none',
    customers: [],
  };
}

export function startNextDay(state: GameState): GameState {
  const nextDay = state.day + 1;
  return {
    ...state,
    day: nextDay,
    dayPhase: 'prep',
    clockMinutes: 540,
    shopMode: 'overview',
    activeModal: 'none',
    customers: [],
    discountedProductIds: getDailyDiscountsForDay(nextDay),
    dailyStats: {
      customersServed: 0,
      customersMissed: 0,
      revenue: 0,
      wholesaleSpent: 0,
      xpEarned: 0,
      itemsSold: 0,
    },
    catDialogue: `Selamat pagi Hari ${nextDay}! Semak promosi 25% diskaun baharu di Pemborong.`,
  };
}

export function getMissionProgress(state: GameState, metric: string): number {
  switch (metric) {
    case 'shelvesPlaced':
      return state.lifetimeStats.shelvesPlaced;
    case 'boxesOrdered':
      return state.lifetimeStats.boxesOrdered;
    case 'itemsRestocked':
      return state.lifetimeStats.itemsRestocked;
    case 'customersServed':
      return state.lifetimeStats.customersServed;
    case 'catPets':
      return state.catPetsTotal;
    case 'revenueEarned':
      return Math.floor(state.lifetimeStats.revenueEarned);
    default:
      return 0;
  }
}

export function claimMissionReward(
  state: GameState,
  missionId: string,
): { state: GameState; ok: boolean } {
  const mission = MISSIONS.find((m) => m.id === missionId);
  if (!mission || state.claimedMissionIds.includes(missionId)) {
    return { state, ok: false };
  }
  const progress = getMissionProgress(state, mission.metric);
  if (progress < mission.target) return { state, ok: false };

  const xpRes = applyXp(state.xp, state.level, mission.rewardXp);
  return {
    ok: true,
    state: {
      ...state,
      cash: roundMoney(state.cash + mission.rewardCash),
      xp: xpRes.xp,
      level: xpRes.level,
      claimedMissionIds: [...state.claimedMissionIds, missionId],
    },
  };
}

export function claimDailyBonus(state: GameState): {
  state: GameState;
  ok: boolean;
  reward: number;
} {
  if (state.lastDailyBonusDay >= state.day) {
    return { state, ok: false, reward: 0 };
  }
  const reward = roundMoney(35 + state.day * 15);
  return {
    ok: true,
    reward,
    state: {
      ...state,
      cash: roundMoney(state.cash + reward),
      lastDailyBonusDay: state.day,
    },
  };
}

export function countUnclaimedCompletedMissions(state: GameState): number {
  return MISSIONS.filter(
    (m) =>
      !state.claimedMissionIds.includes(m.id) &&
      getMissionProgress(state, m.metric) >= m.target,
  ).length;
}

export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    const toPersist = {
      ...state,
      // Always resume cleanly at title or overview without transient active customer walks
      phase: 'title',
      shopMode: 'overview',
      activeModal: 'none',
      dayPhase: state.dayPhase === 'open' ? 'prep' : state.dayPhase,
      customers: [],
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGameState(autostart: boolean): GameState {
  if (typeof window === 'undefined' || autostart) {
    return createInitialState({ autostart });
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState({ autostart: false });
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialState({ autostart: false });
    return {
      ...base,
      ...parsed,
      shopName: DEFAULT_SHOP_NAME,
      phase: 'title',
      shopMode: 'overview',
      activeModal: 'none',
      customers: [],
      retailPrices: {
        ...base.retailPrices,
        ...(parsed.retailPrices ?? {}),
      },
      lifetimeStats: {
        ...base.lifetimeStats,
        ...(parsed.lifetimeStats ?? {}),
      },
      dailyStats: {
        ...base.dailyStats,
        ...(parsed.dailyStats ?? {}),
      },
    };
  } catch {
    return createInitialState({ autostart: false });
  }
}

export function clearSavedGame(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
