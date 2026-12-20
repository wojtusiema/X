import React from 'react';
import { AgentProfile } from '../types';

interface AgentAvatarProps {
  variant: AgentProfile['avatarVariant'];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AgentAvatar: React.FC<AgentAvatarProps> = ({
  variant,
  size = 'md',
  className = '',
}) => {
  const sizeClass =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-20 h-20' : 'w-11 h-11';

  const palette = {
    fox: { stroke: '#39ff14', fill: '#122012', accent: '#22c55e' },
    borsuk: { stroke: '#22c55e', fill: '#101c13', accent: '#86efac' },
    moth: { stroke: '#d99b26', fill: '#1f180c', accent: '#f5be4f' },
    krystyna: { stroke: '#c94a3a', fill: '#1f1110', accent: '#e57363' },
  }[variant];

  return (
    <div
      className={`${sizeClass} shrink-0 border border-[#2c3b2c] flex items-center justify-center overflow-hidden ${className}`}
      style={{ backgroundColor: palette.fill }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle CRT grid backdrop */}
        <path
          d="M16 0V64M32 0V64M48 0V64M0 16H64M0 32H64M0 48H64"
          stroke={palette.stroke}
          strokeOpacity="0.1"
          strokeWidth="1"
        />

        {variant === 'fox' && (
          <g stroke={palette.stroke} strokeWidth="2" strokeLinejoin="round">
            <path d="M16 14L26 24H38L48 14L50 38L32 52L14 38L16 14Z" fill="#0d140d" />
            <rect x="20" y="29" width="9" height="4" fill={palette.stroke} />
            <rect x="35" y="29" width="9" height="4" fill={palette.stroke} />
            <path d="M29 42L32 45L35 42" stroke={palette.accent} />
            <line x1="26" y1="24" x2="21" y2="18" strokeOpacity="0.6" />
            <line x1="38" y1="24" x2="43" y2="18" strokeOpacity="0.6" />
          </g>
        )}

        {variant === 'borsuk' && (
          <g stroke={palette.stroke} strokeWidth="2" strokeLinejoin="round">
            <path d="M18 22C18 16 24 12 32 12C40 12 46 16 46 22V38C46 46 40 52 32 52C24 52 18 46 18 38V22Z" fill="#0d140d" />
            <path d="M22 16L27 50" stroke={palette.accent} strokeWidth="2.5" strokeOpacity="0.8" />
            <path d="M42 16L37 50" stroke={palette.accent} strokeWidth="2.5" strokeOpacity="0.8" />
            <circle cx="26" cy="30" r="2.2" fill={palette.stroke} />
            <circle cx="38" cy="30" r="2.2" fill={palette.stroke} />
            <path d="M28 40H36" />
          </g>
        )}

        {variant === 'moth' && (
          <g stroke={palette.stroke} strokeWidth="2" strokeLinejoin="round">
            <path d="M32 18C26 12 10 14 8 28C16 28 24 34 32 44C40 34 48 28 56 28C54 14 38 12 32 18Z" fill="#0d140d" />
            <ellipse cx="32" cy="34" rx="5" ry="15" fill="#171208" />
            <circle cx="30" cy="24" r="1.5" fill={palette.accent} />
            <circle cx="34" cy="24" r="1.5" fill={palette.accent} />
            <path d="M30 16L25 10M34 16L39 10" stroke={palette.accent} />
            <circle cx="19" cy="23" r="3" strokeOpacity="0.65" />
            <circle cx="45" cy="23" r="3" strokeOpacity="0.65" />
          </g>
        )}

        {variant === 'krystyna' && (
          <g stroke={palette.stroke} strokeWidth="2" strokeLinejoin="round">
            <rect x="17" y="14" width="30" height="36" fill="#0d140d" />
            <circle cx="32" cy="30" r="9" stroke={palette.accent} />
            <circle cx="32" cy="30" r="3" fill={palette.stroke} />
            <path d="M17 30H23M41 30H47" />
            <path d="M23 44H41" strokeOpacity="0.7" />
            <path d="M21 20H27" strokeOpacity="0.5" />
          </g>
        )}
      </svg>
    </div>
  );
};
