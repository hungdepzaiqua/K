import { useMemo } from 'react';
import { getPokeSpriteUrl } from '../../poke/pokemonSprites';

interface PokemonPixelImgProps {
  speciesId: string;
  frame?: 0 | 1;
  size?: number;
  className?: string;
  alt?: string;
  flipX?: boolean;
}

export function PokemonPixelImg({
  speciesId,
  frame = 0,
  size = 64,
  className = '',
  alt,
  flipX = false,
}: PokemonPixelImgProps) {
  const src = useMemo(() => getPokeSpriteUrl(speciesId, frame), [speciesId, frame]);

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
      className={`pixelated select-none object-contain ${className}`}
    />
  );
}
