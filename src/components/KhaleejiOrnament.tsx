import React from 'react';

interface BahrainRoyalCrestProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const CREST_SIZES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-5 h-5',
  sm: 'w-7 h-7',
  md: 'w-9 h-9',
  lg: 'w-12 h-12'
};

/**
 * Bespoke Royal Bahraini Emblem SVG.
 * Unites the 5-triangle serrated white hoist and crimson field of the Kingdom of Bahrain
 * framed inside a brushed pearl-gold architectural arch & Gulf geometric bezel.
 */
export const BahrainRoyalCrest: React.FC<BahrainRoyalCrestProps> = ({
  size = 'md',
  className = ''
}) => {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${CREST_SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-xs"
      >
        {/* Outer Pearl-Gold Architectural Octagon Frame */}
        <rect
          x="2"
          y="2"
          width="40"
          height="40"
          rx="10"
          fill="#0B1D3A"
          stroke="#D4AF37"
          strokeWidth="1.75"
        />
        <rect
          x="4.5"
          y="4.5"
          width="35"
          height="35"
          rx="8"
          stroke="#E6C567"
          strokeOpacity="0.4"
          strokeWidth="0.75"
        />

        {/* Kingdom of Bahrain Flag Shield inside bezel */}
        <clipPath id="bh-crest-clip">
          <rect x="7" y="9" width="30" height="26" rx="5" />
        </clipPath>
        <g clipPath="url(#bh-crest-clip)">
          <rect x="7" y="9" width="30" height="26" fill="#C8102E" />
          <path
            d="M7 9 H16 L20.5 11.6 L16 14.2 L20.5 16.8 L16 19.4 L20.5 22 L16 24.6 L20.5 27.2 L16 29.8 L20.5 32.4 L16 35 H7 Z"
            fill="#FAF7F0"
          />
        </g>

        {/* Gold Crown Pearl Accent at Crest Apex */}
        <circle cx="22" cy="5.5" r="2" fill="#E6C567" />
      </svg>
    </span>
  );
};

interface KhaleejiDividerProps {
  className?: string;
  align?: 'center' | 'start';
}

/**
 * Architectural Arab-Gulf Geometric Rosette & Hairline Divider.
 * Inspired by traditional Bahraini carved gypsum (Naqsh) and pearl geometry.
 */
export const KhaleejiDivider: React.FC<KhaleejiDividerProps> = ({
  className = '',
  align = 'center'
}) => {
  return (
    <div
      className={`flex items-center gap-3 ${
        align === 'center' ? 'justify-center mx-auto max-w-xs' : 'justify-start max-w-xs'
      } ${className}`}
      aria-hidden="true"
    >
      {align === 'center' && (
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C59B27]/55 to-[#C59B27]" />
      )}
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-5 h-5 shrink-0 text-[#C59B27] dark:text-[#E6C567]"
      >
        {/* 8-Point Gulf Star (Rub el Hizb) */}
        <rect
          x="6.5"
          y="6.5"
          width="15"
          height="15"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <rect
          x="6.5"
          y="6.5"
          width="15"
          height="15"
          transform="rotate(45 14 14)"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <circle cx="14" cy="14" r="2.2" fill="#C8102E" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C59B27]/55 to-[#C59B27]" />
    </div>
  );
};

interface SectionKickerProps {
  label: string;
  icon?: React.ReactNode;
  align?: 'center' | 'start';
  className?: string;
}

/**
 * Refined unboxed Khaleeji Editorial Kicker (replaces dated rounded-full pill sandwiches).
 */
export const SectionKicker: React.FC<SectionKickerProps> = ({
  label,
  icon,
  align = 'center',
  className = ''
}) => {
  return (
    <div
      className={`inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold tracking-[0.1em] uppercase text-[#9E7B16] dark:text-[#E6C567] ${
        align === 'center' ? 'justify-center' : 'justify-start'
      } ${className}`}
    >
      <span className="w-6 h-px bg-[#C59B27] dark:bg-[#E6C567]" aria-hidden="true" />
      {icon && <span className="text-[#C8102E] dark:text-[#FF8A9D] shrink-0">{icon}</span>}
      <span>{label}</span>
      <span className="w-6 h-px bg-[#C59B27] dark:bg-[#E6C567]" aria-hidden="true" />
    </div>
  );
};
