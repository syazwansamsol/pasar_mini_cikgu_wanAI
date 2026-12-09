import { Pause, Sun, Moon, PackageCheck, Volume2, VolumeX, Star } from 'lucide-react';
import {
  formatClock,
  formatRM,
  getCatCoatById,
  getXpProgress,
} from '../game/engine';
import type { GameState } from '../game/types';
import {
  CashRegisterIcon,
  CatAvatarSvg,
  CoinIcon,
  MalletIcon,
  NotebookIcon,
  StarLevelIcon,
  TruckIcon,
} from './Icons';

interface HudOverlayProps {
  gameState: GameState;
  unclaimedMissions: number;
  waitingCustomersCount: number;
  toastMessage: string | null;
  onPause: () => void;
  onToggleMute: () => void;
  onOpenShopDay: () => void;
  onEndDayEarly: () => void;
  onOpenTill: () => void;
  onOpenWholesaler: () => void;
  onOpenNotebook: () => void;
  onEnterEditMode: () => void;
  onRestockAll: () => void;
  onDismissCatDialogue: () => void;
}

export function HudOverlay({
  gameState,
  unclaimedMissions,
  waitingCustomersCount,
  toastMessage,
  onPause,
  onToggleMute,
  onOpenShopDay,
  onEndDayEarly,
  onOpenTill,
  onOpenWholesaler,
  onOpenNotebook,
  onEnterEditMode,
  onRestockAll,
  onDismissCatDialogue,
}: HudOverlayProps) {
  const xpInfo = getXpProgress(gameState.xp, gameState.level);
  const catCoat = getCatCoatById(gameState.catCoatId);
  const needsFirstShelf = gameState.placedShelves.length === 0;
  const hasBoxesWaiting = gameState.stockroom.length > 0 && gameState.placedShelves.length > 0;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR (matching Screenshot 3) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Top-Left: Pause + Level/XP/Rating */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onPause}
            aria-label="Jeda permainan"
            className="cozy-btn cozy-btn-blue w-11 h-11 sm:w-12 sm:h-12 rounded-full shrink-0"
          >
            <Pause className="w-5 h-5 fill-white" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={gameState.muted ? 'Bunyikan audio' : 'Senyapkan audio'}
            className="cozy-btn cozy-btn-cream w-10 h-10 rounded-full shrink-0"
          >
            {gameState.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <div className="cozy-hud-pill flex items-center gap-2 pl-1.5 pr-3.5 py-1">
            <StarLevelIcon level={gameState.level} size={34} />
            <div className="w-16 sm:w-20 h-3 rounded-full bg-[#DFC8B0] border border-[#B28F6E] overflow-hidden">
              <div
                className="h-full bg-[#64C99E] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${Math.max(0.06, xpInfo.ratio)})` }}
              />
            </div>
            <div className="flex items-center gap-1 font-display font-bold text-sm sm:text-base text-[#5A3E2E] tabular-nums">
              <Star className="w-4 h-4 fill-[#F8C842] text-[#B87D14]" />
              <span>{gameState.rating.toFixed(1)}</span>
            </div>
          </div>
        </div>

        {/* Top-Center: Day/Clock Pill + Green Open / Close Day Button */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="cozy-hud-pill px-4 py-1.5 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#EF6151] border-2 border-[#FFF8ED]" aria-hidden="true" />
            <span className="font-display font-bold text-sm sm:text-base text-[#4A3528] tabular-nums whitespace-nowrap">
              Hari {gameState.day} ·{' '}
              {gameState.dayPhase === 'prep'
                ? 'Sedia'
                : formatClock(gameState.clockMinutes)}
            </span>
          </div>

          {gameState.dayPhase === 'prep' ? (
            <button
              type="button"
              onClick={onOpenShopDay}
              className="cozy-btn cozy-btn-mint px-4 sm:px-5 py-1.5 text-sm sm:text-base gap-1.5 whitespace-nowrap"
            >
              <Sun className="w-4 h-4 fill-[#FFE07D] text-[#FFF3C4]" />
              Buka
            </button>
          ) : (
            <button
              type="button"
              onClick={onEndDayEarly}
              className="cozy-btn cozy-btn-coral px-4 py-1.5 text-sm sm:text-base gap-1.5 whitespace-nowrap"
            >
              <Moon className="w-4 h-4" />
              Tutup Hari
            </button>
          )}
        </div>

        {/* Top-Right: Gold Coin RM Cash */}
        <div className="cozy-hud-pill pointer-events-auto flex items-center gap-2 pl-1.5 pr-4 py-1 shrink-0">
          <CoinIcon size={32} />
          <span
            data-testid="hud-cash"
            className="font-display font-bold text-lg sm:text-xl text-[#4A3528] tabular-nums whitespace-nowrap"
          >
            {formatRM(gameState.cash)}
          </span>
        </div>
      </div>

      {/* UPPER-MIDDLE: Cat Speech Banner (exact Screenshot 3 style!) or Action Toast */}
      <div className="flex flex-col items-center gap-2 my-auto pointer-events-none">
        {gameState.catDialogue && (
          <div className="pointer-events-auto relative max-w-[620px] w-full mx-auto bg-white border-[3px] border-[#A88260] rounded-[24px] px-5 py-3 shadow-[0_6px_0_rgba(74,53,40,0.2)] flex items-center gap-3.5">
            <span className="absolute -top-3.5 left-16 bg-[#EF6151] border-2 border-[#8C2C22] text-white font-display font-bold text-xs px-3 py-0.5 rounded-full shadow">
              {gameState.catName}
            </span>
            <div className="w-14 h-14 rounded-full bg-[#FFF4E6] border-[3px] border-[#C9A481] flex items-center justify-center shrink-0">
              <CatAvatarSvg coat={catCoat} size={46} />
            </div>
            <p className="font-bold text-sm sm:text-base text-[#4A3528] leading-snug flex-1">
              {gameState.catDialogue}
            </p>
            <button
              type="button"
              onClick={onDismissCatDialogue}
              aria-label="Tutup pesanan kucing"
              className="cozy-btn cozy-btn-cream px-3 py-1 text-xs shrink-0"
            >
              Faham
            </button>
          </div>
        )}

        {toastMessage && (
          <div className="bg-[#4A3528] text-[#FFF8ED] font-display font-bold text-sm px-5 py-2 rounded-full shadow-lg">
            {toastMessage}
          </div>
        )}
      </div>

      {/* BOTTOM DOCKS (Left: Till + Wholesaler | Center: Contextual Restock | Right: Notebook + Edit) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left Tray: Kaunter & Pemborong */}
        <div className="cozy-dock-tray pointer-events-auto p-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTill}
            className="cozy-dock-btn w-[78px] sm:w-[88px] h-[82px] sm:h-[88px] bg-gradient-to-b from-[#F58577] to-[#CC4B3C] border-[#7E281E] text-white"
          >
            <CashRegisterIcon size={40} />
            <span className="font-display font-bold text-xs sm:text-sm text-outline-dark mt-0.5">
              Kaunter
            </span>
            {waitingCustomersCount > 0 && (
              <span className="absolute -top-2 -right-2 min-w-[26px] h-[26px] px-1 rounded-full bg-[#F8C842] border-2 border-[#6B4735] text-[#4A3528] font-display font-bold text-xs flex items-center justify-center shadow">
                {waitingCustomersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenWholesaler}
            className="cozy-dock-btn w-[78px] sm:w-[88px] h-[82px] sm:h-[88px] bg-gradient-to-b from-[#FCE081] to-[#DBA22A] border-[#8A5D12] text-white"
          >
            <TruckIcon size={40} />
            <span className="font-display font-bold text-xs sm:text-sm text-outline-dark mt-0.5">
              Pemborong
            </span>
          </button>
        </div>

        {/* Bottom-Center Contextual Quick-Restock CTA when boxes are on the pallet */}
        <div className="flex flex-col items-center gap-2 pointer-events-auto">
          {hasBoxesWaiting && (
            <button
              type="button"
              onClick={onRestockAll}
              className="cozy-btn cozy-btn-gold px-5 py-2.5 text-sm sm:text-base gap-2 whitespace-nowrap"
            >
              <PackageCheck className="w-5 h-5" />
              Susun Stok ({gameState.stockroom.length} kotak)
            </button>
          )}
        </div>

        {/* Bottom-Right Tray: Buku Nota & Ubahsuai */}
        <div className="cozy-dock-tray pointer-events-auto p-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenNotebook}
            className="cozy-dock-btn w-[78px] sm:w-[88px] h-[82px] sm:h-[88px] bg-gradient-to-b from-[#B395FA] to-[#7D5CD4] border-[#4E3494] text-white"
          >
            <NotebookIcon size={38} />
            <span className="font-display font-bold text-xs sm:text-sm text-outline-dark mt-0.5">
              Buku Nota
            </span>
            {unclaimedMissions > 0 && (
              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#EF6151] border-2 border-white text-white font-display font-bold text-xs flex items-center justify-center shadow">
                {unclaimedMissions}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onEnterEditMode}
            className="cozy-dock-btn w-[78px] sm:w-[88px] h-[82px] sm:h-[88px] bg-gradient-to-b from-[#74D9AB] to-[#3B9E72] border-[#226647] text-white"
          >
            <MalletIcon size={38} />
            <span className="font-display font-bold text-xs sm:text-sm text-outline-dark mt-0.5">
              Ubahsuai
            </span>
            {needsFirstShelf && (
              <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#4CC48C] border-2 border-white text-white font-display font-bold text-xs flex items-center justify-center shadow">
                1
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
