import { Play, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LOCATION_BACKDROPS, STITCH_ASSETS } from '../game/assets';
import type { PlayerMetaState, ScreenId } from '../game/store';
import { GAME_LOCATIONS, GEM_LEVELS, getLocation } from '../gem/levels';
import type { LocationId } from '../gem/types';
import { BottomNav } from './BottomNav';
import { ResourceBar } from './ResourceBar';

interface HomeHubProps {
  meta: PlayerMetaState;
  activeLevelIndex: number;
  coveHasAffordable: boolean;
  onPlayLevel: (index: number) => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
}

const LOCATION_GUIDES: Record<
  LocationId,
  {
    top: { avatar: string; name: string; line: string };
    low: { avatar: string; name: string; line: string };
  }
> = {
  cove: {
    top: { avatar: STITCH_ASSETS.soraia, name: 'Soraia', line: 'Pearl Reef awaits!' },
    low: { avatar: STITCH_ASSETS.noodle, name: 'Noodle', line: 'Frosty tiles ahead!' },
  },
  lagoon: {
    top: { avatar: STITCH_ASSETS.toby, name: 'Toby', line: 'Reef glass shines!' },
    low: { avatar: STITCH_ASSETS.maren, name: 'Maren', line: 'Watch the pilings!' },
  },
  dusk: {
    top: { avatar: STITCH_ASSETS.hollis, name: 'Hollis', line: 'Lanterns lit, kid.' },
    low: { avatar: STITCH_ASSETS.gina, name: 'Gina', line: 'Slow & steady wins!' },
  },
};

