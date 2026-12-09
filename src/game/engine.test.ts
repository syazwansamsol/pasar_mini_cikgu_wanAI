import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotal,
  claimDailyBonus,
  claimMissionReward,
  completeCustomerCheckout,
  createInitialState,
  finishBusinessDay,
  pickItemsFromShelvesForCustomer,
  placeShelf,
  placeWholesaleOrder,
  purchaseLicense,
  removeShelf,
  restockFromStockroom,
  scanCustomerItem,
  spawnCustomer,
  startBusinessDay,
  startNextDay,
} from './engine';

test('initial state boots with RM 400.00, Day 1, rating 3.5 and Day 1 discounts', () => {
  const s = createInitialState();
  assert.equal(s.cash, 400);
  assert.equal(s.day, 1);
  assert.equal(s.rating, 3.5);
  assert.equal(s.phase, 'title');
  assert.deepEqual(s.discountedProductIds, ['gula', 'garam', 'kacang']);
});

test('placing a Wooden Shelf deducts RM 150, adds shelf, and prevents double-occupancy', () => {
  const s0 = createInitialState({ autostart: true });
  const r1 = placeShelf(s0, 'wall-r1', 'wooden_shelf');
  assert.equal(r1.ok, true);
  assert.equal(r1.state.cash, 250);
  assert.equal(r1.state.placedShelves.length, 1);

  const rDup = placeShelf(r1.state, 'wall-r1', 'wooden_shelf');
  assert.equal(rDup.ok, false);

  const rRemove = removeShelf(r1.state, r1.shelfId!);
  assert.equal(rRemove.ok, true);
  assert.equal(rRemove.state.placedShelves.length, 0);
  assert.equal(rRemove.state.cash, 355); // 250 + 70% of 150 (105)
});

test('wholesaler cart applies 25% discount on gula, garam, kacang and matches reference RM 108.75', () => {
  const s0 = createInitialState({ autostart: true });
  const cart = {
    pasta: 1,
    beras: 1,
    tepung: 1,
    gula: 1,
    garam: 1,
    kacang: 1,
  };
  const { totalCost, totalBoxes } = calculateCartTotal(cart, s0.discountedProductIds);
  assert.equal(totalBoxes, 6);
  // 22 + 22 + 22 + 16.50 + 12.75 + 13.50 = 108.75
  assert.equal(totalCost, 108.75);

  const order = placeWholesaleOrder(s0, cart);
  assert.equal(order.ok, true);
  assert.equal(order.boxesAdded, 6);
  assert.equal(order.state.cash, 291.25);
  assert.equal(order.state.stockroom.length, 6);
});

test('restocking moves pieces from stockroom boxes onto compatible wooden shelf', () => {
  let s = createInitialState({ autostart: true });
  s = placeShelf(s, 'wall-r1', 'wooden_shelf').state;
  s = placeWholesaleOrder(s, { pasta: 2 }).state; // 24 pcs total
  assert.equal(s.stockroom.length, 2);

  const res = restockFromStockroom(s);
  assert.equal(res.itemsPlaced, 24);
  assert.equal(res.state.stockroom.length, 0);
  assert.equal(res.state.placedShelves[0].productId, 'pasta');
  assert.equal(res.state.placedShelves[0].quantity, 24);
});

test('full checkout flow scans items, validates cash change, awards cash & XP, and advances mission', () => {
  let s = createInitialState({ autostart: true });
  s = placeShelf(s, 'wall-r1', 'wooden_shelf').state;
  s = placeWholesaleOrder(s, { pasta: 1 }).state;
  s = restockFromStockroom(s).state;
  s = startBusinessDay(s).state;
  assert.equal(s.dayPhase, 'open');

  const spawned = spawnCustomer(s, () => 0.1); // deterministic: card or cash
  s = spawned.state;
  const custId = spawned.customer!.id;

  s = pickItemsFromShelvesForCustomer(s, custId, () => 0.5);
  const cust = s.customers.find((c) => c.id === custId)!;
  assert.ok(cust.items.length >= 1);
  assert.equal(cust.stage, 'at-till');

  // Cannot complete before scanning
  const early = completeCustomerCheckout(s, custId);
  assert.equal(early.ok, false);

  // Scan all items
  for (const item of cust.items) {
    s = scanCustomerItem(s, custId, item.id);
  }

  const cashBefore = s.cash;
  const expectedChange =
    cust.paymentMethod === 'cash'
      ? Math.round((cust.cashTendered - cust.totalAmount) * 100) / 100
      : undefined;

  // Reject wrong change if cash
  if (cust.paymentMethod === 'cash') {
    const bad = completeCustomerCheckout(s, custId, (expectedChange ?? 0) + 5);
    assert.equal(bad.ok, false);
  }

  const done = completeCustomerCheckout(s, custId, expectedChange);
  assert.equal(done.ok, true);
  assert.ok(done.state.cash > cashBefore);
  assert.equal(done.state.dailyStats.customersServed, 1);
  assert.equal(done.state.lifetimeStats.customersServed, 1);

  // First shelf mission should be claimable
  const mClaim = claimMissionReward(done.state, 'mission_first_shelf');
  assert.equal(mClaim.ok, true);
  assert.ok(mClaim.state.cash > done.state.cash);
});

test('licenses, daily bonus, and next-day rollover work cleanly', () => {
  let s = createInitialState({ autostart: true });
  const licRes = purchaseLicense(s, 'license_snacks');
  assert.equal(licRes.ok, true);
  assert.ok(licRes.state.unlockedLicenses.includes('license_snacks'));

  const bonus1 = claimDailyBonus(licRes.state);
  assert.equal(bonus1.ok, true);
  assert.equal(bonus1.reward, 50); // 35 + 1*15

  // Cannot claim twice on same day
  const bonusDup = claimDailyBonus(bonus1.state);
  assert.equal(bonusDup.ok, false);

  const summary = finishBusinessDay(bonus1.state);
  assert.equal(summary.dayPhase, 'summary');

  const day2 = startNextDay(summary);
  assert.equal(day2.day, 2);
  assert.equal(day2.dayPhase, 'prep');
  assert.equal(day2.dailyStats.revenue, 0);
});
