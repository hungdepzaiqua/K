import { getItemDefinition, MAX_INVENTORY_SLOTS } from '../game/survivalItems';

interface SurvivalInventoryPanelProps {
  inventory: string[];
  disabled: boolean;
  onUseItem: (index: number, itemName: string) => void;
}

function ItemSvgIcon({ iconKey }: { iconKey: string }) {
  if (iconKey === 'rations') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#166534]" aria-hidden="true">
        <path
          d="M5 7h14v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7Zm2-3h10l1 3H6l1-3Zm3 7v5m4-5v5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (iconKey === 'fuel') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#b45309]" aria-hidden="true">
        <path
          d="M7 5h8l2 3v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 5h4m-4 4h4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (iconKey === 'medkit') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#991b1b]" aria-hidden="true">
        <path
          d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8Zm5-3h6v3H9V5Zm3 6v6m-3-3h6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (iconKey === 'sedative') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#0f5257]" aria-hidden="true">
        <path
          d="M9 4h6m-4 0v3l-4 7a4 4 0 0 0 3.5 6h3a4 4 0 0 0 3.5-6l-4-7V4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (iconKey === 'radio') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#123c2f]" aria-hidden="true">
        <path
          d="M7 9V3m-2 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm3 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm7-1h2m-2 3h2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#7c2d12]" aria-hidden="true">
      <path
        d="M14.5 4.5 19.5 9.5M17 7 6 18l-2 2 2-2 11-11ZM9 6l9 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SurvivalInventoryPanel({
  inventory,
  disabled,
  onUseItem,
}: SurvivalInventoryPanelProps) {
  const slots = Array.from({ length: MAX_INVENTORY_SLOTS }, (_, idx) => inventory[idx] ?? null);

  return (
    <section
      data-testid="inventory-panel"
      className="bg-[#241911] border-2 border-[#8c6b3b] rounded-lg px-3 py-2.5 space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#e8c67c] uppercase">
          Túi đồ sinh tồn
        </h2>
        <span data-testid="inventory-count" className="font-num text-xs font-bold text-[#d7c299]">
          {inventory.length} / {MAX_INVENTORY_SLOTS} ô
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
        {slots.map((itemName, index) => {
          if (!itemName) {
            return (
              <div
                key={`empty-${index}`}
                className="rounded border border-dashed border-[#6e522d] bg-[#18110c]/75 px-2 py-2 flex items-center justify-center min-h-[68px]"
              >
                <span className="text-[11px] text-[#7a6445] font-medium">Ô trống</span>
              </div>
            );
          }

          const def = getItemDefinition(itemName);
          const isPassiveGear = def.kind === 'gear';

          return (
            <div
              key={`${itemName}-${index}`}
              title={def.description}
              className="rpg-parchment-plate rounded border border-[#9e7b44] p-2 flex flex-col justify-between gap-1.5 min-h-[68px]"
            >
              <div className="flex items-start gap-1.5 min-w-0">
                <div className="mt-0.5 shrink-0">
                  <ItemSvgIcon iconKey={def.iconKey} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#2b1d10] truncate">{def.name}</div>
                  <div className="text-[10px] text-[#5c4327] leading-tight truncate">
                    {def.shortEffect}
                  </div>
                </div>
              </div>

              {isPassiveGear ? (
                <span className="text-[10px] font-bold text-[#7c2d12] text-center">
                  Bị động
                </span>
              ) : (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onUseItem(index, def.name)}
                  aria-label={`Sử dụng ${def.name} ở ô ${index + 1}`}
                  className="w-full py-0.5 px-1.5 rounded bg-[#163c2f] hover:bg-[#1f5240] disabled:opacity-45 disabled:cursor-not-allowed border border-[#8c6b3b] text-[10px] font-bold text-[#f5ebd2] transition-colors cursor-pointer"
                >
                  {def.name === 'Bộ đàm cũ' ? 'Phát sóng' : 'Sử dụng'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
