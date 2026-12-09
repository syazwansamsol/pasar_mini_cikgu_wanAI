import { useEffect, useState } from 'react';
import { ArrowLeft, CreditCard, Banknote, ScanBarcode, CheckCircle2 } from 'lucide-react';
import { formatRM, getProductById, roundMoney } from '../game/engine';
import type { Customer, GameState } from '../game/types';
import { CoinIcon, ProductIconSvg } from './Icons';

interface TillOverlayProps {
  gameState: GameState;
  activeCustomer: Customer | null;
  queueCount: number;
  onScanItem: (customerId: string, itemId: string) => void;
  onCompletePayment: (customerId: string, changeGiven?: number) => void;
  onBackToOverview: () => void;
}

const RM_DENOMINATIONS = [
  { label: 'RM 20', value: 20, cls: 'bg-[#F8C466] border-[#A8751E] text-[#52340A]' },
  { label: 'RM 10', value: 10, cls: 'bg-[#F5958A] border-[#A63D32] text-white' },
  { label: 'RM 5', value: 5, cls: 'bg-[#7AD4A6] border-[#2C7A54] text-white' },
  { label: 'RM 1', value: 1, cls: 'bg-[#7EC4FF] border-[#2D6FA8] text-white' },
  { label: '50 sen', value: 0.5, cls: 'bg-[#F3E5AB] border-[#A89242] text-[#544618]' },
  { label: '10 sen', value: 0.1, cls: 'bg-[#E2E8F0] border-[#7B8794] text-[#334155]' },
];

