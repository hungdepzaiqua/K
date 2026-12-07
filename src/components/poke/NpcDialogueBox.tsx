import type { NpcCharacterId, NpcMood } from '../../poke/types';
import { PokemonPixelImg } from './PokemonPixelImg';

interface NpcDialogueBoxProps {
  character: NpcCharacterId;
  speakerName: string;
  speakerTitle?: string;
  mood: NpcMood;
  text: string;
  petSpeciesId?: string;
  petIsShiny?: boolean;
  accentColor?: string;
  onPortraitTap?: () => void;
}

const MOOD_BADGE: Record<NpcMood, { label: string; badge: string; bg: string }> = {
  happy: { label: 'Vui vẻ', badge: '♥', bg: '#f43f5e' },
  caring: { label: 'Ân cần', badge: '+', bg: '#ec4899' },
  excited: { label: 'Phấn khích', badge: '★', bg: '#f59e0b' },
  worried: { label: 'Lo lắng', badge: '!', bg: '#f97316' },
  battle: { label: 'Quyết tâm', badge: '⚡', bg: '#6366f1' },
  proud: { label: 'Tự hào', badge: '✦', bg: '#10b981' },
};

function HumanNpcPortrait({
  character,
  mood,
}: {
  character: Exclude<NpcCharacterId, 'pet'>;
  mood: NpcMood;
}) {
  const palette =
    character === 'nurse_joy'
      ? { hair: '#f472b6', hairShade: '#db2777', outfit: '#ffffff', trim: '#fb7185', cap: '#fff1f2', skin: '#fde6d8' }
      : character === 'shopkeeper'
        ? { hair: '#38bdf8', hairShade: '#0284c7', outfit: '#0ea5e9', trim: '#fde047', cap: '#0369a1', skin: '#fed7aa' }
        : character === 'oracle'
          ? { hair: '#c084fc', hairShade: '#7e22ce', outfit: '#4c1d95', trim: '#fbbf24', cap: '#6d28d9', skin: '#fde6d8' }
          : { hair: '#818cf8', hairShade: '#4338ca', outfit: '#312e81', trim: '#f97316', cap: '#4f46e5', skin: '#fed7aa' };

  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0 select-none" aria-hidden="true">
      {/* Soft backdrop */}
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#0f172a" stroke={palette.trim} strokeWidth="2.5" />

      {/* Hair back */}
      <path d="M16 24 C14 38 14 48 18 52 L46 52 C50 48 50 38 48 24 Z" fill={palette.hairShade} />

      {/* Shoulders / Outfit */}
      <path d="M14 58 C16 46 22 44 32 44 C42 44 48 46 50 58 Z" fill={palette.outfit} />
      <path d="M24 44 L32 52 L40 44" fill="none" stroke={palette.trim} strokeWidth="3" strokeLinecap="round" />

      {/* Face */}
      <rect x="20" y="18" width="24" height="24" rx="10" fill={palette.skin} />

      {/* Front hair bangs */}
      <path d="M18 24 C20 15 44 15 46 24 C40 20 35 23 32 19 C29 23 24 20 18 24 Z" fill={palette.hair} />

      {/* Character headwear */}
      {character === 'nurse_joy' && (
        <g>
          <rect x="21" y="9" width="22" height="9" rx="3" fill={palette.cap} stroke="#fb7185" strokeWidth="1.5" />
          <rect x="30" y="11" width="4" height="5" fill="#e11d48" />
          <rect x="29" y="12.5" width="6" height="2" fill="#e11d48" />
        </g>
      )}
      {character === 'shopkeeper' && (
        <g>
          <rect x="19" y="11" width="26" height="8" rx="3" fill={palette.cap} />
          <rect x="22" y="16" width="26" height="3" rx="1.5" fill="#fbbf24" />
        </g>
      )}
      {character === 'oracle' && (
        <g>
          <polygon points="32,7 36,14 28,14" fill="#fbbf24" />
          <circle cx="32" cy="15" r="2.5" fill="#38bdf8" />
        </g>
      )}
      {character === 'coach' && (
        <g>
          <rect x="19" y="12" width="26" height="6" rx="2" fill={palette.cap} />
          <rect x="23" y="13" width="7" height="4" rx="1" fill="#fde047" />
          <rect x="34" y="13" width="7" height="4" rx="1" fill="#fde047" />
        </g>
      )}

      {/* Eyebrows by mood */}
      {mood === 'worried' && (
        <g stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round">
          <line x1="23" y1="26" x2="28" y2="24" />
          <line x1="36" y1="24" x2="41" y2="26" />
        </g>
      )}
      {mood === 'battle' && (
        <g stroke="#1e293b" strokeWidth="2" strokeLinecap="round">
          <line x1="23" y1="24" x2="28" y2="26" />
          <line x1="36" y1="26" x2="41" y2="24" />
        </g>
      )}

      {/* Eyes by mood */}
      {mood === 'happy' || mood === 'proud' ? (
        <g stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M23 29 Q26 26 29 29" />
          <path d="M35 29 Q38 26 41 29" />
        </g>
      ) : mood === 'excited' ? (
        <g>
          <circle cx="26" cy="29" r="3" fill="#0f172a" />
          <circle cx="38" cy="29" r="3" fill="#0f172a" />
          <circle cx="25" cy="28" r="1.1" fill="#fde047" />
          <circle cx="37" cy="28" r="1.1" fill="#fde047" />
        </g>
      ) : (
        <g>
          <circle cx="26" cy="29" r="2.4" fill="#0f172a" />
          <circle cx="38" cy="29" r="2.4" fill="#0f172a" />
          <circle cx="25.2" cy="28.2" r="0.8" fill="#ffffff" />
          <circle cx="37.2" cy="28.2" r="0.8" fill="#ffffff" />
        </g>
      )}

      {/* Cheek blush when happy / caring / excited */}
      {(mood === 'happy' || mood === 'caring' || mood === 'excited') && (
        <g fill="#fb7185" opacity="0.55">
          <ellipse cx="23" cy="33" rx="2.3" ry="1.3" />
          <ellipse cx="41" cy="33" rx="2.3" ry="1.3" />
        </g>
      )}

      {/* Mouth by mood */}
      {mood === 'excited' ? (
        <path d="M28 34 Q32 40 36 34 Z" fill="#e11d48" />
      ) : mood === 'worried' ? (
        <path d="M28 36 Q32 33 36 36" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
      ) : mood === 'battle' ? (
        <line x1="28" y1="35.5" x2="36" y2="34.5" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M28 34 Q32 38 36 34" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function NpcDialogueBox({
  character,
  speakerName,
  speakerTitle,
  mood,
  text,
  petSpeciesId = 'pikachu',
  petIsShiny = false,
  accentColor = '#fb7185',
  onPortraitTap,
}: NpcDialogueBoxProps) {
  const moodInfo = MOOD_BADGE[mood];

  return (
    <div
      data-testid="npc-dialogue-box"
      data-mood={mood}
      className="flex items-center gap-3 rounded-xl border-2 bg-slate-950/90 p-3 shadow-lg"
      style={{ borderColor: accentColor }}
    >
      <button
        type="button"
        onClick={onPortraitTap}
        aria-label={`Biểu cảm ${speakerName}: ${moodInfo.label}`}
        className="relative shrink-0 cursor-pointer rounded-xl focus:outline-none"
      >
        {character === 'pet' ? (
          <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-amber-400/70 bg-slate-900">
            <PokemonPixelImg
              speciesId={petSpeciesId}
              frame={mood === 'excited' || mood === 'battle' ? 1 : 0}
              size={52}
              isShiny={petIsShiny}
              showAura
              alt={speakerName}
            />
          </div>
        ) : (
          <HumanNpcPortrait character={character} mood={mood} />
        )}
        <span
          className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-950 text-xs font-extrabold text-white shadow"
          style={{ backgroundColor: moodInfo.bg }}
        >
          {moodInfo.badge}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-sm font-bold text-white">{speakerName}</span>
          {speakerTitle && <span className="text-[11px] font-semibold text-slate-400">· {speakerTitle}</span>}
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
            style={{ backgroundColor: `${moodInfo.bg}cc` }}
          >
            {moodInfo.label}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">{text}</p>
      </div>
    </div>
  );
}
