import { useState } from 'react';
import { X, Check, Heart, PackageCheck, Sparkles } from 'lucide-react';
import { MISSIONS, PRODUCTS } from '../game/catalog';
import {
  formatRM,
  getCatCoatById,
  getMissionProgress,
  getProductCounts,
  roundMoney,
} from '../game/engine';
import type { GameState } from '../game/types';
import { CatAvatarSvg, NotebookIcon, ProductIconSvg } from './Icons';

interface NotebookModalProps {
  gameState: GameState;
  initialTab?: 'missions' | 'prices' | 'cat';
  onClose: () => void;
  onClaimMission: (missionId: string) => void;
  onUpdatePrice: (productId: string, price: number) => void;
  onRestockAll: () => void;
  onPetCat: () => void;
  onOpenCatCustomize: () => void;
}

export function NotebookModal({
  gameState,
  initialTab = 'missions',
  onClose,
  onClaimMission,
  onUpdatePrice,
  onRestockAll,
  onPetCat,
  onOpenCatCustomize,
}: NotebookModalProps) {
  const [tab, setTab] = useState<'missions' | 'prices' | 'cat'>(initialTab);
  const catCoat = getCatCoatById(gameState.catCoatId);

  const visibleProducts = PRODUCTS.filter(
    (p) => !p.licenseId || gameState.unlockedLicenses.includes(p.licenseId),
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#3A281E]/45 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notebook-heading"
    >
      <div className="cozy-panel relative w-full max-w-[820px] max-h-[88vh] flex flex-col px-4 sm:px-6 pt-9 pb-5">
        {/* Lavender Ribbon Header */}
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-[93%] flex items-center justify-between gap-2 bg-gradient-to-b from-[#B394FC] to-[#8C6AE3] border-[3px] border-[#5D41A6] rounded-2xl px-4 py-2 shadow-[0_5px_0_rgba(74,53,128,0.3)]">
          <div className="flex items-center gap-2.5">
            <NotebookIcon size={34} />
            <h2
              id="notebook-heading"
              className="font-display font-bold text-xl sm:text-2xl text-white text-outline-dark"
            >
              Buku Nota Kedai
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Buku Nota"
            className="cozy-btn cozy-btn-coral w-10 h-10 rounded-full"
          >
            <X className="w-5 h-5 stroke-[3]" />
          </button>
        </div>

        {/* Clean Tab Bar */}
        <div className="flex items-center gap-2 mt-4 pb-3 border-b-2 border-[#ECD9C6]">
          <button
            type="button"
            onClick={() => setTab('missions')}
            className={`cozy-btn px-5 py-1.5 text-sm ${
              tab === 'missions' ? 'cozy-btn-purple' : 'cozy-btn-cream'
            }`}
          >
            Misi Kedai
          </button>
          <button
            type="button"
            onClick={() => setTab('prices')}
            className={`cozy-btn px-5 py-1.5 text-sm ${
              tab === 'prices' ? 'cozy-btn-gold' : 'cozy-btn-cream'
            }`}
          >
            Stok &amp; Harga
          </button>
          <button
            type="button"
            onClick={() => setTab('cat')}
            className={`cozy-btn px-5 py-1.5 text-sm ${
              tab === 'cat' ? 'cozy-btn-coral' : 'cozy-btn-cream'
            }`}
          >
            Kucing ({gameState.catName})
          </button>
        </div>

        {/* Tab Contents */}
        <div className="overflow-y-auto cozy-scroll mt-3 pr-1 flex-1">
          {tab === 'missions' && (
            <div className="space-y-2.5">
              {MISSIONS.map((m) => {
                const progress = Math.min(m.target, getMissionProgress(gameState, m.metric));
                const done = progress >= m.target;
                const claimed = gameState.claimedMissionIds.includes(m.id);

                return (
                  <div
                    key={m.id}
                    className="bg-[#FFF4EB] border-2 border-[#E6CBB8] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-base text-[#4A3528]">
                          {m.title}
                        </h3>
                        <span className="text-xs font-extrabold text-[#3A8C64] tabular-nums">
                          +{formatRM(m.rewardCash)} · +{m.rewardXp} XP
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-[#7D6150]">
                        {m.description}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 max-w-[220px] h-2.5 bg-[#E6D0BC] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#4CC48C] transition-transform origin-left"
                            style={{ transform: `scaleX(${progress / m.target})` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold text-[#5E4638] tabular-nums">
                          {progress}/{m.target}
                        </span>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#DCF5E7] text-[#287852] font-display font-bold text-xs">
                        <Check className="w-4 h-4 stroke-[3]" /> Dituntut
                      </span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(m.id)}
                        className="cozy-btn cozy-btn-mint px-5 py-2 text-sm"
                      >
                        Tuntut Ganjaran
                      </button>
                    ) : (
                      <span className="text-xs font-extrabold text-[#9A7F6E] px-3">
                        Dalam proses
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'prices' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFF3DF] border border-[#E5C9A8] rounded-2xl p-3">
                <p className="text-xs sm:text-sm font-bold text-[#6E523F]">
                  Tetapkan harga jualan runcit bagi setiap barangan atau susun semua kotak stor ke rak.
                </p>
                <button
                  type="button"
                  disabled={gameState.stockroom.length === 0 || gameState.placedShelves.length === 0}
                  onClick={onRestockAll}
                  className="cozy-btn cozy-btn-gold px-4 py-1.5 text-xs sm:text-sm gap-1.5"
                >
                  <PackageCheck className="w-4 h-4" />
                  Susun Semua Stok ({gameState.stockroom.length})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {visibleProducts.map((p) => {
                  const counts = getProductCounts(gameState, p.id);
                  const curPrice = gameState.retailPrices[p.id] ?? p.suggestedRetailPrice;
                  return (
                    <div
                      key={p.id}
                      className="bg-[#FFF4EB] border-2 border-[#E6CBB8] rounded-2xl p-3 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ProductIconSvg
                          productId={p.id}
                          primaryColor={p.primaryColor}
                          secondaryColor={p.secondaryColor}
                          shape={p.shape}
                          size={40}
                        />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-[#4A3528] truncate">
                            {p.name}
                          </p>
                          <p className="text-[11px] font-bold text-[#7D6150] tabular-nums">
                            Di rak: {counts.onShelves} · Stor: {counts.inStockroomBoxes} kotak
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Turunkan harga ${p.name}`}
                          onClick={() => onUpdatePrice(p.id, roundMoney(curPrice - 0.5))}
                          className="cozy-btn cozy-btn-cream w-8 h-8 text-sm"
                        >
                          −
                        </button>
                        <span className="font-display font-bold text-sm text-[#4A3528] w-16 text-center tabular-nums">
                          {formatRM(curPrice)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Naikkan harga ${p.name}`}
                          onClick={() => onUpdatePrice(p.id, roundMoney(curPrice + 0.5))}
                          className="cozy-btn cozy-btn-mint w-8 h-8 text-sm"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'cat' && (
            <div className="flex flex-col sm:flex-row items-center gap-6 p-3">
              <div className="w-40 h-40 rounded-full bg-[#EFE6FC] border-4 border-white shadow flex items-center justify-center shrink-0">
                <CatAvatarSvg coat={catCoat} size={114} />
              </div>

              <div className="flex-1 space-y-3 text-center sm:text-left">
                <div>
                  <h3 className="font-display font-bold text-2xl text-[#4A3528]">
                    {gameState.catName}
                  </h3>
                  <p className="text-sm font-bold text-[#7D6150]">
                    Bulu {catCoat.label} · Kucing gembira (≥80%) memberi bonus tip +RM 0.50 setiap pelanggan!
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#6E523F] mb-1">
                    <span>Keceriaan</span>
                    <span className="tabular-nums">{gameState.catHappiness}%</span>
                  </div>
                  <div className="w-full h-3.5 bg-[#EAD5C2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#EF6151] transition-transform origin-left"
                      style={{ transform: `scaleX(${gameState.catHappiness / 100})` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onPetCat}
                    className="cozy-btn cozy-btn-coral px-5 py-2 text-sm gap-2"
                  >
                    <Heart className="w-4 h-4 fill-white" />
                    Belai {gameState.catName}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCatCustomize}
                    className="cozy-btn cozy-btn-purple px-5 py-2 text-sm gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Tukar Nama / Bulu
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
