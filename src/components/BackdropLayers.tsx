import { LOCATION_BACKDROPS, LOCATION_LANDSCAPE_BACKDROPS } from '../game/assets';
import type { LocationId } from '../gem/types';

interface BackdropLayersProps {
  location: LocationId;
  alt: string;
  isDark?: boolean;
  scrim?: 'light' | 'map' | 'game';
}

export function BackdropLayers({
  location,
  alt,
  isDark = false,
  scrim = 'light',
}: BackdropLayersProps) {
  const portraitSrc = LOCATION_BACKDROPS[location];
  const landscapeSrc = LOCATION_LANDSCAPE_BACKDROPS[location];

  const scrimClass = isDark
    ? scrim === 'game'
      ? 'bg-gradient-to-b from-[#0E1E26]/42 via-[#0E1E26]/20 to-[#0E1E26]/46'
      : 'bg-gradient-to-b from-[#0E1E26]/46 via-[#0E1E26]/18 to-[#0E1E26]/52'
    : scrim === 'map'
      ? 'bg-gradient-to-b from-[#F7FAF6]/30 via-[#F7FAF6]/6 to-[#F7FAF6]/28'
      : 'bg-gradient-to-b from-[#F7FAF6]/32 via-[#F7FAF6]/14 to-[#F7FAF6]/30';

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <img
        src={portraitSrc}
        alt={alt}
        className="h-full w-full object-cover opacity-92 saturate-[1.06] md:hidden"
      />
      <img
        src={landscapeSrc}
        alt={alt}
        className="hidden h-full w-full object-cover opacity-94 saturate-[1.06] md:block"
      />
      <div className={`absolute inset-0 ${scrimClass}`} />
    </div>
  );
}
