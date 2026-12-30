import { Play, Star, Waves } from 'lucide-react';
import { useEffect, useState } from 'react';
import { STITCH_ASSETS } from '../game/assets';
import type { PlayerMetaState, ScreenId } from '../game/store';
import { getDailyTideNumber, todayDateKey } from '../gem/daily';
import { GAME_LOCATIONS, GEM_LEVELS, getLocation } from '../gem/levels';
import type { LocationId } from '../gem/types';
import { BackdropLayers } from './BackdropLayers';
import { BottomNav } from './BottomNav';
import { ResourceBar } from './ResourceBar';

interface HomeHubProps {
  meta: PlayerMetaState;
  activeLevelIndex: number;
  coveHasAffordable: boolean;
  onPlayLevel: (index: number) => void;
  onPlayDaily: () => void;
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

const DESKTOP_MAP_PATHS: Record<
  LocationId,
  Array<{ x: number; y: number; side: 'left' | 'right' }>
> = {
  // Matches the winding coastal roads & village in cove_map_land.webp
  cove: [
    { x: 24, y: 72, side: 'right' },
    { x: 42, y: 78, side: 'right' },
    { x: 56, y: 63, side: 'right' },
    { x: 48, y: 34, side: 'right' },
  ],
  // Follows the golden dirt road, timber bridge & lighthouse in lighthouse_lagoon_land.webp
  lagoon: [
    { x: 55, y: 84, side: 'left' },
    { x: 57, y: 61, side: 'left' },
    { x: 63, y: 42, side: 'left' },
    { x: 72, y: 24, side: 'left' },
  ],
  // Follows the lantern-lit boardwalk up to the sea-arch fortress in lantern_dusk_map_land.webp
  dusk: [
    { x: 56, y: 84, side: 'left' },
    { x: 55, y: 63, side: 'left' },
    { x: 61, y: 42, side: 'left' },
    { x: 70, y: 20, side: 'left' },
  ],
};

export function HomeHub({
  meta,
  activeLevelIndex,
  coveHasAffordable,
  onPlayLevel,
  onPlayDaily,
  onNavigate,
  onOpenSettings,
}: HomeHubProps) {
  const todayKey = todayDateKey();
  const dailyNumber = getDailyTideNumber(todayKey);
  const dailyDone = meta.dailyCompletedDate === todayKey;
  const nextLevelIdx = Math.max(0, Math.min(GEM_LEVELS.length - 1, activeLevelIndex));
  const nextLevel = GEM_LEVELS[nextLevelIdx];

  const [selectedLoc, setSelectedLoc] = useState<LocationId>(nextLevel.location);
  useEffect(() => {
    setSelectedLoc(nextLevel.location);
  }, [nextLevel.location]);

  const locDef = getLocation(selectedLoc);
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

  const renderNode = (slot: number, sizeClass: string, isFinale = false) => {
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
        className={`flex items-center justify-center rounded-full border-3 border-white shadow-md transition-transform hover:scale-105 active:scale-95 ${
          isCurrent
            ? 'h-16 w-16 bg-[#00513D] text-white lg:h-20 lg:w-20'
            : hasStars
              ? `${sizeClass} bg-[#FDBA45] text-[#6F4B00]`
              : isFinale
                ? `${sizeClass} bg-[#176B53] text-white hover:bg-[#00513D]`
                : `${sizeClass} bg-white text-[#181C1A] ring-2 ring-[#BEC9C2] hover:bg-[#F1F4F0]`
        }`}
      >
        <span
          className={`font-mono font-bold tabular-nums ${
            isCurrent ? 'text-[22px] lg:text-[26px]' : 'text-[16px] lg:text-[20px]'
          }`}
        >
          {lvl.id}
        </span>
      </button>
    );
  };

  const ctaTargetIdx =
    locEntries[0]?.globalIdx !== undefined && nextLevel.location !== selectedLoc
      ? locEntries[0].globalIdx
      : nextLevelIdx;

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
      <BackdropLayers
        location={selectedLoc}
        alt={`${locDef.name} scenery`}
        isDark={locDef.isDarkBackdrop}
        scrim="map"
      />

      {/* Top Resource Bar + Chapter Card + Location Switcher */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-2 px-3 pt-4 pb-1 md:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="lg:order-2 lg:min-w-[340px]">
          <ResourceBar
            coins={meta.coins}
            stars={meta.stars}
            onOpenSettings={onOpenSettings}
            onTapCoins={() => onNavigate('shop')}
            onTapStars={() => onNavigate('cove')}
            onTapAvatar={() => onNavigate('crew')}
          />
        </div>

        <article className="flex flex-col gap-2 rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 px-3 py-2 shadow-sm lg:order-1 lg:min-w-[460px] lg:flex-row lg:items-center lg:gap-4">
          <div className="flex items-center justify-between gap-2.5 lg:flex-1">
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
              className="shrink-0 rounded-full bg-[#DAE5DE] px-2.5 py-1 font-body text-[11px] leading-none font-bold text-[#3F4944] transition-colors hover:bg-[#CBD9D0] active:translate-y-px lg:hidden"
            >
              Tasks
            </button>
          </div>

          {/* 3-Location Chapter Tabs */}
          <div
            role="tablist"
            aria-label="Coastal locations"
            className="grid grid-cols-3 gap-1 rounded-[10px] bg-[#EBEFEB] p-0.5 lg:w-[230px] lg:shrink-0"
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

      {/* Winding Level-Map Trail — Vertical on Mobile Portrait, Horizontal Across Map on Desktop */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-3 py-1 md:px-6 lg:max-w-none lg:px-0">
        {/* Mobile Portrait Vertical Trail */}
        <div className="relative mx-auto flex w-full max-w-[320px] flex-col gap-6 py-2 lg:hidden">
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

        {/* Desktop / Landscape Map-Matched Trail Following Each Chapter's Actual Roads */}
        <div className="relative hidden h-full min-h-[420px] w-full flex-1 lg:block">
          {(() => {
            const pts = DESKTOP_MAP_PATHS[selectedLoc];
            const d = pts
              .map((p, i) => {
                if (i === 0) return `M ${p.x * 10} ${p.y * 10}`;
                const prev = pts[i - 1];
                const cx = (prev.x + p.x) * 5;
                const cy = (prev.y + p.y) * 5;
                return `Q ${cx} ${prev.y * 10} ${cx} ${cy} T ${p.x * 10} ${p.y * 10}`;
              })
              .join(' ');
            return (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d={d}
                  stroke="#FFFFFF"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray="18 18"
                  opacity="0.88"
                />
                <path
                  d={d}
                  stroke="#00513D"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="18 18"
                />
              </svg>
            );
          })()}

          {locEntries.map((entry, idx) => {
            const pt = DESKTOP_MAP_PATHS[selectedLoc][idx] ?? { x: 50, y: 50, side: 'right' as const };
            const guide = idx === 1 ? guides.low : idx === 3 ? guides.top : null;
            return (
              <div
                key={entry.lvl.id}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
              >
                {guide && (
                  <div
                    className={`absolute top-1/2 hidden -translate-y-1/2 items-center gap-2 rounded-[14px] border-2 border-[#00513D] bg-white/96 px-2.5 py-1.5 shadow-md xl:flex ${
                      pt.side === 'left' ? 'right-full mr-4' : 'left-full ml-4'
                    }`}
                  >
                    <img
                      src={guide.avatar}
                      alt={guide.name}
                      className="h-9 w-9 shrink-0 rounded-full border border-[#BEC9C2] object-cover"
                    />
                    <div className="flex flex-col">
                      <span className="font-body text-[11px] leading-tight font-bold text-[#00513D]">
                        {guide.name}
                      </span>
                      <span className="whitespace-nowrap font-body text-[12px] leading-tight font-medium text-[#181C1A]">
                        {guide.line}
                      </span>
                    </div>
                  </div>
                )}
                {renderStars(entry.lvl.id)}
                <div className="relative">
                  {renderNode(idx, 'h-14 w-14', idx === 3)}
                  {idx === 3 && (
                    <span className="absolute -top-2 -right-3 rounded-full border border-white bg-[#FDBA45] px-2 py-0.5 font-body text-[10px] leading-none font-bold text-[#6F4B00] shadow-sm">
                      Hard
                    </span>
                  )}
                </div>
                <span className="whitespace-nowrap rounded-full border border-[#BEC9C2] bg-white/94 px-2.5 py-0.5 font-body text-[11.5px] font-bold text-[#181C1A] shadow-sm">
                  {entry.lvl.title}
                </span>
              </div>
            );
          })}
        </div>
      </main>

      {/* Primary Play CTA + Daily Tide + Bottom Nav */}
      <footer className="relative z-10 mx-auto flex w-full max-w-md flex-col gap-2 px-3 pt-1 pb-4 lg:max-w-4xl lg:flex-row lg:items-center lg:gap-3">
        <div className="flex items-center gap-2 lg:shrink-0">
          <button
            type="button"
            onClick={() => onPlayLevel(ctaTargetIdx)}
            className="stitch-btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#176B53] bg-[#00513D] px-5 py-3 font-display text-[18px] leading-tight font-bold text-white transition-colors hover:bg-[#176B53] lg:flex-none lg:px-6"
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            <span>
              {nextLevel.location === selectedLoc
                ? `Play Lv ${nextLevel.id}`
                : `Enter ${locDef.shortName}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onPlayDaily}
            className={`stitch-btn-surface inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border-2 px-3.5 py-3 font-display text-[14px] leading-tight font-bold transition-colors ${
              dailyDone
                ? 'border-[#22A05B] bg-[#E8F7EE] text-[#0B542E]'
                : 'border-[#2474D6] bg-white/95 text-[#103A76] hover:bg-[#EEF6FF]'
            }`}
            title={`Total Daily Tides played: ${meta.dailyTidesPlayed}`}
          >
            <Waves className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
            <span>Daily #{dailyNumber}</span>
          </button>
        </div>

        <div className="w-full lg:flex-1">
          <BottomNav active="map" coveHasAffordable={coveHasAffordable} onSelect={onNavigate} />
        </div>
      </footer>
    </div>
  );
}