export function TillOverlay({
  gameState,
  activeCustomer,
  queueCount,
  onScanItem,
  onCompletePayment,
  onBackToOverview,
}: TillOverlayProps) {
  const [changeGiven, setChangeGiven] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setChangeGiven(0);
    setErrorMsg(null);
  }, [activeCustomer?.id]);

  const allScanned =
    activeCustomer !== null &&
    activeCustomer.items.length > 0 &&
    activeCustomer.items.every((it) => it.scanned);

  const expectedChange = activeCustomer
    ? roundMoney(activeCustomer.cashTendered - activeCustomer.totalAmount)
    : 0;

  const scannedSubtotal = activeCustomer
    ? roundMoney(
        activeCustomer.items
          .filter((it) => it.scanned)
          .reduce((sum, it) => sum + it.price, 0),
      )
    : 0;

  const handleAddChange = (val: number) => {
    setErrorMsg(null);
    setChangeGiven((prev) => roundMoney(prev + val));
  };

  const handleConfirmCash = (exactOverride?: number) => {
    if (!activeCustomer) return;
    const finalChange = exactOverride !== undefined ? exactOverride : changeGiven;
    if (Math.abs(roundMoney(finalChange) - expectedChange) > 0.015) {
      setErrorMsg(`Baki belum tepat! Pelanggan perlukan ${formatRM(expectedChange)}.`);
      return;
    }
    setErrorMsg(null);
    onCompletePayment(activeCustomer.id, finalChange);
  };

  const handleScanNext = () => {
    if (!activeCustomer) return;
    const nextUnscanned = activeCustomer.items.find((it) => !it.scanned);
    if (nextUnscanned) {
      onScanItem(activeCustomer.id, nextUnscanned.id);
    }
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="cozy-btn cozy-btn-cream pointer-events-auto px-5 py-2 text-sm sm:text-base gap-2"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
          Kembali ke Kedai
        </button>

        <div className="cozy-hud-pill px-5 py-1.5 font-display font-bold text-sm sm:text-base text-[#4A3528] tabular-nums">
          Kaunter Bayaran · {queueCount} dalam barisan
        </div>

        <div className="cozy-hud-pill pointer-events-auto flex items-center gap-2 pl-2 pr-4 py-1">
          <CoinIcon size={30} />
          <span className="font-display font-bold text-lg text-[#4A3528] tabular-nums">
            {formatRM(gameState.cash)}
          </span>
        </div>
      </div>

      {/* Bottom-Right POS & Payment Dock (keeps left/center 3D conveyor belt clearly visible!) */}
      <div className="flex items-end justify-end">
        <div className="cozy-panel pointer-events-auto w-full max-w-[440px] p-4 sm:p-5">
          {!activeCustomer ? (
            <div className="text-center py-6 space-y-3">
              <p className="font-display font-bold text-xl text-[#4A3528]">
                Tiada pelanggan di kaunter buat masa ini
              </p>
              <p className="text-sm font-bold text-[#7D6150]">
                {gameState.dayPhase === 'prep'
                  ? 'Susun rak anda dan tekan butang hijau Buka untuk menerima pelanggan!'
                  : 'Pelanggan sedang memilih barangan di rak. Tunggu sebentar ya!'}
              </p>
              <button
                type="button"
                onClick={onBackToOverview}
                className="cozy-btn cozy-btn-mint px-6 py-2 text-base"
              >
                Pantau Kedai
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Customer Header + Digital POS Total */}
              <div className="flex items-center justify-between gap-3 bg-[#2B3D37] text-[#B6F7CE] rounded-2xl px-4 py-3 border-2 border-[#4A685E]">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#84CFA5]">
                    Pelanggan: {activeCustomer.name}
                  </p>
                  <p className="text-xs font-bold text-[#D9FBE6] mt-0.5">
                    {allScanned
                      ? activeCustomer.paymentMethod === 'card'
                        ? 'Bayar guna Kad Bank'
                        : `Bayar Tunai ${formatRM(activeCustomer.cashTendered)}`
                      : 'Klik barangan untuk imbas (atau tekan Space)'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-[#84CFA5]">Jumlah</p>
                  <p className="font-display font-bold text-2xl tabular-nums text-white">
                    {formatRM(scannedSubtotal)}
                  </p>
                </div>
              </div>

              {/* Scannable Items Row */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#7D604E]">
                    Barangan di Tali Sawat ({activeCustomer.items.filter((i) => i.scanned).length}/
                    {activeCustomer.items.length})
                  </span>
                  {!allScanned && (
                    <button
                      type="button"
                      onClick={handleScanNext}
                      className="cozy-btn cozy-btn-mint px-3.5 py-1 text-xs gap-1.5"
                    >
                      <ScanBarcode className="w-3.5 h-3.5" />
                      Imbas Seterusnya
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-1.5 max-h-[156px] overflow-y-auto cozy-scroll pr-1">
                  {activeCustomer.items.map((item) => {
                    const prod = getProductById(item.productId);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={item.scanned}
                        onClick={() => onScanItem(activeCustomer.id, item.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-left transition-transform cursor-pointer ${
                          item.scanned
                            ? 'bg-[#E5F7ED] border-[#9FD9B9] opacity-80 cursor-default'
                            : 'bg-[#FFF5EB] border-[#E3C6AD] hover:border-[#EF6151] active:scale-[0.99]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {prod && (
                            <ProductIconSvg
                              productId={prod.id}
                              primaryColor={prod.primaryColor}
                              secondaryColor={prod.secondaryColor}
                              shape={prod.shape}
                              size={32}
                            />
                          )}
                          <span className="font-display font-bold text-sm text-[#4A3528] truncate">
                            {prod?.name ?? item.productId}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-display font-bold text-sm text-[#593E2D] tabular-nums">
                            {formatRM(item.price)}
                          </span>
                          {item.scanned ? (
                            <CheckCircle2 className="w-5 h-5 text-[#2E8B5B]" />
                          ) : (
                            <span className="text-xs font-extrabold text-[#E05848]">Imbas</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Section (Unlocks once all items scanned) */}
              {allScanned && (
                <div className="pt-2 border-t-2 border-[#ECD9C6] space-y-2.5">
                  {activeCustomer.paymentMethod === 'card' ? (
                    <button
                      type="button"
                      onClick={() => onCompletePayment(activeCustomer.id)}
                      className="cozy-btn cozy-btn-mint w-full py-3 text-lg gap-2"
                    >
                      <CreditCard className="w-5 h-5" />
                      Sahkan Bayaran Kad ({formatRM(activeCustomer.totalAmount)})
                    </button>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2 bg-[#FFF3E6] rounded-xl p-2.5 border border-[#E5C9B0] text-center">
                        <div>
                          <p className="text-[11px] font-bold text-[#8A6D5B]">Tunai Diterima</p>
                          <p className="font-display font-bold text-sm text-[#4A3528] tabular-nums">
                            {formatRM(activeCustomer.cashTendered)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-bold text-[#8A6D5B]">Baki Perlu</p>
                          <p className="font-display font-bold text-sm text-[#E05848] tabular-nums">
                            {formatRM(expectedChange)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-bold text-[#8A6D5B]">Baki Diberi</p>
                          <p className="font-display font-bold text-sm text-[#2E8B5B] tabular-nums">
                            {formatRM(changeGiven)}
                          </p>
                        </div>
                      </div>

                      {/* Ringgit Malaysia Notes & Coins Buttons */}
                      <div className="grid grid-cols-3 gap-1.5">
                        {RM_DENOMINATIONS.map((d) => (
                          <button
                            key={d.label}
                            type="button"
                            onClick={() => handleAddChange(d.value)}
                            className={`rounded-xl border-2 py-1.5 font-display font-bold text-xs sm:text-sm shadow-sm cursor-pointer active:scale-95 transition-transform ${d.cls}`}
                          >
                            + {d.label}
                          </button>
                        ))}
                      </div>

                      {errorMsg && (
                        <p className="text-xs font-extrabold text-[#D94235] text-center">
                          {errorMsg}
                        </p>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setChangeGiven(0);
                            setErrorMsg(null);
                          }}
                          className="cozy-btn cozy-btn-cream px-3 py-2 text-xs"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmCash(expectedChange)}
                          className="cozy-btn cozy-btn-gold px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
                        >
                          Baki Tepat
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmCash()}
                          className="cozy-btn cozy-btn-coral flex-1 py-2 text-sm gap-1.5"
                        >
                          <Banknote className="w-4 h-4" />
                          Pulangkan Baki
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
