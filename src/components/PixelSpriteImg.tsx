import { useEffect, useState } from 'react';
import { getPixelSpriteDataUrl } from '../game/pixelSprites';

interface PixelSpriteImgProps {
  spriteId: string;
  alt: string;
  size?: number;
  animate?: boolean;
  flipX?: boolean;
  className?: string;
}

export function PixelSpriteImg({
  spriteId,
  alt,
  size = 64,
  animate = true,
  flipX = false,
  className = '',
}: PixelSpriteImgProps) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!animate) return;
    const id = window.setInterval(() => {
      setFrame((f) => (f === 0 ? 1 : 0));
    }, 360);
    return () => window.clearInterval(id);
  }, [animate]);

  const src = getPixelSpriteDataUrl(spriteId, frame, 4);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-800 text-xs text-slate-400 ${className}`}
        style={{ width: size, height: size }}
      >
        {alt}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`select-none object-contain drop-shadow-[0_4px_8px_rgba(2,6,23,0.5)] ${className}`}
      style={{
        width: size,
        height: size,
        transform: flipX ? 'scaleX(-1)' : undefined,
      }}
    />
  );
}