export function HomeHub({
  meta,
  activeLevelIndex,
  coveHasAffordable,
  onPlayLevel,
  onNavigate,
  onOpenSettings,
}: HomeHubProps) {
  const nextLevelIdx = Math.max(0, Math.min(GEM_LEVELS.length - 1, activeLevelIndex));
  const nextLevel = GEM_LEVELS[nextLevelIdx];

  const [selectedLoc, setSelectedLoc] = useState<LocationId>(nextLevel.location);
  useEffect(() => {
    setSelectedLoc(nextLevel.location);
  }, [nextLevel.location]);

  const locDef = getLocation(selectedLoc);
  const backdrop = LOCATION_BACKDROPS[selectedLoc];
  const guides = LOCATION_GUIDES[selectedLoc];

  const locEntries = GEM_LEVELS.map((lvl, globalIdx) => ({ lvl, globalIdx })).filter(
    (e) => e.lvl.location === selectedLoc,
  );
  const progressPct = Math.min(100, Math.round((meta.chapterStars / meta.chapterStarGoal) * 100));

  const renderStars = (levelId: number) => {
    const count = meta.levelStars[levelId] ?? 0;
    if (count <= 0) return null;
    return (
      <div
        className="inline-flex items-center gap-0.5 rounded-full border border-[#BEC9C2] bg-white/95 px-1.5 py-0.5 shadow-sm"
        aria-label={`${count} of 3 stars`}
      >
        {[1, 2, 3].map((n) => (
          <Star
            key={n}
            className={`h-3.5 w-3.5 ${
              n <= count ? 'fill-[#D99B26] text-[#D99B26]' : 'fill-[#E0E3E0] text-[#BEC9C2]'
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  };

  const renderNode = (
    slot: number,
    sizeClass: string,
    isFinale = false,
  ) => {
    const entry = locEntries[slot];
    if (!entry) return null;
    const { lvl, globalIdx } = entry;
    const isCurrent = nextLevelIdx === globalIdx;
    const hasStars = (meta.levelStars[lvl.id] ?? 0) > 0;

    return (
      <button
        type="button"
        onClick={() => onPlayLevel(globalIdx)}
        aria-label={`Play Level ${lvl.id}: ${lvl.title}`}
        className={`flex items-center justify-center rounded-full border-3 border-white shadow-md transition-transform active:scale-95 ${
          isCurrent
            ? 'h-16 w-16 bg-[#00513D] text-white'
            : hasStars
              ? `${sizeClass} bg-[#FDBA45] text-[#6F4B00]`
              : isFinale
                ? `${sizeClass} bg-[#176B53] text-white hover:bg-[#00513D]`
                : `${sizeClass} bg-white text-[#181C1A] ring-2 ring-[#BEC9C2] hover:bg-[#F1F4F0]`
        }`}
      >
        <span className={`font-mono font-bold tabular-nums ${isCurrent ? 'text-[22px]' : 'text-[16px]'}`}>
          {lvl.id}
        </span>
      </button>
    );
  };

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
      {/* Location-Specific Coastal Scenery Backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={backdrop}
          alt={`${locDef.name} scenery`}
          className={`h-full w-full object-cover transition-opacity duration-500 ${
            locDef.isDarkBackdrop ? 'opacity-92 saturate-[1.08]' : 'opacity-92 saturate-[1.06]'
          }`}
        />
        <div
          className={`absolute inset-0 ${
            locDef.isDarkBackdrop
              ? 'bg-gradient-to-b from-[#0E1E26]/48 via-[#0E1E26]/18 to-[#0E1E26]/55'
              : 'bg-gradient-to-b from-[#F7FAF6]/34 via-[#F7FAF6]/6 to-[#F7FAF6]/32'
          }`}
        />
      </div>

      {/* Top Resource Bar + Chapter Card + Location Switcher */}
      <header className="relative z-10 flex flex-col gap-2 px-3 pt-4 pb-1">
        <ResourceBar
          lives={meta.lives}
          coins={meta.coins}
          stars={meta.stars}
          onOpenSettings={onOpenSettings}
          onTapCoins={() => onNavigate('shop')}
          onTapStars={() => onNavigate('cove')}
          onTapAvatar={() => onNavigate('crew')}
        />

        <article className="flex flex-col gap-2 rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 px-3 py-2 shadow-sm">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={STITCH_ASSETS.treasureChest}
                alt={`${locDef.name} Treasure Chest`}
                className="h-10 w-10 shrink-0 rounded-[8px] border border-[#BEC9C2] object-cover"
              />
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <h1 className="truncate font-display text-[17px] leading-tight font-bold text-[#181C1A]">
                    {locDef.name}
                  </h1>
                  <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#FDBA45] px-2 py-0.5 font-body text-[10px] leading-none font-bold text-[#6F4B00]">
                    Ch. {locDef.chapter}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#E0E3E0]">
                    <div
                      className="h-full rounded-full bg-[#00513D] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#3F4944] tabular-nums">
                    {meta.chapterStars}/{meta.chapterStarGoal}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('cove')}
              className="shrink-0 rounded-full bg-[#DAE5DE] px-2.5 py-1 font-body text-[11px] leading-none font-bold text-[#3F4944] transition-colors hover:bg-[#CBD9D0] active:translate-y-px"
            >
              Tasks
            </button>
          </div>

          {/* 3-Location Chapter Tabs */}
          <div
            role="tablist"
            aria-label="Coastal locations"
            className="grid grid-cols-3 gap-1 rounded-[10px] bg-[#EBEFEB] p-0.5"
          >
            {GAME_LOCATIONS.map((loc) => {
              const active = loc.id === selectedLoc;
              return (
                <button
                  key={loc.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedLoc(loc.id)}
                  className={`rounded-[8px] px-2 py-1 font-body text-[11px] leading-none font-bold transition-colors ${
                    active
                      ? 'bg-[#00513D] text-white shadow-xs'
                      : 'text-[#3F4944] hover:bg-[#DAE5DE]'
                  }`}
                >
                  Ch.{loc.chapter} · {loc.shortName}
                </button>
              );
            })}
          </div>
        </article>
      </header>

      {/* Vertical Winding Level-Map Trail for Selected Location */}
      <main className="relative z-10 flex flex-1 flex-col justify-center px-3 py-1">
        <div className="relative mx-auto flex w-full max-w-[320px] flex-col gap-6 py-2">
          {/* Dashed Trail Connector */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 320 400"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M 102 68 C 200 105, 250 135, 215 178 C 175 225, 92 225, 86 270 C 80 315, 165 325, 168 360"
              stroke="#FFFFFF"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="12 12"
              opacity="0.88"
            />
            <path
              d="M 102 68 C 200 105, 250 135, 215 178 C 175 225, 92 225, 86 270 C 80 315, 165 325, 168 360"
              stroke="#00513D"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="12 12"
            />
          </svg>

          {/* Slot 3 (Location Finale) */}
          {locEntries[3] && (
            <div className="relative flex items-center justify-start pl-3">
              <div className="flex items-center gap-2.5">
                <div className="relative flex flex-col items-center gap-1">
                  {renderStars(locEntries[3].lvl.id)}
                  {renderNode(3, 'h-13 w-13', true)}
                  <span className="absolute -top-1.5 -right-2 rounded-full border border-white bg-[#FDBA45] px-1.5 py-0.5 font-body text-[10px] leading-none font-bold text-[#6F4B00] shadow-sm">
                    Hard
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-[14px] border-2 border-[#00513D] bg-white/95 px-2.5 py-1.5 shadow-sm">
                  <img
                    src={guides.top.avatar}
                    alt={guides.top.name}
                    className="h-9 w-9 shrink-0 rounded-full border border-[#BEC9C2] object-cover"
                  />
                  <div className="flex flex-col">
                    <span className="font-body text-[11px] leading-tight font-bold text-[#00513D]">
                      {guides.top.name}
                    </span>
                    <span className="font-body text-[12px] leading-tight font-medium text-[#181C1A]">
                      {guides.top.line}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Slot 2 */}
          {locEntries[2] && (
            <div className="relative flex items-center justify-end pr-6">
              <div className="flex flex-col items-center gap-1">
                {renderStars(locEntries[2].lvl.id)}
                {renderNode(2, 'h-12 w-12')}
                <span className="rounded-full bg-white/92 px-2 py-0.5 font-body text-[11px] font-bold text-[#3F4944] shadow-xs">
                  {locEntries[2].lvl.title}
                </span>
              </div>
            </div>
          )}

          {/* Slot 1 */}
          {locEntries[1] && (
            <div className="relative flex items-center justify-start pl-4">
              <div className="flex items-center gap-2.5">
                <div className="flex flex-col items-center gap-1">
                  {renderStars(locEntries[1].lvl.id)}
                  {renderNode(1, 'h-12 w-12')}
                </div>

                <div className="flex items-center gap-2 rounded-[14px] border border-[#BEC9C2] bg-white/95 px-2.5 py-1.5 shadow-sm">
                  <img
                    src={guides.low.avatar}
                    alt={guides.low.name}
                    className="h-9 w-9 shrink-0 rounded-full border border-[#BEC9C2] object-cover"
                  />
                  <div className="flex flex-col">
                    <span className="font-body text-[11px] leading-tight font-bold text-[#00513D]">
                      {guides.low.name}
                    </span>
                    <span className="font-body text-[12px] leading-tight font-medium text-[#181C1A]">
                      {guides.low.line}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Slot 0 */}
          {locEntries[0] && (
            <div className="relative flex items-center justify-center pl-6">
              <div className="flex flex-col items-center gap-1">
                {renderStars(locEntries[0].lvl.id)}
                {renderNode(0, 'h-12 w-12')}
                <span className="rounded-full bg-white/92 px-2 py-0.5 font-body text-[11px] font-bold text-[#3F4944] shadow-xs">
                  {locEntries[0].lvl.title}
                </span>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Primary Play CTA + Bottom Nav */}
      <footer className="relative z-10 flex flex-col gap-2.5 px-3 pt-1 pb-4">
        <button
          type="button"
          onClick={() => onPlayLevel(locEntries[0]?.globalIdx !== undefined && nextLevel.location !== selectedLoc ? locEntries[0].globalIdx : nextLevelIdx)}
          className="stitch-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#176B53] bg-[#00513D] px-6 py-3.5 font-display text-[19px] leading-tight font-bold text-white transition-colors hover:bg-[#176B53]"
        >
          <Play className="h-5 w-5 fill-current" aria-hidden="true" />
          <span>
            {nextLevel.location === selectedLoc
              ? `Play Level ${nextLevel.id}`
              : `Enter ${locDef.name}`}
          </span>
        </button>

        <BottomNav active="map" coveHasAffordable={coveHasAffordable} onSelect={onNavigate} />
      </footer>
    </div>
  );
}
