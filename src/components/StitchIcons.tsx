import type { BoosterKind, GoalKind } from '../gem/types';

interface IconProps {
  className?: string;
}

export function StarfishIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M16 3 L19.8 11.2 L28.8 12 L21.8 18 L24 27.2 L16 22.4 L8 27.2 L10.2 18 L3.2 12 L12.2 11.2 Z"
        fill="#D9383A"
        stroke="#181C1A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M16 6.8 L18.2 11.4 L13.8 11.4 Z" fill="#FF897D" opacity="0.72" />
      <circle cx="13.8" cy="15.4" r="1.35" fill="#181C1A" />
      <circle cx="18.2" cy="15.4" r="1.35" fill="#181C1A" />
      <path d="M14.2 18.2 Q16 19.6 17.8 18.2" fill="none" stroke="#181C1A" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function ScallopIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M5 17 C5 9.5, 10.5 5.5, 16 5.5 C21.5 5.5, 27 9.5, 27 17 C27 21, 23 23.5, 20 24.5 L19.5 27.5 L12.5 27.5 L12 24.5 C9 23.5, 5 21, 5 17 Z"
        fill="#FDBA45"
        stroke="#181C1A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M16 6.5 L16 24.5 M11.5 8.2 L14 24.2 M20.5 8.2 L18 24.2 M7.8 12.2 L12.5 23.2 M24.2 12.2 L19.5 23.2" stroke="#8A5804" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.5 11.5 Q16 7.8 22.5 11.5" fill="none" stroke="#FFF4CE" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

export function JellyfishIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M11 20 Q9 24.5 11 28 M16 20.5 Q15.2 24.5 16.5 28.5 M21 20 Q23 24.5 21 28"
        fill="none"
        stroke="#8B4FD9"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M6.5 17.5 C6.5 10, 10.5 5.5, 16 5.5 C21.5 5.5, 25.5 10, 25.5 17.5 C25.5 19.6, 22.5 20.5, 16 20.5 C9.5 20.5, 6.5 19.6, 6.5 17.5 Z"
        fill="#8B4FD9"
        stroke="#181C1A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M10.5 12 C11.5 9.2, 14 7.8, 16.5 7.8" fill="none" stroke="#E8D8FF" strokeWidth="2" strokeLinecap="round" />
      <circle cx="13.5" cy="15.2" r="1.3" fill="#181C1A" />
      <circle cx="18.5" cy="15.2" r="1.3" fill="#181C1A" />
    </svg>
  );
}

export function SeaGlassIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M16 4 C20 10, 26 15, 25.5 20.8 C25 26, 20.5 28, 16 28 C11.5 28, 7 26, 6.5 20.8 C6 15, 12 10, 16 4 Z"
        fill="#2474D6"
        stroke="#181C1A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M12.5 17 C12 14, 14 11, 16 9" fill="none" stroke="#8CE0E8" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="19.5" cy="21" r="1.6" fill="#B6EEFF" opacity="0.85" />
    </svg>
  );
}

export function SandDollarIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="11.5" fill="#22A05B" stroke="#181C1A" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="8.4" fill="#32BD73" opacity="0.55" />
      <path
        d="M16 8.6 L17.3 13.6 L22.5 13.6 L18.4 16.8 L20 22 L16 18.8 L12 22 L13.6 16.8 L9.5 13.6 L14.7 13.6 Z"
        fill="#BBFFE3"
        stroke="#0F5A32"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FrostedTileIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <div className={`${className} flex items-center justify-center rounded-[6px] border-2 border-[#181C1A] bg-[#8CE0E8]/60 p-[2px]`}>
      <svg className="h-full w-full" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 14 C7 8, 13 4, 19 6 C21 12, 16 19, 9 19 C5 19, 4 17, 5 14 Z"
          fill="#8CE0E8"
          stroke="#181C1A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M8 12 C9 9, 12 8, 14 8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export function CrateIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="4" width="24" height="24" rx="4" fill="#B67C46" stroke="#181C1A" strokeWidth="2.4" />
      <rect x="8" y="8" width="16" height="16" rx="2" fill="#9A6434" stroke="#5A3617" strokeWidth="1.6" />
      <path d="M8.5 8.5 L23.5 23.5 M23.5 8.5 L8.5 23.5" stroke="#D5A068" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M8.5 8.5 L23.5 23.5" stroke="#5A3617" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function LanternDropIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M11.5 9.5 C11.5 5.5, 20.5 5.5, 20.5 9.5" fill="none" stroke="#181C1A" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="9" y="9" width="14" height="3.5" rx="1.6" fill="#475563" stroke="#181C1A" strokeWidth="1.8" />
      <rect x="10" y="12" width="12" height="12.5" rx="3" fill="#FDBA45" stroke="#181C1A" strokeWidth="2" />
      <rect x="12.5" y="14.2" width="3" height="7" rx="1.2" fill="#FFF7D6" opacity="0.88" />
      <rect x="8.5" y="24" width="15" height="3.6" rx="1.6" fill="#475563" stroke="#181C1A" strokeWidth="1.8" />
    </svg>
  );
}

