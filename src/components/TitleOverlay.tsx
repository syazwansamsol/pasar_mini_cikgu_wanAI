import { Gift, ClipboardList, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { formatRM } from '../game/engine';
import type { GameState } from '../game/types';
import { CoinIcon, ShopEmblemSvg } from './Icons';

interface TitleOverlayProps {
  gameState: GameState;
  unclaimedMissions: number;
  canClaimDaily: boolean;
  onStart: () => void;
  onToggleMute: () => void;
  onOpenDaily: () => void;
  onOpenMissions: () => void;
  onResetGame: () => void;
}

export function TitleOverlay({
  gameState,
  unclaimedMissions,
  canClaimDaily,
  onStart,
  onToggleMute,
  onOpenDaily,
  onOpenMissions,
  onResetGame,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Left Utility Column | Center Shop Title Lockup | Right RM Balance */}
      <div className="flex items-start justify-between gap-4">
        {/* Left Vertical Stack (matching Screenshot 5 layout, strictly functional controls!) */}
        <div className="flex flex-col items-start gap-2.5 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={gameState.muted ? 'Bunyikan audio' : 'Senyapkan audio'}
              className="cozy-btn cozy-btn-blue w-12 h-12 rounded-full"
            >
              {gameState.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            {gameState.hasCompletedCatSetup && (
              <button
                type="button"
                onClick={onResetGame}
                aria-label="Mula semula permainan"
                title="Mula semula"
                className="cozy-btn cozy-btn-cream w-11 h-11 rounded-full"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenDaily}
            aria-label="Bonus Harian"
            className="cozy-dock-btn w-[72px] h-[74px] bg-gradient-to-b from-[#FCE6A6] to-[#E2B958] border-[#8A611C] text-[#5B3D12] px-1"
          >
            <Gift className="w-6 h-6 text-[#A65E18] mb-0.5" />
            <span className="font-display text-[11px] font-bold tracking-wide uppercase leading-none">
              Harian
            </span>
            {canClaimDaily && (
              <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#EF6151] border-2 border-white text-white font-display font-bold text-xs flex items-center justify-center shadow">
                1
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMissions}
            aria-label="Misi Kedai"
            className="cozy-dock-btn w-[72px] h-[74px] bg-gradient-to-b from-[#B7DEFA] to-[#6FAFE4] border-[#2C618E] text-white px-1"
          >
            <ClipboardList className="w-6 h-6 text-white mb-0.5 drop-shadow" />
            <span className="font-display text-[11px] font-bold tracking-wide uppercase leading-none text-outline-dark">
              Misi
            </span>
            {unclaimedMissions > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#EF6151] border-2 border-white text-white font-display font-bold text-xs flex items-center justify-center shadow">
                {unclaimedMissions}
              </span>
            )}
          </button>
        </div>

        {/* Center Bespoke Title Plaque + Cat-in-Basket Emblem */}
        <div className="flex flex-col items-center pointer-events-none mt-1">
          <div className="-mb-6 z-10 drop-shadow-md">
            <ShopEmblemSvg size={74} />
          </div>
          <div className="bg-[#64C99E] border-[3.5px] border-[#337C63] rounded-[24px] px-6 sm:px-8 pt-7 pb-3.5 text-center shadow-[0_8px_0_rgba(45,104,84,0.35)]">
            <h1 className="font-display font-bold text-xl sm:text-3xl text-white text-outline-dark tracking-tight leading-tight">
              Pasar Mini Cikgu Syazwan Samsol
            </h1>
            <p className="font-bold text-xs sm:text-sm text-[#1E5643] mt-0.5">
              Pasar mini paling manis &amp; ceria di kejiranan
            </p>
          </div>
        </div>

        {/* Top-Right Coin Cash Balance */}
        <div className="cozy-hud-pill pointer-events-auto flex items-center gap-2 pl-2 pr-4 py-1.5 shrink-0">
          <CoinIcon size={32} />
          <span className="font-display font-bold text-lg sm:text-xl text-[#4A3528] tabular-nums whitespace-nowrap">
            {formatRM(gameState.cash)}
          </span>
        </div>
      </div>

      {/* Bottom Center: Day indicator + Primary OPEN SHOP CTA + single flat control hint */}
      <div className="flex flex-col items-center gap-2.5 pb-1 pointer-events-auto">
        <div className="cozy-hud-pill px-5 py-1 flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-[#EF6151] border-2 border-[#FFF8ED] inline-block" aria-hidden="true" />
          <span className="font-display font-bold text-sm sm:text-base text-[#5A3E2E] tracking-wide tabular-nums">
            HARI {gameState.day}
          </span>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="cozy-btn cozy-btn-coral px-12 sm:px-16 py-4 text-2xl sm:text-3xl tracking-wide rounded-full min-w-[260px]"
        >
          BUKA KEDAI
        </button>

        <p className="text-xs sm:text-sm font-bold text-[#FFFDF8] text-outline-dark tracking-wide">
          Klik Buka Kedai atau tekan Enter · A/D Lihat Kedai · Space Imbas · Esc Jeda
        </p>
      </div>
    </div>
  );
}
