import { useMemo } from 'react';
import { getPetEffectStyle } from '../../poke/pokemonData';
import { getPokeSpriteUrl } from '../../poke/pokemonSprites';

interface PokemonPixelImgProps {
  speciesId: string;
  frame?: 0 | 1;
  size?: number;
  className?: string;
  alt?: string;
  flipX?: boolean;
  isShiny?: boolean;
  showAura?: boolean;
}

export function PokemonPixelImg({
  speciesId,
  frame = 0,
  size = 64,
  className = '',
  alt,
  flipX = false,
  isShiny = false,
  showAura = false,
}: PokemonPixelImgProps) {
  const src = useMemo(() => getPokeSpriteUrl(speciesId, frame, isShiny), [speciesId, frame, isShiny]);
  const fx = useMemo(() => getPetEffectStyle(speciesId), [speciesId]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded bg-slate-800 text-xs font-bold text-slate-300 ${className}`}
      >
        {speciesId.slice(0, 3).toUpperCase()}
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {showAura && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full blur-md"
          style={{ background: isShiny ? 'rgba(253, 224, 71, 0.42)' : fx.auraColor }}
        />
      )}
      <img
        src={src}
        alt={alt ?? speciesId}
        width={size}
        height={size}
        draggable={false}
        referrerPolicy="no-referrer"
        style={{
          width: size,
          height: size,
          transform: flipX ? 'scaleX(-1)' : undefined,
        }}
        className="pixelated relative z-10 select-none object-contain"
      />
      {isShiny && (
        <span
          title="Ánh Kim (Shiny)"
          className="pointer-events-none absolute -top-0.5 -right-0.5 z-20 rounded bg-amber-400 px-1 text-[9px] font-extrabold leading-tight text-slate-950 shadow"
        >
          ★
        </span>
      )}
    </div>
  );
}
