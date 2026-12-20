import { useState } from 'react';
import type { AvatarStyle } from '../types';

interface AvatarViewProps {
  style?: AvatarStyle;
  bgColor?: string;
  imageUrl?: string | null;
  backgroundImageUrl?: string | null;
  backgroundColor?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarViewProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-lg',
  sm: 'w-9 h-9 rounded-xl',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-20 h-20 rounded-2xl',
  xl: 'w-28 h-28 rounded-2xl',
};

export function AvatarView({
  style = 'classic',
  bgColor = '#18181B',
  imageUrl,
  backgroundImageUrl,
  backgroundColor,
  alt,
  size = 'md',
  className = '',
}: AvatarViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const showImage = Boolean(imageUrl) && !imgFailed;
  const hasCustomBackdrop = Boolean(backgroundImageUrl || backgroundColor);

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 border border-black/10 dark:border-white/10 ${SIZE_CLASSES[size]} ${className}`}
      style={{
        backgroundColor: showImage ? backgroundColor : bgColor,
      }}
    >
      {showImage && backgroundImageUrl && (
        <img
          src={backgroundImageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      {showImage ? (
        <img
          src={imageUrl!}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`relative z-10 w-full h-full object-cover ${
            hasCustomBackdrop ? '' : 'bg-neutral-200 dark:bg-neutral-800'
          }`}
        />
      ) : (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-label={alt}>
          {/* Subtle grid backdrop */}
          <rect width="64" height="64" fill={bgColor} />
          <circle cx="32" cy="58" r="24" fill="rgba(255,255,255,0.12)" />

          {/* Blocky torso */}
          <rect
            x="18"
            y="39"
            width="28"
            height="22"
            rx="5"
            fill={
              style === 'knight'
                ? '#64748B'
                : style === 'builder'
                  ? '#F59E0B'
                  : style === 'astronaut'
                    ? '#F8FAFC'
                    : style === 'neon'
                      ? '#38BDF8'
                      : '#27272A'
            }
          />

          {/* Blocky head */}
          <rect
            x="20"
            y="14"
            width="24"
            height="23"
            rx="6"
            fill={style === 'astronaut' ? '#E2E8F0' : '#FCD34D'}
          />

          {/* Style accessories */}
          {style === 'visor' && (
            <rect x="22" y="20" width="20" height="7" rx="3" fill="#111827" />
          )}

          {style === 'astronaut' && (
            <>
              <rect x="18" y="12" width="28" height="26" rx="8" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
              <rect x="23" y="18" width="18" height="11" rx="4" fill="#0F172A" />
              <path d="M26 21H31" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
            </>
          )}

          {style === 'builder' && (
            <>
              <path d="M18 17C18 11 46 11 46 17H18Z" fill="#F97316" />
              <rect x="16" y="16" width="32" height="4" rx="2" fill="#EA580C" />
            </>
          )}

          {style === 'knight' && (
            <>
              <path d="M19 20C19 11 45 11 45 20V25H19V20Z" fill="#475569" />
              <rect x="24" y="21" width="16" height="4" rx="1" fill="#0F172A" />
            </>
          )}

          {style === 'neon' && (
            <>
              <rect x="20" y="14" width="24" height="5" rx="2" fill="#1E293B" />
              <rect x="22" y="21" width="8" height="4" rx="1.5" fill="#0F172A" />
              <rect x="34" y="21" width="8" height="4" rx="1.5" fill="#0F172A" />
            </>
          )}

          {/* Classic / Builder eyes & smile */}
          {(style === 'classic' || style === 'builder') && (
            <>
              <circle cx="27" cy="24" r="2" fill="#18181B" />
              <circle cx="37" cy="24" r="2" fill="#18181B" />
              <path
                d="M27 30C29 32.5 35 32.5 37 30"
                stroke="#18181B"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          )}

          {style === 'visor' && (
            <path d="M27 31H37" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
          )}

          {style === 'neon' && (
            <path
              d="M28 30C30 32 34 32 36 30"
              stroke="#18181B"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>
      )}
    </div>
  );
}
