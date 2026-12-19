import { useState } from 'react';
import type { TycoonAssets } from '../assets/assetLoader';
import {
  CROP_DEFS,
  INGREDIENT_META,
  getRecipeById,
  type IngredientId,
} from '../tycoonData';
import {
  evaluateSkyAndLighting,
  formatClock,
  getStarRating,
  type ContextAction,
  type CookingJob,
  type OrderTicket,
  type TycoonGameState,
} from '../tycoonRules';
import { MobileJoystick } from './MobileJoystick';

interface TycoonHudProps {
  assets: TycoonAssets;
  state: TycoonGameState;
  tickets: OrderTicket[];
  activeAction: ContextAction | null;
  cookingJob: CookingJob | null;
  muted: boolean;
  modalOpen: boolean;
  onPrimaryAction: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onTouchSprint: (pressed: boolean) => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onToggleAudio: () => void;
  onToggleWeather: () => void;
}

export function TycoonHud({
  assets,
  state,
  tickets,
  activeAction,
  cookingJob,
  muted,
  modalOpen,
  onPrimaryAction,
  onJoystickMove,
  onTouchSprint,
  onOpenShop,
  onOpenSettings,
  onToggleAudio,
  onToggleWeather,
}: TycoonHudProps) {
  const [pantryExpanded, setPantryExpanded] = useState(false);
  const [inspectedTicket, setInspectedTicket] = useState<OrderTicket | null>(null);
  const [sprintActive, setSprintActive] = useState(false);

  const skyInfo = evaluateSkyAndLighting(state.timeMinutes, state.weather);
  const stars = getStarRating(state.starPoints);

  const clockIconUrl =
    state.weather === 'rain'
      ? assets.ui.hudIcons.rain
      : skyInfo.phase === 'morning'
      ? assets.ui.hudIcons.sun
      : skyInfo.phase === 'sunset'
      ? assets.ui.hudIcons.sunset
      : assets.ui.hudIcons.moon;

  const actionIconUrl = activeAction
    ? assets.ui.actionButtons[activeAction.icon]
    : state.player.carryingDish
    ? assets.ui.actionButtons.serve
    : state.player.carryingDirtyPlates > 0
    ? assets.ui.actionButtons.wash
    : assets.ui.actionButtons.cook;

  const actionLabel = activeAction
    ? activeAction.label
    : state.player.carryingDish
    ? 'Tìm bàn'
    : state.player.carryingDirtyPlates > 0
    ? 'Tới bồn rửa'
    : 'Khám phá';

  const ingredientKeys: IngredientId[] = [
    'strawberry',
    'carrot',
    'tomato',
    'wheat',
    'egg',
    'milk',
    'apple',
    'lemon',
    'honey',
  ];

  const renderIngredientThumb = (id: IngredientId) => {
    const meta = INGREDIENT_META[id];
    if (meta.iconId) {
      return assets.farmIcons[meta.iconId].url;
    }
    if (id === 'apple') return assets.dishes.apple_pie.url;
    if (id === 'lemon') return assets.dishes.lemonade.url;
    return assets.dishes.pancake.url;
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between p-2 sm:p-3.5">
      {/* PHẦN TRÊN: Góc trái (Xu + 5 sao + Kho) & Góc phải (Thời gian + Thời tiết + Shop + Cài đặt) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-1.5">
          {/* Góc trên trái */}
          <div className="relative flex flex-col items-start gap-1.5 pointer-events-auto shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 bg-[#4a2b16]/95 border-2 border-[#946233] rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5 shadow-[0_3px_0_#2b1609] whitespace-nowrap">
              <div className="flex items-center gap-1 pr-1.5 sm:pr-2 border-r border-[#80522a]">
                <span
                  className="inline-block w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#f5c034] border border-[#8e5b12]"
                  aria-hidden="true"
                />
                <span
                  data-testid="hud-coins"
                  className="text-xs sm:text-base font-extrabold text-[#ffec9c] tabular-nums"
                >
                  {state.coins}
                </span>
              </div>
              <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Đánh giá ${stars} sao`}>
                <span className="text-[#ffd247] text-xs sm:text-sm leading-none" aria-hidden="true">
                  ★
                </span>
                <span
                  data-testid="hud-stars"
                  className="text-xs sm:text-sm font-bold text-[#fff4d4] tabular-nums"
                >
                  {stars.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Nút mở/thu gọn Kho nguyên liệu */}
            <button
              type="button"
              onClick={() => setPantryExpanded((p) => !p)}
              aria-expanded={pantryExpanded}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#f4e4c1]/95 hover:bg-[#fff2d6] border-2 border-[#754824] shadow-[0_2px_0_#4b2b14] text-[#452611] text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <img
                src={assets.farmIcons.strawberry.url}
                alt=""
                className="w-4 h-4 object-contain shrink-0"
              />
              <span>Kho đồ</span>
              <span aria-hidden="true">{pantryExpanded ? '▲' : '▼'}</span>
            </button>

            {pantryExpanded && (
              <div
                data-testid="pantry-drawer"
                className="absolute left-0 top-full mt-1.5 z-30 bg-[#f6e8cb]/98 border-2 border-[#6e4220] rounded-lg p-2 shadow-[0_4px_0_#3e220e] w-[268px] sm:w-[310px]"
              >
                <div className="grid grid-cols-3 gap-1.5">
                  {ingredientKeys.map((id) => (
                    <div
                      key={id}
                      className="flex items-center gap-1.5 bg-[#ead5ae] border border-[#b48957] rounded px-1.5 py-1"
                    >
                      <img
                        src={renderIngredientThumb(id)}
                        alt={INGREDIENT_META[id].name}
                        className="w-5 h-5 object-contain shrink-0"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="text-[10px] font-bold text-[#533118] truncate">
                          {INGREDIENT_META[id].name}
                        </div>
                        <div className="text-xs font-extrabold text-[#2f1a0a] tabular-nums">
                          {state.inventory[id] ?? 0}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-[#c9a373] flex items-center justify-between text-[11px] font-bold text-[#5a3519]">
                  <span>
                    Hạt giống:{' '}
                    {(state.inventory.seed_strawberry ?? 0) +
                      (state.inventory.seed_carrot ?? 0) +
                      (state.inventory.seed_tomato ?? 0) +
                      (state.inventory.seed_wheat ?? 0)}
                  </span>
                  <span>Phân bón: {state.inventory.fertilizer ?? 0}</span>
                </div>
              </div>
            )}
          </div>

          {/* Góc trên phải: Ngày/Đêm + Thời tiết + Cửa hàng + Cài đặt + Âm thanh */}
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={onToggleWeather}
              aria-label={`Ngày ${state.day}, ${formatClock(state.timeMinutes)}, chạm đổi thời tiết`}
              className="min-h-[40px] sm:min-h-[44px] px-1.5 sm:px-2 py-1 rounded-lg bg-[#4a2b16]/95 border-2 border-[#946233] shadow-[0_3px_0_#2b1609] flex items-center gap-1 sm:gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <img src={clockIconUrl} alt="" className="w-5 h-5 sm:w-7 sm:h-7 object-contain shrink-0" />
              <div className="text-left leading-tight">
                <div className="text-[9px] sm:text-[10px] font-bold text-[#f2c88b]">Ng.{state.day}</div>
                <div
                  data-testid="hud-clock"
                  className="text-[11px] sm:text-xs font-extrabold text-[#fff8e4] tabular-nums"
                >
                  {formatClock(state.timeMinutes)}
                </div>
              </div>
            </button>

            <button
              type="button"
              data-testid="btn-open-shop"
              onClick={onOpenShop}
              aria-label="Mở Cửa hàng"
              className="min-h-[40px] sm:min-h-[44px] px-2 sm:px-2.5 py-1 rounded-lg bg-[#d97724] hover:bg-[#e58431] border-2 border-[#5b2f10] shadow-[0_3px_0_#5b2f10] text-[#fffaf0] text-[11px] sm:text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              Cửa hàng
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] p-1 rounded-lg bg-[#4a2b16]/95 border-2 border-[#946233] shadow-[0_3px_0_#2b1609] flex items-center justify-center cursor-pointer shrink-0"
            >
              <img
                src={assets.ui.hudIcons.audio}
                alt=""
                className={`w-6 h-6 sm:w-7 sm:h-7 object-contain ${muted ? 'opacity-45 grayscale' : ''}`}
              />
            </button>

            <button
              type="button"
              data-testid="btn-open-settings"
              onClick={onOpenSettings}
              aria-label="Cài đặt"
              className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] p-1 rounded-lg bg-[#4a2b16]/95 border-2 border-[#946233] shadow-[0_3px_0_#2b1609] flex items-center justify-center cursor-pointer shrink-0"
            >
              <img src={assets.ui.hudIcons.settings} alt="" className="w-6 h-6 sm:w-7 sm:h-7 object-contain" />
            </button>
          </div>
        </div>

        {/* Tối đa 3 Phiếu gọi món gọn gàng phía trên */}
        {tickets.length > 0 && !modalOpen && (
          <div
            data-testid="order-tickets-bar"
            className="flex items-start justify-center gap-2 pointer-events-auto"
          >
            {tickets.map((t) => {
              const barColor =
                t.mood === 'green'
                  ? 'bg-[#4fb848]'
                  : t.mood === 'yellow'
                  ? 'bg-[#e3a82b]'
                  : 'bg-[#dc4437]';
              const borderMood =
                t.mood === 'green'
                  ? 'border-[#5a9644]'
                  : t.mood === 'yellow'
                  ? 'border-[#b87f24]'
                  : 'border-[#b53226]';
              const custPortrait =
                t.customerKind === 'girl'
                  ? assets.portraits.girl
                  : t.customerKind === 'hiker'
                  ? assets.portraits.hiker
                  : t.customerKind === 'boy'
                  ? assets.portraits.boy
                  : assets.portraits.grandma;

              return (
                <button
                  key={t.customerId}
                  type="button"
                  onClick={() => setInspectedTicket(t)}
                  aria-label={`Phiếu gọi món ${t.dishName} của ${t.customerName}`}
                  className={`relative w-[104px] sm:w-[118px] bg-[#fbf1da] border-2 ${borderMood} rounded-lg p-1.5 shadow-[0_3px_0_rgba(45,25,12,0.55)] flex flex-col items-center gap-1 cursor-pointer active:translate-y-0.5`}
                >
                  <div className="flex items-center gap-1 w-full">
                    <img
                      src={custPortrait}
                      alt=""
                      className="w-5 h-5 rounded-full object-cover border border-[#8a5d36] shrink-0"
                    />
                    <span className="text-[10px] font-extrabold text-[#472913] truncate">
                      {t.customerName}
                    </span>
                  </div>
                  <img
                    src={assets.dishes[t.dishId].url}
                    alt={t.dishName}
                    className="w-9 h-9 object-contain"
                  />
                  <span className="text-[10px] font-bold text-[#3f2410] truncate w-full text-center">
                    {t.dishName}
                  </span>
                  <div className="w-full h-2 bg-[#dfd0b2] rounded-full overflow-hidden border border-[#9f7d53]">
                    <div
                      className={`h-full ${barColor} transition-all duration-150`}
                      style={{ width: `${Math.round(t.patienceRatio * 100)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Popup xem nhanh công thức khi chạm vào Phiếu gọi món */}
      {inspectedTicket && (
        <div
          role="dialog"
          aria-label="Chi tiết món khách gọi"
          className="fixed inset-x-4 top-[148px] mx-auto max-w-[320px] z-30 bg-[#f7ebd2] border-2 border-[#6e4220] rounded-xl p-3 shadow-[0_6px_0_#3d210d] pointer-events-auto"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <img
                src={assets.dishes[inspectedTicket.dishId].url}
                alt=""
                className="w-10 h-10 object-contain"
              />
              <div>
                <div className="text-sm font-extrabold text-[#3c210e]">
                  {inspectedTicket.dishName}
                </div>
                <div className="text-xs font-semibold text-[#754a29]">
                  Khách: {inspectedTicket.customerName} · Giá{' '}
                  {getRecipeById(inspectedTicket.dishId).sellPrice} xu
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInspectedTicket(null)}
              aria-label="Đóng chi tiết món"
              className="min-h-[36px] min-w-[36px] rounded-lg bg-[#e2cba1] border border-[#84552b] text-[#452611] font-extrabold text-sm cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(getRecipeById(inspectedTicket.dishId).ingredients).map(
              ([ingId, need]) => {
                const id = ingId as IngredientId;
                const have = state.inventory[id] ?? 0;
                const enough = have >= (need ?? 0);
                return (
                  <div
                    key={id}
                    className={`flex items-center gap-1 px-2 py-1 rounded border text-xs font-bold ${
                      enough
                        ? 'bg-[#e6f3d8] border-[#619446] text-[#264b18]'
                        : 'bg-[#fae0dd] border-[#c4564b] text-[#781f17]'
                    }`}
                  >
                    <img
                      src={renderIngredientThumb(id)}
                      alt=""
                      className="w-4 h-4 object-contain"
                    />
                    <span>
                      {INGREDIENT_META[id].name} {have}/{need}
                    </span>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* PHẦN DƯỚI: Thanh tiến trình nấu + Joystick (trái) + Nút Hành động chính & Chạy nhanh (phải) */}
      {!modalOpen && (
        <div className="flex flex-col gap-2">
          {cookingJob && (
            <div className="mx-auto bg-[#4a2b16]/95 border-2 border-[#a8733d] rounded-lg px-3 py-1.5 shadow-[0_3px_0_#2b1609] flex items-center gap-2 pointer-events-none">
              <img
                src={assets.dishes[cookingJob.recipeId].url}
                alt=""
                className="w-6 h-6 object-contain"
              />
              <div className="w-36 sm:w-44">
                <div className="text-[11px] font-bold text-[#ffebc2] flex justify-between">
                  <span className="truncate">{getRecipeById(cookingJob.recipeId).name}</span>
                  <span className="tabular-nums">
                    {Math.min(100, Math.round((cookingJob.elapsed / cookingJob.duration) * 100))}%
                  </span>
                </div>
                <div className="w-full h-2 bg-[#2d180a] rounded-full overflow-hidden mt-0.5 border border-[#8d5d30]">
                  <div
                    className="h-full bg-[#f5a236]"
                    style={{
                      width: `${Math.min(100, (cookingJob.elapsed / cookingJob.duration) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Hiển thị ngắn hạt giống đang chọn khi đứng gần vườn */}
          {activeAction?.kind === 'plant' && (
            <div className="mx-auto bg-[#f6e8cb]/95 border border-[#754824] rounded px-2.5 py-1 text-[11px] font-bold text-[#462712]">
              Đang chọn: {CROP_DEFS[state.selectedSeed].seedName}
            </div>
          )}

          <div className="flex items-end justify-between gap-3">
            {/* Góc dưới trái: Joystick ảo */}
            <div className="pointer-events-auto">
              <MobileJoystick onChange={onJoystickMove} />
            </div>

            {/* Góc dưới phải: Chạy nhanh + Nút hành động tròn 6 trạng thái */}
            <div className="flex items-end gap-2.5 pointer-events-auto">
              <button
                type="button"
                aria-label="Chạy nhanh"
                aria-pressed={sprintActive}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setSprintActive(true);
                  onTouchSprint(true);
                }}
                onPointerUp={() => {
                  setSprintActive(false);
                  onTouchSprint(false);
                }}
                onPointerCancel={() => {
                  setSprintActive(false);
                  onTouchSprint(false);
                }}
                onPointerLeave={() => {
                  if (sprintActive) {
                    setSprintActive(false);
                    onTouchSprint(false);
                  }
                }}
                className={`min-h-[48px] min-w-[48px] px-3 py-2 rounded-full border-2 font-extrabold text-xs shadow-[0_3px_0_#2b1609] cursor-pointer transition-transform active:translate-y-0.5 ${
                  sprintActive
                    ? 'bg-[#e3862f] border-[#fff0cf] text-[#fffaf0]'
                    : 'bg-[#4a2b16]/90 border-[#b37e47] text-[#ffeac4]'
                }`}
              >
                Chạy
              </button>

              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  data-testid="btn-primary-action"
                  onClick={onPrimaryAction}
                  disabled={!activeAction}
                  aria-label={actionLabel}
                  className={`relative w-[76px] h-[76px] rounded-full flex items-center justify-center transition-transform ${
                    activeAction
                      ? 'cursor-pointer active:scale-95 drop-shadow-[0_4px_6px_rgba(24,12,4,0.6)]'
                      : 'opacity-55 cursor-default'
                  }`}
                >
                  <img
                    src={actionIconUrl}
                    alt={actionLabel}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                </button>
                <span className="px-2 py-0.5 rounded bg-[#2d190c]/90 border border-[#8e5e32] text-[11px] font-extrabold text-[#fff4d8] whitespace-nowrap">
                  {actionLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
