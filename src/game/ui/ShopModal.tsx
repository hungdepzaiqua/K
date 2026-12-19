import { useState } from 'react';
import type { CropKind, DishSpriteId, TycoonAssets } from '../assets/assetLoader';
import {
  CROP_DEFS,
  FERTILIZER_COST,
  RECIPES,
  UPGRADE_DEFS,
  type UpgradeId,
} from '../tycoonData';
import type { TycoonGameState } from '../tycoonRules';

interface ShopModalProps {
  assets: TycoonAssets;
  state: TycoonGameState;
  onBuySeed: (crop: CropKind, qty: number) => void;
  onBuyFertilizer: (qty: number) => void;
  onUnlockRecipe: (recipeId: DishSpriteId) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onClose: () => void;
}

type ShopTab = 'farm' | 'recipes' | 'upgrades';

export function ShopModal({
  assets,
  state,
  onBuySeed,
  onBuyFertilizer,
  onUnlockRecipe,
  onBuyUpgrade,
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('farm');
  const crops: CropKind[] = ['strawberry', 'carrot', 'tomato', 'wheat'];
  const unlockableRecipes = RECIPES.filter((r) => !r.unlockedByDefault);

  const getUpgradeThumb = (id: UpgradeId) => {
    const c =
      id === 'pet_cat'
        ? assets.petsAndUpgrades.catSit
        : id === 'pet_corgi'
        ? assets.petsAndUpgrades.corgi
        : id === 'pet_lucky_cat'
        ? assets.petsAndUpgrades.luckyCat
        : id === 'upgrade_juice_cart'
        ? assets.petsAndUpgrades.juiceCart
        : assets.petsAndUpgrades.stringLights;
    return c.toDataURL('image/png');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cửa hàng Nông trại và Quán ăn"
      className="fixed inset-0 z-40 bg-[#190e07]/75 flex items-center justify-center p-3"
    >
      <div className="w-full max-w-[440px] max-h-[88dvh] bg-[#f7ebd2] border-4 border-[#6d411f] rounded-2xl shadow-[0_8px_0_#3b200c] flex flex-col overflow-hidden text-[#3c210e]">
        <div className="bg-[#7b4924] px-3.5 py-2.5 border-b-2 border-[#522d12] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#fff6df]">Cửa Hàng Làng Quê</h2>
            <p className="text-xs font-bold text-[#ffec9c] tabular-nums">
              Hiện có: {state.coins} xu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa hàng"
            className="min-h-[40px] min-w-[40px] rounded-lg bg-[#f4e4c1] border-2 border-[#4d2a10] text-[#452611] font-extrabold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-2.5 bg-[#ead5ae] border-b border-[#c59d6c]">
          {(
            [
              ['farm', 'Hạt & Phân'],
              ['recipes', 'Mở 12 Món'],
              ['upgrades', 'Thú & Quán'],
            ] as Array<[ShopTab, string]>
          ).map(([t, label]) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                tab === t
                  ? 'bg-[#d97724] border-[#5b2f10] text-[#fffaf0]'
                  : 'bg-[#f8edd5] border-[#a87b4a] text-[#4c2b14]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-2.5 overflow-y-auto flex flex-col gap-2">
          {tab === 'farm' && (
            <>
              {crops.map((crop) => {
                const def = CROP_DEFS[crop];
                const have = state.inventory[def.seedId] ?? 0;
                return (
                  <div
                    key={crop}
                    className="bg-[#fff8e7] border-2 border-[#8b5a2b] rounded-xl p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={assets.farmIcons[def.seedId].url}
                        alt={def.seedName}
                        className="w-11 h-11 object-contain"
                      />
                      <div>
                        <div className="text-sm font-extrabold text-[#3c210e]">{def.seedName}</div>
                        <div className="text-xs font-bold text-[#6e4523] tabular-nums">
                          Đang có: {have} · Chín {def.growSeconds}s · Thu {def.baseYield}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={state.coins < def.seedCost * 2}
                      onClick={() => onBuySeed(crop, 2)}
                      className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-extrabold border-2 whitespace-nowrap ${
                        state.coins >= def.seedCost * 2
                          ? 'bg-[#d97724] hover:bg-[#e58431] border-[#5b2f10] text-[#fffaf0] cursor-pointer'
                          : 'bg-[#dfd3bb] border-[#a59173] text-[#77654d] cursor-not-allowed'
                      }`}
                    >
                      Mua 2 ({def.seedCost * 2} xu)
                    </button>
                  </div>
                );
              })}

              <div className="bg-[#fff8e7] border-2 border-[#8b5a2b] rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={assets.farmIcons.fertilizer.url}
                    alt="Bao phân bón"
                    className="w-11 h-11 object-contain"
                  />
                  <div>
                    <div className="text-sm font-extrabold text-[#3c210e]">Bao phân bón</div>
                    <div className="text-xs font-bold text-[#6e4523] tabular-nums">
                      Đang có: {state.inventory.fertilizer ?? 0} · Tăng tốc &amp; +1 sản lượng
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={state.coins < FERTILIZER_COST}
                  onClick={() => onBuyFertilizer(1)}
                  className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-extrabold border-2 whitespace-nowrap ${
                    state.coins >= FERTILIZER_COST
                      ? 'bg-[#4d933a] hover:bg-[#5ca847] border-[#2a541e] text-[#fffef6] cursor-pointer'
                      : 'bg-[#dfd3bb] border-[#a59173] text-[#77654d] cursor-not-allowed'
                  }`}
                >
                  Mua 1 ({FERTILIZER_COST} xu)
                </button>
              </div>
            </>
          )}

          {tab === 'recipes' &&
            unlockableRecipes.map((r) => {
              const owned = state.unlockedRecipes.includes(r.id);
              const canAfford = state.coins >= r.unlockCost;
              return (
                <div
                  key={r.id}
                  className="bg-[#fff8e7] border-2 border-[#8b5a2b] rounded-xl p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={assets.dishes[r.id].url}
                      alt={r.name}
                      className="w-11 h-11 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#3c210e] truncate">{r.name}</div>
                      <div className="text-xs font-bold text-[#6e4523] tabular-nums">
                        Giá bán: {r.sellPrice} xu · +{r.starPoints} điểm sao
                      </div>
                    </div>
                  </div>
                  {owned ? (
                    <span className="px-2.5 py-1.5 text-xs font-extrabold text-[#2a6b20] whitespace-nowrap">
                      Đã mở khóa
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUnlockRecipe(r.id)}
                      className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-extrabold border-2 whitespace-nowrap ${
                        canAfford
                          ? 'bg-[#d97724] hover:bg-[#e58431] border-[#5b2f10] text-[#fffaf0] cursor-pointer'
                          : 'bg-[#dfd3bb] border-[#a59173] text-[#77654d] cursor-not-allowed'
                      }`}
                    >
                      Mở ({r.unlockCost} xu)
                    </button>
                  )}
                </div>
              );
            })}

          {tab === 'upgrades' &&
            UPGRADE_DEFS.map((u) => {
              const owned = state.upgrades.includes(u.id);
              const canAfford = state.coins >= u.cost;
              return (
                <div
                  key={u.id}
                  className="bg-[#fff8e7] border-2 border-[#8b5a2b] rounded-xl p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={getUpgradeThumb(u.id)}
                      alt={u.name}
                      className="w-12 h-12 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#3c210e]">{u.name}</div>
                      <div className="text-[11px] font-semibold text-[#6e4523] leading-snug">
                        {u.description}
                      </div>
                    </div>
                  </div>
                  {owned ? (
                    <span className="px-2.5 py-1.5 text-xs font-extrabold text-[#2a6b20] whitespace-nowrap">
                      Đã sở hữu
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`buy-upgrade-${u.id}`}
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(u.id)}
                      className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-extrabold border-2 whitespace-nowrap ${
                        canAfford
                          ? 'bg-[#d97724] hover:bg-[#e58431] border-[#5b2f10] text-[#fffaf0] cursor-pointer'
                          : 'bg-[#dfd3bb] border-[#a59173] text-[#77654d] cursor-not-allowed'
                      }`}
                    >
                      Mua ({u.cost} xu)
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
