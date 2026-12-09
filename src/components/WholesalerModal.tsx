import { useMemo, useState } from 'react';
import { X, Lock, Check } from 'lucide-react';
import { LICENSES, MAX_STOCKROOM_BOXES, PRODUCTS } from '../game/catalog';
import {
  calculateCartTotal,
  formatRM,
  getEffectiveBoxPrice,
  getProductCounts,
  getShelfCountByCategory,
  roundMoney,
} from '../game/engine';
import type { GameState } from '../game/types';
import { ProductIconSvg, TruckIcon } from './Icons';

interface WholesalerModalProps {
  gameState: GameState;
  onClose: () => void;
  onOrder: (cart: Record<string, number>) => void;
  onPurchaseLicense: (licenseId: string) => void;
}

export function WholesalerModal({
  gameState,
  onClose,
  onOrder,
  onPurchaseLicense,
}: WholesalerModalProps) {
  const [tab, setTab] = useState<'products' | 'licenses'>('products');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visibleProducts = useMemo(
    () =>
      PRODUCTS.filter(
        (p) => !p.licenseId || gameState.unlockedLicenses.includes(p.licenseId),
      ),
    [gameState.unlockedLicenses],
  );

  const { totalCost, totalBoxes } = useMemo(
    () => calculateCartTotal(cart, gameState.discountedProductIds),
    [cart, gameState.discountedProductIds],
  );

  const remainingCash = roundMoney(gameState.cash - totalCost);
  const freeStockSpace = MAX_STOCKROOM_BOXES - gameState.stockroom.length;

  const adjustQty = (productId: string, delta: number) => {
    setErrorMsg(null);
    setCart((prev) => {
      const current = prev[productId] ?? 0;
      const next = Math.max(0, Math.min(10, current + delta));
      return { ...prev, [productId]: next };
    });
  };

  const handleFillCart = () => {
    setErrorMsg(null);
    const next: Record<string, number> = {};
    let runningCost = 0;
    let boxes = 0;
    for (const p of visibleProducts) {
      const price = getEffectiveBoxPrice(p, gameState.discountedProductIds);
      if (runningCost + price <= gameState.cash && boxes + 1 <= freeStockSpace) {
        next[p.id] = 1;
        runningCost = roundMoney(runningCost + price);
        boxes += 1;
      }
    }
    setCart(next);
  };

  const handleSubmitOrder = () => {
    if (totalBoxes <= 0) {
      setErrorMsg('Sila tambah sekurang-kurangnya 1 kotak ke dalam troli.');
      return;
    }
    if (totalBoxes > freeStockSpace) {
      setErrorMsg(`Ruang stor hanya tinggal ${freeStockSpace} kotak.`);
      return;
    }
    if (remainingCash < 0) {
      setErrorMsg('Baki tunai tidak mencukupi untuk pesanan ini.');
      return;
    }
    onOrder(cart);
    setCart({});
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#3A281E]/45 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wholesaler-heading"
    >
      <div className="cozy-panel relative w-full max-w-[960px] max-h-[90vh] flex flex-col px-4 sm:px-6 pt-9 pb-4">
        {/* Golden Ribbon Header (exact match to Screenshot 2) */}
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-[94%] flex items-center justify-between gap-2 bg-gradient-to-b from-[#FDE084] to-[#E9B43B] border-[3px] border-[#966619] rounded-2xl px-4 py-2 shadow-[0_5px_0_rgba(122,78,16,0.3)]">
          <div className="flex items-center gap-2.5">
            <TruckIcon size={36} />
            <h2
              id="wholesaler-heading"
              className="font-display font-bold text-xl sm:text-2xl text-white text-outline-dark whitespace-nowrap"
            >
              Pemborong
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab(tab === 'products' ? 'licenses' : 'products')}
              className={`cozy-btn px-4 py-1 text-sm whitespace-nowrap ${
                tab === 'licenses' ? 'cozy-btn-mint' : 'cozy-btn-purple'
              }`}
            >
              {tab === 'licenses' ? 'Barangan' : 'Lesen'}
            </button>

            <div className="hidden sm:flex items-center cozy-hud-pill px-4 py-1 text-xs sm:text-sm font-extrabold text-[#5A3E2E] tabular-nums whitespace-nowrap">
              Stor {gameState.stockroom.length}/{MAX_STOCKROOM_BOXES} kotak
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pemborong"
            className="cozy-btn cozy-btn-coral w-10 h-10 rounded-full shrink-0"
          >
            <X className="w-5 h-5 stroke-[3]" />
          </button>
        </div>

        {/* Body Content */}
        {tab === 'products' ? (
          <>
            <div className="overflow-y-auto cozy-scroll pr-1 mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleProducts.map((prod) => {
                const isDiscounted = gameState.discountedProductIds.includes(prod.id);
                const boxPrice = getEffectiveBoxPrice(prod, gameState.discountedProductIds);
                const counts = getProductCounts(gameState, prod.id);
                const hasMatchingShelf =
                  getShelfCountByCategory(gameState, prod.shelfCategory) > 0;
                const qty = cart[prod.id] ?? 0;

                return (
                  <div
                    key={prod.id}
                    className="relative bg-[#FFF4EB] border-2 border-[#E7CFC0] rounded-[22px] p-3 flex flex-col justify-between gap-2 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-16 h-16 rounded-2xl bg-[#FFFDF9] border border-[#EED9C7] flex items-center justify-center shrink-0">
                        <ProductIconSvg
                          productId={prod.id}
                          primaryColor={prod.primaryColor}
                          secondaryColor={prod.secondaryColor}
                          shape={prod.shape}
                          size={50}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-1.5">
                          <h3 className="font-display font-bold text-base text-[#4A3528] truncate">
                            {prod.name}
                          </h3>
                          <span className="font-display font-bold text-sm text-[#E05848] tabular-nums">
                            {formatRM(boxPrice)}
                          </span>
                          <span className="text-xs font-bold text-[#8E7464] tabular-nums">
                            · {prod.piecesPerBox} unit
                          </span>
                        </div>

                        {!hasMatchingShelf ? (
                          <p className="text-xs font-extrabold text-[#DF5448] mt-0.5 leading-snug">
                            Perlukan rak: {prod.shelfNameHint}
                          </p>
                        ) : (
                          <p className="text-xs font-bold text-[#3D9169] mt-0.5 leading-snug">
                            Sesuai untuk {prod.shelfNameHint}
                          </p>
                        )}

                        <p className="text-xs font-bold text-[#5E4638] mt-1 tabular-nums">
                          Stor <span className="font-extrabold">{counts.inStockroomBoxes}</span> · Di rak{' '}
                          <span className="font-extrabold">{counts.onShelves}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      {isDiscounted ? (
                        <span className="inline-block -rotate-2 bg-[#4BC48B] text-white font-display font-bold text-[11px] px-2.5 py-0.5 rounded-full shadow-sm">
                          25% DISKAUN
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-[#9C7F6D] tabular-nums">
                          Jual ~{formatRM(gameState.retailPrices[prod.id] ?? prod.suggestedRetailPrice)}/unit
                        </span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adjustQty(prod.id, -1)}
                          disabled={qty <= 0}
                          aria-label={`Kurangkan kotak ${prod.name}`}
                          className="cozy-btn cozy-btn-cream w-9 h-9 text-lg leading-none"
                        >
                          −
                        </button>
                        <span
                          className="font-display font-bold text-lg w-6 text-center tabular-nums text-[#4A3528]"
                          data-testid={`qty-${prod.id}`}
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQty(prod.id, 1)}
                          aria-label={`Tambah kotak ${prod.name}`}
                          className="cozy-btn cozy-btn-mint w-9 h-9 text-lg leading-none"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <p className="text-center text-xs sm:text-sm font-extrabold text-[#D94235] mt-2">
                {errorMsg}
              </p>
            )}

            {/* Footer Action Strip (matching Screenshot 2) */}
            <div className="mt-3 pt-3 border-t-2 border-[#ECD9C6] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleFillCart}
                className="cozy-btn cozy-btn-mint px-6 py-2.5 text-base sm:text-lg whitespace-nowrap"
              >
                Penuhkan Troli
              </button>

              <div className="text-center flex-1 min-w-[180px]">
                <p className="font-display font-bold text-xl sm:text-2xl text-[#4A3528] tabular-nums">
                  Jumlah {formatRM(totalCost)}
                </p>
                <p
                  className={`text-xs sm:text-sm font-extrabold tabular-nums ${
                    remainingCash < 0 ? 'text-[#D94235]' : 'text-[#7C604D]'
                  }`}
                >
                  Anda ada {formatRM(gameState.cash)} · Baki {formatRM(Math.max(0, remainingCash))}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={totalBoxes <= 0 || remainingCash < 0}
                className="cozy-btn cozy-btn-coral px-9 py-2.5 text-base sm:text-lg whitespace-nowrap"
              >
                Pesan
              </button>
            </div>
          </>
        ) : (
          /* Licenses Tab */
          <div className="overflow-y-auto cozy-scroll mt-5 space-y-3 pb-2">
            <p className="text-sm font-bold text-[#7A5E4B]">
              Beli lesen produk untuk membuka lebih banyak barangan baharu di Pemborong!
            </p>
            {LICENSES.map((lic) => {
              const owned = gameState.unlockedLicenses.includes(lic.id);
              const levelLocked = gameState.level < lic.unlockLevel;
              const canBuy = !owned && !levelLocked && gameState.cash >= lic.price;

              return (
                <div
                  key={lic.id}
                  className="bg-[#FFF4EB] border-2 border-[#E6CBB8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#4A3528]">
                      {lic.name}
                    </h3>
                    <p className="text-sm font-bold text-[#7D6150]">{lic.description}</p>
                    <p className="text-xs font-extrabold text-[#9A7A66] mt-1 tabular-nums">
                      Syarat: Tahap {lic.unlockLevel} · Harga {formatRM(lic.price)}
                    </p>
                  </div>

                  {owned ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#DCF5E7] text-[#287852] font-display font-bold text-sm">
                      <Check className="w-4 h-4 stroke-[3]" /> Dimiliki
                    </span>
                  ) : levelLocked ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFE3D7] text-[#7D6555] font-display font-bold text-sm">
                      <Lock className="w-4 h-4" /> Tahap {lic.unlockLevel}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onPurchaseLicense(lic.id)}
                      className="cozy-btn cozy-btn-purple px-5 py-2 text-sm tabular-nums"
                    >
                      Beli {formatRM(lic.price)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
