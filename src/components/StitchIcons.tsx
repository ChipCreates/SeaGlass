import { GEM_THEME_SPRITES } from '../gem/sprites';
import type { BoosterKind, GoalKind, PieceTheme } from '../gem/types';

interface IconProps {
  className?: string;
}

const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

function SpriteImg({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  return (
    <img
      src={`${base}sprites/${src}`}
      alt={alt}
      draggable={false}
      className={`${className} object-contain select-none`}
    />
  );
}

export function StarfishIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="pieces/2x/ruby_coral_starfish.png" alt="Starfish" className={className} />;
}

export function ScallopIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="pieces/2x/topaz_amber_scallop.png" alt="Scallop" className={className} />;
}

export function JellyfishIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="pieces/2x/amethyst_jellyfish_bell.png" alt="Jellyfish" className={className} />;
}

export function SeaGlassIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="pieces/2x/sapphire_sea_glass_drop.png" alt="Sea Glass" className={className} />;
}

export function SandDollarIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="pieces/2x/emerald_sand_dollar.png" alt="Sand Dollar" className={className} />;
}

export function FrostedTileIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="powerups/2x/frosted_glass_plate.png" alt="Frosted Plate" className={className} />;
}

export function CrateIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="powerups/2x/crate_sturdy_2hp.png" alt="Wooden Crate" className={className} />;
}

export function LanternDropIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="powerups/2x/harbor_lantern.png" alt="Harbor Lantern" className={className} />;
}

export function TreasureDropIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="powerups/2x/treasure_chest.png" alt="Treasure Chest" className={className} />;
}

export function OarIcon({ className = 'w-8 h-8' }: IconProps) {
  return <SpriteImg src="powerups/2x/driftwood_oar.png" alt="Driftwood Oar" className={className} />;
}

export function WaveDartIcon({ className = 'w-8 h-8' }: IconProps) {
  return <SpriteImg src="powerups/2x/wave_dart_row.png" alt="Wave Dart" className={className} />;
}

export function PearlBombIcon({ className = 'w-8 h-8' }: IconProps) {
  return <SpriteImg src="powerups/2x/pearl_bomb.png" alt="Pearl Bomb" className={className} />;
}

export function TideWhirlIcon({ className = 'w-8 h-8' }: IconProps) {
  return <SpriteImg src="powerups/2x/tide_whirl.png" alt="Tide Whirl" className={className} />;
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

export function BottleDropIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="powerups/2x/message_bottle.png" alt="Message in a Bottle" className={className} />;
}

export function BarnacleLockIcon({ className = 'w-6 h-6' }: IconProps) {
  return <SpriteImg src="powerups/2x/barnacle_lock.png" alt="Barnacle Lock" className={className} />;
}

export function SpyglassIcon({ className = 'w-8 h-8' }: IconProps) {
  return <SpriteImg src="powerups/2x/brass_spyglass.png" alt="Brass Spyglass" className={className} />;
}

export function BoosterIcon({ kind, className = 'w-8 h-8' }: { kind: BoosterKind; className?: string }) {
  if (kind === 'oar') return <OarIcon className={className} />;
  if (kind === 'wave') return <WaveDartIcon className={className} />;
  if (kind === 'pearl') return <PearlBombIcon className={className} />;
  if (kind === 'spyglass') return <SpyglassIcon className={className} />;
  return <TideWhirlIcon className={className} />;
}

export function GoalPieceIcon({
  kind,
  theme = 'core',
  className = 'w-6 h-6',
}: {
  kind: GoalKind;
  theme?: PieceTheme;
  className?: string;
}) {
  const themed = GEM_THEME_SPRITES[theme] ?? GEM_THEME_SPRITES.core;
  switch (kind) {
    case 'ruby':
      return <SpriteImg src={`pieces/2x/${themed.ruby}.png`} alt="Ruby piece" className={className} />;
    case 'topaz':
      return <SpriteImg src={`pieces/2x/${themed.topaz}.png`} alt="Topaz piece" className={className} />;
    case 'amethyst':
      return <SpriteImg src={`pieces/2x/${themed.amethyst}.png`} alt="Amethyst piece" className={className} />;
    case 'sapphire':
      return <SpriteImg src={`pieces/2x/${themed.sapphire}.png`} alt="Sapphire piece" className={className} />;
    case 'emerald':
      return <SpriteImg src={`pieces/2x/${themed.emerald}.png`} alt="Emerald piece" className={className} />;
    case 'plate':
      return <FrostedTileIcon className={className} />;
    case 'crate':
      return <CrateIcon className={className} />;
    case 'barnacle':
      return <BarnacleLockIcon className={className} />;
    case 'lantern':
      return <LanternDropIcon className={className} />;
    case 'treasure':
      return <TreasureDropIcon className={className} />;
    case 'bottle':
      return <BottleDropIcon className={className} />;
  }
}
