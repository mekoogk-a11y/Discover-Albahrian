import React from 'react';

interface BahrainFlagAiIconProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-11 h-11'
};

/**
 * Custom Kingdom of Bahrain Flag + Smart AI Emblem SVG.
 * Combines the iconic 5-triangle white serrated hoist and official Bahraini Red (#C8102E)
 * with an understated geometric AI node motif.
 */
export const BahrainFlagAiIcon: React.FC<BahrainFlagAiIconProps> = ({
  size = 'md',
  animated = true,
  className = ''
}) => {
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${
        animated ? 'animate-bahrain-ai-float' : ''
      } ${className}`}
      aria-hidden="true"
    >
      {animated && (
        <span className="absolute inset-0 rounded-xl bg-white/30 blur-[3px] animate-bahrain-ai-halo pointer-events-none" />
      )}
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-full rounded-xl shadow-sm ring-1 ring-white/80 overflow-hidden"
      >
        {/* Official Bahraini Red background */}
        <rect x="0" y="0" width="40" height="40" rx="9" fill="#C8102E" />

        {/* Crisp White 5-point serrated Bahrain flag hoist */}
        <path
          d="M0 0 H12 L17.5 4 L12 8 L17.5 12 L12 16 L17.5 20 L12 24 L17.5 28 L12 32 L17.5 36 L12 40 H0 Z"
          fill="#FFFFFF"
        />

        {/* Subtle geometric AI circuit node + neural diamond on the red field */}
        <path
          d="M27.5 11.5 L29.6 17.2 L35.2 19.3 L29.6 21.4 L27.5 27.1 L25.4 21.4 L19.8 19.3 L25.4 17.2 Z"
          fill="#FFFFFF"
          fillOpacity="0.96"
        />
        <circle cx="33.5" cy="11.5" r="1.7" fill="#FFFFFF" fillOpacity="0.9" />
        <circle cx="22.5" cy="28.5" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
        <path
          d="M31 14 L32.4 12.6 M24.2 26.8 L25.6 24.4"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />
      </svg>
    </span>
  );
};
