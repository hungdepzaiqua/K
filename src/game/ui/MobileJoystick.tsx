import { useCallback, useEffect, useRef, useState } from 'react';

interface MobileJoystickProps {
  onChange: (x: number, y: number) => void;
}

const PAD_SIZE = 116;
const KNOB_SIZE = 48;
const MAX_RADIUS = 38;
const DEADZONE = 0.14;

export function MobileJoystick({ onChange }: MobileJoystickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [engaged, setEngaged] = useState(false);
  const [sprintingRim, setSprintingRim] = useState(false);

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    setEngaged(false);
    setSprintingRim(false);
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    onChangeRef.current(0, 0);
  }, []);

  useEffect(() => {
    window.addEventListener('blur', resetStick);
    return () => {
      window.removeEventListener('blur', resetStick);
      onChangeRef.current(0, 0);
    };
  }, [resetStick]);

  const updateFromClientPos = useCallback((clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(MAX_RADIUS, dist);
    const scale = dist > 0 ? clampedDist / dist : 0;
    const kx = dx * scale;
    const ky = dy * scale;

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0px)`;
    }

    const nx = kx / MAX_RADIUS;
    const ny = ky / MAX_RADIUS;
    const mag = Math.hypot(nx, ny);

    if (mag <= DEADZONE) {
      setSprintingRim(false);
      onChangeRef.current(0, 0);
    } else {
      setSprintingRim(mag >= 0.86);
      onChangeRef.current(nx, ny);
    }
  }, []);

  return (
    <div
      ref={padRef}
      data-testid="mobile-joystick"
      role="application"
      aria-label="Cần điều khiển di chuyển"
      style={{ width: PAD_SIZE, height: PAD_SIZE }}
      onPointerDown={(e) => {
        if (activePointerIdRef.current !== null) return;
        e.preventDefault();
        activePointerIdRef.current = e.pointerId;
        setEngaged(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic pointer events in tests may not support pointer capture
        }
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      onLostPointerCapture={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        resetStick();
      }}
      className={`relative rounded-full touch-none select-none flex items-center justify-center border-2 transition-colors ${
        engaged
          ? 'bg-[#3b2314]/70 border-[#fff3db]/90'
          : 'bg-[#3b2314]/50 border-[#e9d5b1]/75'
      } shadow-[0_4px_0_rgba(32,18,10,0.55)]`}
    >
      {/* Vòng ranh giới chạy nhanh khi đẩy ra mép ngoài */}
      <div
        aria-hidden="true"
        className={`absolute inset-2.5 rounded-full border transition-colors pointer-events-none ${
          sprintingRim ? 'border-[#f5a756]/80' : 'border-[#f4e6ca]/25'
        }`}
      />

      {/* Dấu định hướng 4 chiều */}
      <span
        aria-hidden="true"
        className="absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] leading-none text-[#f4e6ca]/70 pointer-events-none"
      >
        ▲
      </span>
      <span
        aria-hidden="true"
        className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] leading-none text-[#f4e6ca]/70 pointer-events-none"
      >
        ▼
      </span>
      <span
        aria-hidden="true"
        className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] leading-none text-[#f4e6ca]/70 pointer-events-none"
      >
        ◀
      </span>
      <span
        aria-hidden="true"
        className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] leading-none text-[#f4e6ca]/70 pointer-events-none"
      >
        ▶
      </span>

      {/* Núm cần gạt */}
      <div
        ref={knobRef}
        data-testid="mobile-joystick-knob"
        style={{ width: KNOB_SIZE, height: KNOB_SIZE }}
        className={`rounded-full border-2 shadow-[0_3px_0_#4e3018] pointer-events-none flex items-center justify-center transition-colors ${
          sprintingRim
            ? 'bg-[#d9843b] border-[#5b3315]'
            : 'bg-[#f4e6ca] border-[#6b4426]'
        }`}
      >
        <div
          className={`w-4 h-4 rounded-full border ${
            sprintingRim
              ? 'bg-[#fff3db]/40 border-[#fff3db]/60'
              : 'bg-[#d9b88c]/55 border-[#8a5d36]/40'
          }`}
        />
      </div>
    </div>
  );
}
