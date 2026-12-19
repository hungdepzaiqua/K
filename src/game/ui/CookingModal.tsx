import { useState } from 'react';
import type { TycoonAssets } from '../assets/assetLoader';
import {
  INGREDIENT_META,
  RECIPES,
  type IngredientId,
  type RecipeCategory,
  type RecipeDef,
} from '../tycoonData';
import { canCookRecipe, type TycoonGameState } from '../tycoonRules';

interface CookingModalProps {
  assets: TycoonAssets;
  state: TycoonGameState;
  onCook: (recipe: RecipeDef) => void;
  onClose: () => void;
}

export function CookingModal({ assets, state, onCook, onClose }: CookingModalProps) {
  const [category, setCategory] = useState<RecipeCategory>('base');

  const filtered = RECIPES.filter((r) => r.category === category);

  const getIngUrl = (id: IngredientId) => {
    const meta = INGREDIENT_META[id];
    if (meta.iconId) return assets.farmIcons[meta.iconId].url;
    if (id === 'apple') return assets.dishes.apple_pie.url;
    if (id === 'lemon') return assets.dishes.lemonade.url;
    return assets.dishes.pancake.url;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bảng nấu ăn 18 món"
      className="fixed inset-0 z-40 bg-[#190e07]/75 flex items-center justify-center p-3"
    >
      <div className="w-full max-w-[440px] max-h-[88dvh] bg-[#f7ebd2] border-4 border-[#6d411f] rounded-2xl shadow-[0_8px_0_#3b200c] flex flex-col overflow-hidden text-[#3c210e]">
        {/* Header với chân dung Đầu bếp */}
        <div className="bg-[#7b4924] px-3.5 py-2.5 border-b-2 border-[#522d12] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src={assets.portraits.chefSparkle}
              alt="Đầu bếp"
              className="w-10 h-10 rounded-full bg-[#f4e2bc] border-2 border-[#e3b06b] object-cover"
            />
            <div>
              <h2 className="text-base font-extrabold text-[#fff6df] leading-tight">
                Bếp Lò Quán Ăn
              </h2>
              <p className="text-[11px] font-semibold text-[#f3cf99]">
                Chọn món đủ nguyên liệu để xào nấu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bếp nấu"
            className="min-h-[40px] min-w-[40px] rounded-lg bg-[#f4e4c1] border-2 border-[#4d2a10] text-[#452611] font-extrabold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tab chọn nhóm món (6 món mỗi tab = 18 món) */}
        <div className="grid grid-cols-3 gap-1.5 p-2.5 bg-[#ead5ae] border-b border-[#c59d6c]">
          {(
            [
              ['base', '6 Món Cơ Bản'],
              ['main', '6 Món Chính'],
              ['dessert', '6 Tráng Miệng'],
            ] as Array<[RecipeCategory, string]>
          ).map(([cat, title]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-extrabold border-2 transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#d97724] border-[#5b2f10] text-[#fffaf0]'
                  : 'bg-[#f8edd5] border-[#a87b4a] text-[#4c2b14]'
              }`}
            >
              {title}
            </button>
          ))}
        </div>

        {/* Lưới 6 ô món ăn */}
        <div className="p-2.5 overflow-y-auto grid grid-cols-2 gap-2">
          {filtered.map((recipe) => {
            const unlocked = state.unlockedRecipes.includes(recipe.id);
            const cookable = unlocked && canCookRecipe(state.inventory, recipe);

            return (
              <button
                key={recipe.id}
                type="button"
                data-testid={`cook-recipe-${recipe.id}`}
                disabled={!cookable}
                onClick={() => onCook(recipe)}
                className={`p-2 rounded-xl border-2 text-left flex flex-col justify-between gap-1.5 transition-transform ${
                  cookable
                    ? 'bg-[#fff8e7] hover:bg-[#ffffff] active:scale-[0.98] border-[#8b5a2b] shadow-[0_3px_0_#8b5a2b] cursor-pointer'
                    : 'bg-[#e3d3b6]/80 border-[#b2946d] opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-2">
                  <img
                    src={assets.dishes[recipe.id].url}
                    alt={recipe.name}
                    className={`w-11 h-11 object-contain shrink-0 ${!unlocked ? 'grayscale opacity-60' : ''}`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#3c210e] leading-snug line-clamp-2">
                      {recipe.name}
                    </div>
                    <div className="text-[11px] font-bold text-[#a45c17] tabular-nums">
                      {unlocked ? `${recipe.sellPrice} xu` : 'Chưa mở khóa'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 pt-1 border-t border-[#dfc79e]">
                  {Object.entries(recipe.ingredients).map(([ingId, qty]) => {
                    const id = ingId as IngredientId;
                    const have = state.inventory[id] ?? 0;
                    const ok = have >= (qty ?? 0);
                    return (
                      <span
                        key={id}
                        className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                          ok ? 'bg-[#dff0ce] text-[#285319]' : 'bg-[#f8dad7] text-[#7c231a]'
                        }`}
                      >
                        <img src={getIngUrl(id)} alt="" className="w-3.5 h-3.5 object-contain" />
                        {have}/{qty}
                      </span>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
