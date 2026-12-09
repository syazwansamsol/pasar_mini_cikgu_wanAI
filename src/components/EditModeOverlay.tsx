import { Pause, Trash2, PlusCircle } from 'lucide-react';
import { FLOOR_SLOTS, SHELF_TYPES } from '../game/catalog';
import { formatRM, getShelfTypeById } from '../game/engine';
import type { GameState, ShelfTypeId } from '../game/types';
import { CoinIcon, ShelfIconSvg } from './Icons';

interface EditModeOverlayProps {
  gameState: GameState;
  selectedShelfType: ShelfTypeId;
  selectedPlacedShelfId: string | null;
  onSelectShelfType: (typeId: ShelfTypeId) => void;
  onQuickPlaceNextSlot: () => void;
  onRemoveSelectedShelf: () => void;
  onDone: () => void;
  onPause: () => void;
}

export function EditModeOverlay({
  gameState,
  selectedShelfType,
  selectedPlacedShelfId,
  onSelectShelfType,
  onQuickPlaceNextSlot,
  onRemoveSelectedShelf,
  onDone,
  onPause,
}: EditModeOverlayProps) {
  const occupiedSlots = new Set(gameState.placedShelves.map((s) => s.slotId));
  const freeSlotCount = FLOOR_SLOTS.filter((f) => !occupiedSlots.has(f.id)).length;
  const activeDef = getShelfTypeById(selectedShelfType);
  const canAffordSelected =
    activeDef !== undefined &&
    gameState.level >= activeDef.unlockLevel &&
    gameState.cash >= activeDef.price &&
    freeSlotCount > 0;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Row matching Screenshot 4 */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onPause}
          aria-label="Jeda permainan"
          className="cozy-btn cozy-btn-blue pointer-events-auto w-12 h-12 rounded-full shrink-0"
        >
          <Pause className="w-5 h-5 fill-white" />
        </button>

        <div className="cozy-hud-pill px-5 py-2 text-center shadow-md">
          <p className="font-display font-bold text-sm sm:text-base text-[#593E2D]">
            Klik slot hijau di lantai untuk letak rak · di dinding atau di tengah
          </p>
        </div>

        <div className="cozy-hud-pill pointer-events-auto flex items-center gap-2 pl-2 pr-4 py-1.5 shrink-0">
          <CoinIcon size={30} />
          <span className="font-display font-bold text-lg text-[#4A3528] tabular-nums whitespace-nowrap">
            {formatRM(gameState.cash)}
          </span>
        </div>
      </div>

      {/* Bottom Cluster: Contextual Actions + Furniture Tray + Done Button (keeps center 100% clear!) */}
      <div className="flex flex-col items-center gap-2.5 pointer-events-none">
        <div className="flex items-center justify-center gap-2.5 pointer-events-auto">
          {selectedPlacedShelfId && (
            <button
              type="button"
              onClick={onRemoveSelectedShelf}
              className="cozy-btn cozy-btn-coral px-5 py-2 text-sm flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> Jual Rak Terpilih (70% Pulangan)
            </button>
          )}

          <button
            type="button"
            disabled={!canAffordSelected}
            onClick={onQuickPlaceNextSlot}
            className="cozy-btn cozy-btn-mint px-5 py-2 text-sm flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            Letak {activeDef?.name ?? 'Rak'} di Slot Seterusnya ({freeSlotCount} kosong)
          </button>
        </div>

        <div className="flex items-end justify-center gap-3 sm:gap-4 pointer-events-auto">
        <div className="cozy-dock-tray px-3 py-2.5 flex items-center gap-2.5 overflow-x-auto cozy-scroll max-w-[calc(100vw-180px)]">
          {SHELF_TYPES.map((shelf) => {
            const locked = gameState.level < shelf.unlockLevel;
            const selected = selectedShelfType === shelf.id && !locked;
            const unaffordable = !locked && gameState.cash < shelf.price;

            return (
              <button
                key={shelf.id}
                type="button"
                disabled={locked}
                onClick={() => onSelectShelfType(shelf.id)}
                className={`relative shrink-0 w-[112px] sm:w-[126px] rounded-[20px] p-2.5 flex flex-col items-center gap-1 border-[3px] transition-transform cursor-pointer ${
                  locked
                    ? 'bg-[#F5ECE1] border-[#D8C5B0] opacity-75 cursor-not-allowed'
                    : selected
                      ? 'bg-white border-[#EF6151] -translate-y-1 shadow-md'
                      : 'bg-[#FFFBF5] border-[#C9AE92] hover:border-[#A68463]'
                }`}
              >
                {locked && (
                  <span className="absolute top-1.5 inset-x-2 bg-[#5E4A4B] text-white font-display font-bold text-[11px] py-0.5 rounded-full text-center z-10">
                    Tahap {shelf.unlockLevel}
                  </span>
                )}
                <div className={locked ? 'opacity-45' : ''}>
                  <ShelfIconSvg typeId={shelf.id} size={52} />
                </div>
                <span className="font-display font-bold text-xs sm:text-sm text-[#4A3528] leading-tight text-center whitespace-nowrap">
                  {shelf.name}
                </span>
                <span
                  className={`font-display font-bold text-sm tabular-nums ${
                    unaffordable ? 'text-[#B57B72]' : 'text-[#E55B4A]'
                  }`}
                >
                  {formatRM(shelf.price)}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onDone}
          className="cozy-btn cozy-btn-coral px-8 sm:px-10 py-4 text-xl sm:text-2xl shrink-0"
        >
          Selesai
        </button>
        </div>
      </div>
    </div>
  );
}
