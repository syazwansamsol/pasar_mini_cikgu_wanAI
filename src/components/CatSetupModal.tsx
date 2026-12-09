import { useState } from 'react';
import { CAT_COATS, CAT_PRESET_NAMES } from '../game/catalog';
import { getCatCoatById } from '../game/engine';
import { CatAvatarSvg } from './Icons';

interface CatSetupModalProps {
  initialName: string;
  initialCoatId: string;
  onPreviewCoat: (coatId: string) => void;
  onConfirm: (name: string, coatId: string) => void;
}

export function CatSetupModal({
  initialName,
  initialCoatId,
  onPreviewCoat,
  onConfirm,
}: CatSetupModalProps) {
  const [name, setName] = useState(initialName || 'Comel');
  const [coatId, setCoatId] = useState(initialCoatId || 'klasik');

  const activeCoat = getCatCoatById(coatId);

  const handleSelectCoat = (id: string) => {
    setCoatId(id);
    onPreviewCoat(id);
  };

  const handleSubmit = () => {
    const cleanName = name.trim() || 'Comel';
    onConfirm(cleanName, coatId);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#3A281E]/45 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-setup-heading"
    >
      <div className="cozy-panel relative w-full max-w-[820px] px-5 sm:px-8 pt-10 pb-6">
        {/* Lavender Ribbon Header (exact match to Screenshot 1) */}
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[740px] flex items-center justify-center">
          <div className="w-full bg-gradient-to-b from-[#B394FC] to-[#8C6AE3] border-[3px] border-[#5D41A6] rounded-2xl px-5 py-2.5 flex items-center gap-3 shadow-[0_5px_0_rgba(74,53,128,0.3)]">
            <div className="-my-3 bg-[#FFF8EE] rounded-full p-1 border-2 border-[#5D41A6] shadow">
              <CatAvatarSvg coat={activeCoat} size={42} />
            </div>
            <h2
              id="cat-setup-heading"
              className="font-display font-bold text-xl sm:text-2xl text-white text-outline-dark tracking-wide"
            >
              Kenali Kucing Anda
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6 items-center mt-5">
          {/* Left Sunburst Showcase + OK Button */}
          <div className="flex flex-col items-center justify-between gap-4">
            <div className="relative w-44 h-44 rounded-full bg-[#EFE6FC] border-4 border-[#FFFDF8] shadow-inner flex items-center justify-center">
              <div className="absolute inset-2 rounded-full border-2 border-dashed border-[#D9C7F5]" />
              <CatAvatarSvg coat={activeCoat} size={126} />
            </div>

            <div className="text-center">
              <p className="font-display font-bold text-xl text-[#4A3528]">
                {activeCoat.label}
              </p>
              <p className="text-xs font-bold text-[#8A6D5B]">
                Kucing penjaga kedai anda
              </p>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              className="cozy-btn cozy-btn-coral w-full max-w-[200px] py-3 text-xl"
            >
              OK
            </button>
          </div>

          {/* Right Name Input, Presets & 12-Coat Grid */}
          <div className="flex flex-col gap-3.5">
            <label
              htmlFor="cat-name-input"
              className="text-sm font-extrabold text-[#7D604E]"
            >
              Pilih warna bulu dan berikan nama kepada kucing anda.
            </label>

            <input
              id="cat-name-input"
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama kucing..."
              className="w-full bg-white border-2 border-[#DFC7AE] rounded-2xl px-4 py-2.5 text-center font-display font-bold text-2xl text-[#4A3528] shadow-inner"
            />

            {/* 6 Preset Name Buttons */}
            <div className="grid grid-cols-3 gap-2">
              {CAT_PRESET_NAMES.map((preset) => {
                const active = name === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setName(preset)}
                    className={`cozy-btn py-1.5 px-3 text-sm sm:text-base ${
                      active ? 'cozy-btn-gold' : 'cozy-btn-cream'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            {/* 12 Coat Swatches (6x2 grid matching Screenshot 1) */}
            <div
              className="grid grid-cols-6 gap-2 mt-1"
              role="radiogroup"
              aria-label="Pilihan warna bulu kucing"
            >
              {CAT_COATS.map((coat) => {
                const selected = coat.id === coatId;
                return (
                  <button
                    key={coat.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`Bulu ${coat.label}`}
                    onClick={() => handleSelectCoat(coat.id)}
                    className={`flex items-center justify-center rounded-2xl p-1.5 bg-[#FFFBF5] border-[3px] transition-transform cursor-pointer ${
                      selected
                        ? 'border-[#EF6151] scale-105 shadow-md bg-[#FFF3EF]'
                        : 'border-[#D7BEA3] hover:border-[#B59272]'
                    }`}
                  >
                    <CatAvatarSvg coat={coat} size={44} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
