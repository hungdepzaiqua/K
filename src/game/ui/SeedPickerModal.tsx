import type { CropKind, TycoonAssets } from '../assets/assetLoader';
import { CROP_DEFS } from '../tycoonData';
import type { TycoonGameState } from '../tycoonRules';

interface SeedPickerModalProps {
  assets: TycoonAssets;
  state: TycoonGameState;
  onSelectSeed: (crop: CropKind) => void;
  onQuickBuySeed: (crop: CropKind) => void;
  onClose: () => void;
}

export function SeedPickerModal({
  assets,
  state,
  onSelectSeed,
  onQuickBuySeed,
  onClose,
}: SeedPickerModalProps) {
  const crops: CropKind[] = ['strawberry', 'carrot', 'tomato', 'wheat'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn hạt giống để gieo"
      className="fixed inset-0 z-40 bg-[#190e07]/70 flex items-center justify-center p-3"
    >
      <div className="w-full max-w-[380px] bg-[#f7ebd2] border-4 border-[#6d411f] rounded-2xl shadow-[0_8px_0_#3b200c] overflow-hidden text-[#3c210e]">
        <div className="bg-[#7b4924] px-3.5 py-2.5 border-b-2 border-[#522d12] flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#fff6df]">Chọn Hạt Giống</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chọn hạt"
            className="min-h-[38px] min-w-[38px] rounded-lg bg-[#f4e4c1] border-2 border-[#4d2a10] text-[#452611] font-extrabold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-3 grid grid-cols-2 gap-2.5">
          {crops.map((crop) => {
            const def = CROP_DEFS[crop];
            const count = state.inventory[def.seedId] ?? 0;
            return (
              <div
                key={crop}
                className="bg-[#fff8e7] border-2 border-[#8b5a2b] rounded-xl p-2.5 flex flex-col gap-2"
              >
                <div className="flex items-center gap-2">
                  <img
                    src={assets.farmIcons[def.seedId].url}
                    alt={def.seedName}
                    className="w-10 h-10 object-contain"
                  />
                  <div>
                    <div className="text-xs font-extrabold text-[#3c210e]">{def.name}</div>
                    <div className="text-[11px] font-bold text-[#6e4523] tabular-nums">
                      Có: {count} gói · {def.growSeconds}s
                    </div>
                  </div>
                </div>

                {count > 0 ? (
                  <button
                    type="button"
                    data-testid={`plant-seed-${crop}`}
                    onClick={() => onSelectSeed(crop)}
                    className="min-h-[40px] w-full rounded-lg bg-[#4d933a] hover:bg-[#5ca847] text-[#fffef6] text-xs font-extrabold border-2 border-[#2a541e] shadow-[0_2px_0_#2a541e] cursor-pointer"
                  >
                    Gieo ngay
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={state.coins < def.seedCost}
                    onClick={() => onQuickBuySeed(crop)}
                    className={`min-h-[40px] w-full rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                      state.coins >= def.seedCost
                        ? 'bg-[#d97724] border-[#5b2f10] text-[#fffaf0]'
                        : 'bg-[#d9ccb2] border-[#9c8667] text-[#736149] cursor-not-allowed'
                    }`}
                  >
                    Mua ({def.seedCost} xu)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