export function TreasureDropIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="12" width="24" height="15" rx="3" fill="#8B5E34" stroke="#181C1A" strokeWidth="2.2" />
      <path d="M4 14 C4 8.5, 8 7, 16 7 C24 7, 28 8.5, 28 14 Z" fill="#C4925A" stroke="#181C1A" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="4" y="14" width="24" height="3.2" fill="#FDBA45" stroke="#181C1A" strokeWidth="1.6" />
      <rect x="13" y="13.2" width="6" height="6.2" rx="1.4" fill="#FDBA45" stroke="#181C1A" strokeWidth="1.8" />
      <circle cx="16" cy="16.2" r="1.1" fill="#181C1A" />
    </svg>
  );
}

export function OarIcon({ className = 'w-8 h-8' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M23 4 L27 8 L17 18 L13 14 Z" fill="#C4925A" stroke="#181C1A" strokeWidth="2.2" strokeLinejoin="round" />
      <path
        d="M14 15 L6 22.5 C4 24.5 4.2 27.2 6 28.2 C7.8 29.2 10 28.5 11.5 26.8 L17 18 Z"
        fill="#FDBA45"
        stroke="#181C1A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M8.5 24.5 L12.5 20.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function WaveDartIcon({ className = 'w-8 h-8' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M4 16 L24 16" stroke="#2474D6" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M4 16 L24 16" stroke="#181C1A" strokeWidth="2" strokeLinecap="round" strokeDasharray="0 0" opacity="0.22" />
      <path d="M18 8 L28 16 L18 24 Z" fill="#8CE0E8" stroke="#181C1A" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M10 10 L4 16 L10 22" fill="none" stroke="#181C1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 15.2 L19 15.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function PearlBombIcon({ className = 'w-8 h-8' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 4 L17.8 8 L16 10 L14.2 8 Z" fill="#FDBA45" stroke="#181C1A" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M23.5 6.5 L21.5 10" stroke="#D9383A" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="24.5" cy="5.5" r="2.2" fill="#FDBA45" stroke="#181C1A" strokeWidth="1.4" />
      <circle cx="16" cy="18.5" r="9.8" fill="#1A2E35" stroke="#181C1A" strokeWidth="2.2" />
      <circle cx="16" cy="18.5" r="5.6" fill="#8CE0E8" stroke="#181C1A" strokeWidth="1.8" />
      <circle cx="14.2" cy="16.8" r="1.9" fill="#FFFFFF" />
    </svg>
  );
}

export function TideWhirlIcon({ className = 'w-8 h-8' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="11.5" fill="#176B53" stroke="#181C1A" strokeWidth="2.2" />
      <path
        d="M16 8 C20.8 8, 24 11.2, 24 15.5 C24 19.6, 20.6 22.5, 16.5 22.5 C12.8 22.5, 10 20, 10 16.8 C10 14, 12.2 12, 15 12 C17.2 12, 18.8 13.4, 18.8 15.4"
        fill="none"
        stroke="#8CE0E8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="15.5" cy="15.8" r="2.1" fill="#FDBA45" stroke="#181C1A" strokeWidth="1.2" />
    </svg>
  );
}

export function ComicStarIcon({
  filled = true,
  className = 'w-6 h-6',
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M16 3.5 L19.8 11.4 L28.5 12.6 L22.2 18.6 L23.8 27.3 L16 23.1 L8.2 27.3 L9.8 18.6 L3.5 12.6 L12.2 11.4 Z"
        fill={filled ? '#FDBA45' : '#E0E3E0'}
        stroke={filled ? '#7F5700' : '#89938D'}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      {filled && (
        <path d="M16 7.5 L18.2 12 L13.8 12 Z" fill="#FFF3C2" opacity="0.85" />
      )}
    </svg>
  );
}

export function BoosterIcon({ kind, className = 'w-8 h-8' }: { kind: BoosterKind; className?: string }) {
  if (kind === 'oar') return <OarIcon className={className} />;
  if (kind === 'wave') return <WaveDartIcon className={className} />;
  if (kind === 'pearl') return <PearlBombIcon className={className} />;
  return <TideWhirlIcon className={className} />;
}

export function GoalPieceIcon({ kind, className = 'w-6 h-6' }: { kind: GoalKind; className?: string }) {
  switch (kind) {
    case 'ruby':
      return <StarfishIcon className={className} />;
    case 'topaz':
      return <ScallopIcon className={className} />;
    case 'amethyst':
      return <JellyfishIcon className={className} />;
    case 'sapphire':
      return <SeaGlassIcon className={className} />;
    case 'emerald':
      return <SandDollarIcon className={className} />;
    case 'plate':
      return <FrostedTileIcon className={className} />;
    case 'crate':
      return <CrateIcon className={className} />;
    case 'lantern':
      return <LanternDropIcon className={className} />;
    case 'treasure':
      return <TreasureDropIcon className={className} />;
  }
}
