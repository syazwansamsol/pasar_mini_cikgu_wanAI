import { Gift, Play, RotateCcw, Home, Volume2, VolumeX, Sun, Star, X } from 'lucide-react';
import { formatRM, roundMoney } from '../game/engine';
import type { GameState } from '../game/types';
import { CoinIcon } from './Icons';

export function PauseModal({
  muted,
  onResume,
  onToggleMute,
  onReturnTitle,
  onResetGame,
}: {
  muted: boolean;
  onResume: () => void;
  onToggleMute: () => void;
  onReturnTitle: () => void;
  onResetGame: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3A281E]/50 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
    >
      <div className="cozy-panel w-full max-w-[380px] p-6 text-center space-y-4">
        <h2 id="pause-heading" className="font-display font-bold text-2xl text-[#4A3528]">
          Permainan Dijeda
        </h2>
        <p className="text-sm font-bold text-[#7D6150]">
          Pasar Mini Cikgu Syazwan Samsol sedia disambung bila-bila masa.
        </p>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onResume}
            className="cozy-btn cozy-btn-mint py-3 text-lg gap-2"
          >
            <Play className="w-5 h-5 fill-white" />
            Sambung Bermain
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="cozy-btn cozy-btn-cream py-2.5 text-base gap-2"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {muted ? 'Audio: Senyap' : 'Audio: Aktif'}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="cozy-btn cozy-btn-blue py-2.5 text-base gap-2"
          >
            <Home className="w-4 h-4" />
            Skrin Utama
          </button>

          <button
            type="button"
            onClick={onResetGame}
            className="cozy-btn cozy-btn-coral py-2.5 text-base gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Mula Baru (Hari 1)
          </button>
        </div>
      </div>
    </div>
  );
}

export function DaySummaryModal({
  gameState,
  onNextDay,
}: {
  gameState: GameState;
  onNextDay: () => void;
}) {
  const netProfit = roundMoney(
    gameState.dailyStats.revenue - gameState.dailyStats.wholesaleSpent,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3A281E]/50 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-heading"
    >
      <div className="cozy-panel w-full max-w-[460px] p-6 text-center space-y-4">
        <div className="inline-flex items-center gap-2 bg-[#FFF1D6] border-2 border-[#E3B868] rounded-full px-4 py-1 text-sm font-display font-bold text-[#8A5A14]">
          <Sun className="w-4 h-4" />
          Hari {gameState.day} Selesai!
        </div>

        <h2 id="summary-heading" className="font-display font-bold text-2xl sm:text-3xl text-[#4A3528]">
          Laporan Harian Kedai
        </h2>

        <div className="grid grid-cols-2 gap-2.5 text-left">
          <div className="bg-[#FFF4EB] border-2 border-[#E6CBB8] rounded-2xl p-3">
            <p className="text-xs font-bold text-[#7D6150]">Pelanggan Dilayan</p>
            <p className="font-display font-bold text-xl text-[#4A3528] tabular-nums">
              {gameState.dailyStats.customersServed}
            </p>
          </div>
          <div className="bg-[#FFF4EB] border-2 border-[#E6CBB8] rounded-2xl p-3">
            <p className="text-xs font-bold text-[#7D6150]">Unit Terjual</p>
            <p className="font-display font-bold text-xl text-[#4A3528] tabular-nums">
              {gameState.dailyStats.itemsSold}
            </p>
          </div>
          <div className="bg-[#EBF9F1] border-2 border-[#A6DFC0] rounded-2xl p-3">
            <p className="text-xs font-bold text-[#2E7A55]">Hasil Jualan</p>
            <p className="font-display font-bold text-xl text-[#226B48] tabular-nums">
              +{formatRM(gameState.dailyStats.revenue)}
            </p>
          </div>
          <div className="bg-[#FFF2F0] border-2 border-[#F2BEB6] rounded-2xl p-3">
            <p className="text-xs font-bold text-[#A63D32]">Kos Borong</p>
            <p className="font-display font-bold text-xl text-[#C94436] tabular-nums">
              −{formatRM(gameState.dailyStats.wholesaleSpent)}
            </p>
          </div>
        </div>

        <div className="bg-[#FFF8EA] border-2 border-[#E4C28E] rounded-2xl p-3.5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#7D6150]">Untung Bersih Hari Ini</p>
            <p
              className={`font-display font-bold text-2xl tabular-nums ${
                netProfit >= 0 ? 'text-[#287D53]' : 'text-[#C94436]'
              }`}
            >
              {netProfit >= 0 ? '+' : ''}
              {formatRM(netProfit)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-[#7D6150]">Penilaian Kedai</p>
            <p className="font-display font-bold text-xl text-[#4A3528] inline-flex items-center gap-1 tabular-nums">
              <Star className="w-5 h-5 fill-[#F8C842] text-[#B87D14]" />
              {gameState.rating.toFixed(1)}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onNextDay}
          className="cozy-btn cozy-btn-coral w-full py-3.5 text-xl"
        >
          Teruskan ke Hari {gameState.day + 1}
        </button>
      </div>
    </div>
  );
}

export function DailyBonusModal({
  gameState,
  onClaim,
  onClose,
}: {
  gameState: GameState;
  onClaim: () => void;
  onClose: () => void;
}) {
  const alreadyClaimed = gameState.lastDailyBonusDay >= gameState.day;
  const rewardAmount = roundMoney(35 + gameState.day * 15);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3A281E]/50 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-bonus-heading"
    >
      <div className="cozy-panel relative w-full max-w-[400px] p-6 text-center space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Bonus Harian"
          className="cozy-btn cozy-btn-coral w-9 h-9 rounded-full absolute top-3 right-3"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>

        <div className="w-16 h-16 mx-auto rounded-full bg-[#FFF0CC] border-3 border-[#E5B24C] flex items-center justify-center">
          <Gift className="w-8 h-8 text-[#C77E18]" />
        </div>

        <h2 id="daily-bonus-heading" className="font-display font-bold text-2xl text-[#4A3528]">
          Bonus Harian · Hari {gameState.day}
        </h2>

        <p className="text-sm font-bold text-[#7D6150]">
          Hadiah semangat daripada komuniti kejiranan untuk Pasar Mini Cikgu Syazwan Samsol!
        </p>

        <div className="cozy-hud-pill inline-flex items-center gap-2 px-5 py-2">
          <CoinIcon size={30} />
          <span className="font-display font-bold text-2xl text-[#4A3528] tabular-nums">
            +{formatRM(rewardAmount)}
          </span>
        </div>

        <div>
          {alreadyClaimed ? (
            <button
              type="button"
              onClick={onClose}
              className="cozy-btn cozy-btn-cream w-full py-3 text-base"
            >
              Sudah Dituntut Hari Ini
            </button>
          ) : (
            <button
              type="button"
              onClick={onClaim}
              className="cozy-btn cozy-btn-mint w-full py-3 text-lg"
            >
              Tuntut Bonus!
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
