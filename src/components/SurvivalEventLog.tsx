import { useEffect, useRef } from 'react';
import type { LogEntry, NpcInteraction } from '../game/survivalTypes';

interface SurvivalEventLogProps {
  currentDay: number;
  logs: LogEntry[];
  isLoading: boolean;
  inspectedEntryId: string | null;
  activeNpc: NpcInteraction | null;
  npcDisabled: boolean;
  onInspectEntry: (entry: LogEntry) => void;
  onSelectNpcChoice: (choiceAction: string) => void;
  onPreviewAction: (action: string | null) => void;
}

function formatInkDelta(label: string, delta: number, invertMeaning = false) {
  if (delta === 0) return null;
  const formatted = delta > 0 ? `+${delta}` : String(delta);
  const isGood = invertMeaning ? delta < 0 : delta > 0;
  return (
    <span
      key={label}
      className={`font-num text-[11px] font-bold px-1.5 py-0.5 rounded border ${
        isGood
          ? 'text-[#14532d] bg-[#dcfce7]/75 border-[#166534]/35'
          : 'text-[#7f1d1d] bg-[#fee2e2]/80 border-[#991b1b]/35'
      }`}
    >
      {label} {formatted}
    </span>
  );
}

export function SurvivalEventLog({
  currentDay,
  logs,
  isLoading,
  inspectedEntryId,
  activeNpc,
  npcDisabled,
  onInspectEntry,
  onSelectNpcChoice,
  onPreviewAction,
}: SurvivalEventLogProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [logs.length, isLoading]);

  const latest = logs[logs.length - 1];
  const pastEntries = logs.length > 1 ? logs.slice(0, -1) : [];

  const npcChoices = activeNpc
    ? [
        `Cho ${activeNpc.name} vào trú ẩn & chia sẻ đồ`,
        `Giao dịch lương thực lấy nhiên liệu với ${activeNpc.name}`,
        `Xua đuổi ${activeNpc.name} và khóa chặt cửa hầm`,
      ]
    : [];

  return (
    <section className="rpg-parchment-panel rpg-journal-card rounded-lg border-2 border-[#9e7b44] p-4 sm:p-5 flex flex-col justify-between gap-3 h-full min-h-[380px]">
      {/* Ornate Parchment Journal Title */}
      <div className="flex items-center justify-center gap-3 border-b border-[#9e7b44]/40 pb-2.5">
        <span aria-hidden="true" className="hidden sm:block h-px w-10 bg-[#8b6836]/60" />
        <h2 className="rpg-journal-title font-display text-base sm:text-xl font-bold tracking-wide text-[#2a1d11] text-center uppercase">
          Nhật ký sinh tồn · Ngày {currentDay}
        </h2>
        <span aria-hidden="true" className="hidden sm:block h-px w-10 bg-[#8b6836]/60" />
      </div>

      {/* Scrollable Past Log Entries on Parchment */}
      <div
        ref={scrollRef}
        data-testid="event-log"
        aria-live="polite"
        className="survival-scroll rpg-journal-scroll flex-1 max-h-[210px] sm:max-h-[245px] overflow-y-auto pr-1 space-y-2.5"
      >
        {pastEntries.length === 0 ? (
          <p className="text-sm text-[#4a3621] italic leading-relaxed px-1">
            Chưa có lượt nhật ký trước đó. Chọn một hành động bên dưới để viết tiếp hành trình cầm cự 10 ngày.
          </p>
        ) : (
          pastEntries.map((entry) => {
            const isSelected = inspectedEntryId === entry.id;
            const deltas = [
              formatInkDelta('Lương thực', entry.foodChange),
              formatInkDelta('Nhiên liệu', entry.fuelChange),
              formatInkDelta('Tinh thần', entry.moraleChange),
              formatInkDelta('Nguy hiểm', entry.dangerChange, true),
            ].filter(Boolean);

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onInspectEntry(entry)}
                className={`w-full text-left rounded-md border px-3 py-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#e3caa0]/90 border-[#7c5522] shadow-xs'
                    : 'bg-[#f6ebd2]/55 hover:bg-[#edd9b3]/80 border-[#b28f58]/45'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                  <span className="font-bold text-[#3f2812]">
                    • {entry.isIntro ? 'KHỞI ĐẦU' : `NGÀY ${entry.day}`}: {entry.action}
                  </span>
                  {entry.diceRollResult !== 'NONE' && (
                    <span
                      className={`font-num text-[11px] font-bold px-1.5 py-0.5 rounded border ${
                        entry.diceRollResult === 'SUCCESS'
                          ? 'text-[#14532d] bg-[#dcfce7]/85 border-[#166534]/40'
                          : 'text-[#7f1d1d] bg-[#fee2e2]/85 border-[#991b1b]/40'
                      }`}
                    >
                      {entry.diceRollResult === 'SUCCESS' ? 'Thành công' : 'Thất bại'}
                      {typeof entry.diceRollChance === 'number' ? ` (${entry.diceRollChance}%)` : ''}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-[#2d2013] leading-relaxed mt-1">
                  {entry.eventText}
                </p>

                {(deltas.length > 0 || entry.itemAdded || entry.itemRemoved || entry.statusAdd) && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {deltas}
                    {entry.itemAdded && (
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#dcfce7]/85 border border-[#166534]/35 text-[#14532d]">
                        +{entry.itemAdded}
                      </span>
                    )}
                    {entry.itemRemoved && (
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#fee2e2]/85 border border-[#991b1b]/35 text-[#7f1d1d]">
                        -{entry.itemRemoved}
                      </span>
                    )}
                    {entry.statusAdd && (
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#ffedd5] border border-[#9a3412]/35 text-[#7c2d12]">
                        [{entry.statusAdd}]
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Featured Bottom Emerald Scroll Callout ("DIỄN BIẾN MỚI") */}
      {latest && (
        <div className="rounded-md border-2 border-[#b58b4c] bg-gradient-to-b from-[#173d31] to-[#0f2920] px-4 py-3 text-[#f5ebd2] shadow-md space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onInspectEntry(latest)}
              className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#e8c67c] hover:text-[#fde68a] uppercase text-left cursor-pointer"
            >
              {isLoading
                ? 'Đang phân tích diễn biến mới...'
                : latest.isIntro
                  ? 'Tình huống khởi đầu · Ngày 1'
                  : `Diễn biến mới · Ngày ${latest.day}: ${latest.action}`}
            </button>

            {latest.diceRollResult !== 'NONE' && (
              <span
                className={`font-num text-[11px] font-bold px-2 py-0.5 rounded border ${
                  latest.diceRollResult === 'SUCCESS'
                    ? 'bg-[#14532d]/90 border-[#86efac]/60 text-[#dcfce7]'
                    : 'bg-[#7f1d1d]/90 border-[#fca5a5]/60 text-[#fee2e2]'
                }`}
              >
                Xúc xắc: {latest.diceRollResult === 'SUCCESS' ? 'THÀNH CÔNG' : 'THẤT BẠI'}
                {typeof latest.diceRollChance === 'number' ? ` (${latest.diceRollChance}%)` : ''}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-[#f3e7ca]">
            {latest.eventText}
          </p>

          {!latest.isIntro && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-num text-[#d7e5dc]">
              {latest.foodChange !== 0 && (
                <span className={latest.foodChange > 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                  Lương thực {latest.foodChange > 0 ? `+${latest.foodChange}` : latest.foodChange}
                </span>
              )}
              {latest.fuelChange !== 0 && (
                <span className={latest.fuelChange > 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                  Nhiên liệu {latest.fuelChange > 0 ? `+${latest.fuelChange}` : latest.fuelChange}
                </span>
              )}
              {latest.moraleChange !== 0 && (
                <span className={latest.moraleChange > 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                  Tinh thần {latest.moraleChange > 0 ? `+${latest.moraleChange}` : latest.moraleChange}
                </span>
              )}
              {latest.dangerChange !== 0 && (
                <span className={latest.dangerChange < 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                  Nguy hiểm {latest.dangerChange > 0 ? `+${latest.dangerChange}` : latest.dangerChange}
                </span>
              )}
              {latest.itemAdded && (
                <span className="text-[#fde68a] font-bold">+ Nhặt: {latest.itemAdded}</span>
              )}
              {latest.itemRemoved && (
                <span className="text-[#fca5a5] font-bold">- Mất: {latest.itemRemoved}</span>
              )}
              {latest.statusAdd && (
                <span className="text-[#fdba74] font-bold">+ [{latest.statusAdd}]</span>
              )}
              {latest.statusRemove && (
                <span className="text-[#7dd3fc] font-bold">- Gỡ [{latest.statusRemove}]</span>
              )}
            </div>
          )}

          {/* Inline NPC Branching Choice Panel inside Emerald Scroll */}
          {activeNpc && (
            <div
              data-testid="npc-panel"
              onClick={(e) => e.stopPropagation()}
              className="mt-2 pt-2.5 border-t border-[#b58b4c]/45 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#fde68a]">
                  Chạm trán: {activeNpc.name}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0c2019] border border-[#c8a15a]/60 text-[#f3e4c3] font-semibold">
                  {activeNpc.mood}
                </span>
              </div>
              <p className="text-xs italic text-[#e5dcc4]">“{activeNpc.dialogue}”</p>
              <div className="grid grid-cols-1 gap-1.5">
                {npcChoices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={npcDisabled}
                    onMouseEnter={() => {
                      if (!npcDisabled) onPreviewAction(choice);
                    }}
                    onMouseLeave={() => onPreviewAction(null)}
                    onClick={() => onSelectNpcChoice(choice)}
                    className="text-left px-3 py-2 rounded bg-[#1d4a3b] hover:bg-[#27604d] border border-[#c8a15a]/75 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-[#f7ebd1] transition-colors cursor-pointer"
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
