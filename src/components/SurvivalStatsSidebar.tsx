import { classifyStatusTone, getStatStateLabel } from '../game/survivalRules';
import type { SurvivalState } from '../game/survivalTypes';

interface SurvivalStatsSidebarProps {
  state: SurvivalState;
}

function OrnateMeterIcon({ kind }: { kind: 'food' | 'fuel' | 'morale' | 'danger' }) {
  if (kind === 'food') {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
        <path
          d="M11 8c0-2 2-3 5-3s5 1 5 3l-1.5 2.5h-7L11 8Zm-1 3.5h12c2.2 3.2 3 6.8 2.4 10.6-.4 2.5-2.6 4.4-5.2 4.4h-6.4c-2.6 0-4.8-1.9-5.2-4.4-.6-3.8.2-7.4 2.4-10.6Z"
          fill="#d9b26a"
          stroke="#4b3218"
          strokeWidth="1.6"
        />
        <path d="M12 16c2 1.2 6 1.2 8 0" stroke="#4b3218" strokeWidth="1.5" fill="none" />
      </svg>
    );
  }
  if (kind === 'fuel') {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
        <path
          d="M12 6h8m-6 0v3h4V6m-7 5h10l1.5 11.5a2 2 0 0 1-2 2.2h-9a2 2 0 0 1-2-2.2L11 11Z"
          fill="#2d2318"
          stroke="#d4a656"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M16 14c1.6 2 2.5 3.4 2.5 5a2.5 2.5 0 1 1-5 0c0-1.6.9-3 2.5-5Z"
          fill="#f59e0b"
        />
      </svg>
    );
  }
  if (kind === 'morale') {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
        <path
          d="M5 12c3.5.5 6 2.5 7 5M27 12c-3.5.5-6 2.5-7 5"
          stroke="#e7c67b"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M16 25s-6.5-4-6.5-9.2A3.7 3.7 0 0 1 16 13.4a3.7 3.7 0 0 1 6.5 2.4C22.5 21 16 25 16 25Z"
          fill="#e28743"
          stroke="#4b2c13"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
      <polygon
        points="16,3 20,9 27,8 24,15 29,20 22,22 21,28 16,24 11,28 10,22 3,20 8,15 5,8 12,9"
        fill="#7f1d1d"
        stroke="#e0aa59"
        strokeWidth="1.3"
      />
      <ellipse cx="16" cy="16" rx="6" ry="3.8" fill="#fef2f2" stroke="#450a0a" strokeWidth="1.3" />
      <circle cx="16" cy="16" r="2.2" fill="#dc2626" />
    </svg>
  );
}

interface VitalMedallionProps {
  label: string;
  value: number;
  kind: 'food' | 'fuel' | 'morale' | 'danger';
  testId: string;
}

function VitalMedallion({ label, value, kind, testId }: VitalMedallionProps) {
  const isDanger = kind === 'danger';
  const status = getStatStateLabel(value, isDanger);
  const isCritical = status.tone === 'critical';

  let fillStyle = 'bg-gradient-to-r from-[#b88937] to-[#e2b964]';
  if (kind === 'fuel') fillStyle = 'bg-gradient-to-r from-[#b45309] to-[#f59e0b]';
  if (kind === 'morale') fillStyle = 'bg-gradient-to-r from-[#c25924] to-[#f59e0b]';
  if (kind === 'danger') fillStyle = 'bg-gradient-to-r from-[#991b1b] to-[#ef4444]';

  if (isCritical) {
    fillStyle = 'bg-gradient-to-r from-[#991b1b] to-[#ef4444] animate-pulse';
  }

  return (
    <div
      data-testid={testId}
      className={`rpg-vital-card relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 border transition-colors ${
        isCritical
          ? 'bg-[#361616]/90 border-[#ef4444]/80'
          : 'bg-[#0f2920]/90 border-[#9c7940]/75'
      }`}
    >
      {/* Left Circular Brass Medallion */}
      <div
        className={`rpg-vital-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 shadow-md ${
          isDanger
            ? 'bg-gradient-to-b from-[#5e1818] to-[#340d0d] border-[#c8964a]'
            : 'bg-gradient-to-b from-[#46311d] to-[#261a0e] border-[#c8964a]'
        }`}
      >
        <OrnateMeterIcon kind={kind} />
      </div>

      {/* Right Title + Parchment Meter Plate */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center justify-between gap-1.5">
          <span className="rpg-vital-label font-display text-xs sm:text-sm font-bold tracking-wide text-[#f4e6c8] uppercase truncate">
            {label}
          </span>
          <span
            className={`rpg-vital-status text-[11px] font-bold shrink-0 ${
              isCritical
                ? 'text-[#fca5a5] animate-pulse'
                : status.tone === 'warn'
                  ? 'text-[#fcd34d]'
                  : 'text-[#a7d7c5]'
            }`}
          >
            {status.label}
          </span>
        </div>

        <div className="rpg-parchment-plate rounded border border-[#8c6935] px-2 py-1 space-y-1">
          <div
            className="w-full h-2.5 bg-[#3b2b1a] border border-[#73542a] rounded-xs overflow-hidden"
            role="progressbar"
            aria-label={label}
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full transition-[width] duration-300 ${fillStyle}`}
              style={{ width: `${value}%` }}
            />
          </div>
          <div className="font-num text-xs font-bold text-[#2b1d10] text-center leading-none">
            {value} / 100
          </div>
        </div>
      </div>
    </div>
  );
}

export function SurvivalStatsSidebar({ state }: SurvivalStatsSidebarProps) {
  return (
    <section aria-label="Chỉ số sinh tồn và trạng thái">
      {/* 4-Column Horizontal Vital Meters Strip */}
      <div className="rpg-emerald-band rpg-vitals-strip border-x-2 border-b-2 border-[#8c6b3b] px-3 py-3 sm:px-4">
        <div className="rpg-vitals-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <VitalMedallion label="Lương thực" value={state.food} kind="food" testId="stat-food" />
          <VitalMedallion label="Nhiên liệu" value={state.fuel} kind="fuel" testId="stat-fuel" />
          <VitalMedallion label="Tinh thần" value={state.morale} kind="morale" testId="stat-morale" />
          <VitalMedallion
            label="Độ Nguy Hiểm"
            value={state.danger}
            kind="danger"
            testId="stat-danger"
          />
        </div>
      </div>

      {/* Centered Status Strip on Carved Oak Divider */}
      <div className="rpg-wood-divider rpg-status-strip border-x-2 border-b-2 border-[#8c6b3b] px-4 py-2 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-semibold text-[#d9c39a]">Trạng thái:</span>
        <div data-testid="statuses-container" className="flex flex-wrap items-center justify-center gap-2">
          {state.statuses.length === 0 ? (
            <span className="text-xs font-semibold text-[#efe2c4] px-2.5 py-0.5 rounded bg-[#183b2f] border border-[#9e7b44]/60">
              [ Bình thường ]
            </span>
          ) : (
            state.statuses.map((statusText) => {
              const tone = classifyStatusTone(statusText);
              const badgeClass =
                tone === 'good'
                  ? 'bg-[#173e31] border-[#8eb68a] text-[#dff5e2]'
                  : 'bg-[#4f2018] border-[#c88a55] text-[#fde2c8]';
              return (
                <span
                  key={statusText}
                  className={`inline-flex items-center px-2.5 py-0.5 text-xs font-bold rounded border shadow-xs ${badgeClass}`}
                >
                  [ {statusText} ]
                </span>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
