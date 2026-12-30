import { ChevronLeft, ChevronRight, Play, Star, Waves } from 'lucide-react';
import { useEffect, useState } from 'react';
import { STITCH_ASSETS } from '../game/assets';
import type { PlayerMetaState, ScreenId } from '../game/store';
import { getDailyTideNumber, todayDateKey } from '../gem/daily';
import { GAME_LOCATIONS, GEM_LEVELS, LEVELS_PER_CHAPTER, getLocation } from '../gem/levels';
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
  harbor: {
    top: { avatar: STITCH_ASSETS.gina, name: 'Gina', line: 'Fresh golden tide!' },
    low: { avatar: STITCH_ASSETS.hollis, name: 'Hollis', line: 'Sturdy crates here.' },
  },
  kelp: {
    top: { avatar: STITCH_ASSETS.toby, name: 'Toby', line: 'Fast 3-move tide!' },
    low: { avatar: STITCH_ASSETS.noodle, name: 'Noodle', line: 'Stay ahead of foam!' },
  },
  moonlit: {
    top: { avatar: STITCH_ASSETS.maren, name: 'Maren', line: 'Follow the north star!' },
    low: { avatar: STITCH_ASSETS.soraia, name: 'Soraia', line: 'Sovereign glass gleams!' },
  },
};

// 12-node serpentine coordinates (0..100%) on desktop/landscape:
// Row 0 (bottom): Left -> Right (nodes 0..3)
// Row 1 (middle): Right -> Left (nodes 4..7)
// Row 2 (top):    Left -> Right (nodes 8..11)
const DESKTOP_SERPENTINE_12: Array<{ x: number; y: number }> = [
  { x: 14, y: 81 },
  { x: 38, y: 84 },
  { x: 62, y: 80 },
  { x: 86, y: 76 },
  { x: 86, y: 51 },
  { x: 62, y: 54 },
  { x: 38, y: 49 },
  { x: 14, y: 46 },
  { x: 14, y: 20 },
  { x: 38, y: 23 },
  { x: 62, y: 18 },
  { x: 86, y: 16 },
];

// Slight organic horizontal sway for the 12-node mobile portrait trail
const MOBILE_X_OFFSETS = [
  'justify-center',
  'justify-start pl-6',
  'justify-end pr-6',
  'justify-start pl-8',
  'justify-center',
  'justify-end pr-8',
  'justify-start pl-6',
  'justify-end pr-6',
  'justify-center',
  'justify-start pl-8',
  'justify-end pr-8',
  'justify-center',
];

function isHardSlot(slot: number): boolean {
  return slot === 3 || slot === 7 || slot === 11;
}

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

  const chapterEarnedStars = locEntries.reduce(
    (sum, entry) => sum + (meta.levelStars[entry.lvl.id] ?? 0),
    0,
  );
  const chapterMaxStars = LEVELS_PER_CHAPTER * 3;
  const progressPct = Math.min(100, Math.round((chapterEarnedStars / chapterMaxStars) * 100));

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
            className={`h-3 w-3 ${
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
            ? 'h-14 w-14 bg-[#00513D] text-white ring-4 ring-[#FDBA45]/60 lg:h-16 lg:w-16'
            : hasStars
              ? `${sizeClass} bg-[#FDBA45] text-[#6F4B00]`
              : isFinale
                ? `${sizeClass} bg-[#176B53] text-white hover:bg-[#00513D]`
                : `${sizeClass} bg-white text-[#181C1A] ring-2 ring-[#BEC9C2] hover:bg-[#F1F4F0]`
        }`}
      >
        <span
          className={`font-mono font-bold tabular-nums ${
            isCurrent ? 'text-[19px] lg:text-[22px]' : 'text-[15px] lg:text-[17px]'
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

  // Build smooth SVG serpentine path for desktop 12-node view
  const desktopPathD = DESKTOP_SERPENTINE_12.map((p, i) => {
    if (i === 0) return `M ${p.x * 10} ${p.y * 10}`;
    const prev = DESKTOP_SERPENTINE_12[i - 1];
    const cx = (prev.x + p.x) * 5;
    const cy = (prev.y + p.y) * 5;
    return `Q ${cx} ${prev.y * 10} ${cx} ${cy} T ${p.x * 10} ${p.y * 10}`;
  }).join(' ');

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
      <BackdropLayers
        location={selectedLoc}
        alt={`${locDef.name} scenery`}
        isDark={locDef.isDarkBackdrop}
        scrim="map"
      />

      {/* Top Resource Bar + Chapter Card + 6-Chapter Switcher */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 flex-col gap-2 px-3 pt-3 pb-1 md:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="lg:order-2 lg:min-w-[320px]">
          <ResourceBar
            coins={meta.coins}
            stars={meta.stars}
            onOpenSettings={onOpenSettings}
            onTapCoins={() => onNavigate('shop')}
            onTapStars={() => onNavigate('cove')}
            onTapAvatar={() => onNavigate('crew')}
          />
        </div>

        <article className="flex flex-col gap-2 rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 px-2.5 py-2 shadow-sm lg:order-1 lg:min-w-[460px] lg:flex-row lg:items-center lg:gap-3 lg:px-3">
          {/* Sleek Chapter Carousel Header */}
          <div className="flex items-center justify-between gap-2 lg:flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <img
                src={STITCH_ASSETS.treasureChest}
                alt={`${locDef.name} Treasure Chest`}
                className="h-9 w-9 shrink-0 rounded-[8px] border border-[#BEC9C2] object-cover"
              />
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#FDBA45] px-1.5 py-0.5 font-body text-[9.5px] leading-none font-bold text-[#6F4B00]">
                    Ch. {locDef.chapter}/6
                  </span>
                  <h1 className="truncate font-display text-[16px] leading-tight font-bold text-[#181C1A]">
                    {locDef.name}
                  </h1>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E0E3E0]">
                    <div
                      className="h-full rounded-full bg-[#00513D] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10.5px] font-bold text-[#3F4944] tabular-nums">
                    {chapterEarnedStars}/{chapterMaxStars}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Previous chapter"
                disabled={locDef.chapter <= 1}
                onClick={() => {
                  const prev = GAME_LOCATIONS[locDef.chapter - 2];
                  if (prev) setSelectedLoc(prev.id);
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#BEC9C2] bg-[#F7FAF6] text-[#181C1A] transition-colors hover:bg-[#DAE5DE] disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next chapter"
                disabled={locDef.chapter >= GAME_LOCATIONS.length}
                onClick={() => {
                  const next = GAME_LOCATIONS[locDef.chapter];
                  if (next) setSelectedLoc(next.id);
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#BEC9C2] bg-[#F7FAF6] text-[#181C1A] transition-colors hover:bg-[#DAE5DE] disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cove')}
                className="ml-0.5 shrink-0 rounded-full bg-[#DAE5DE] px-2 py-1 font-body text-[10.5px] leading-none font-bold text-[#3F4944] transition-colors hover:bg-[#CBD9D0] active:translate-y-px lg:hidden"
              >
                Tasks
              </button>
            </div>
          </div>

          {/* Compact 6-Chapter Jump Chips */}
          <div
            role="tablist"
            aria-label="Jump to chapter"
            className="flex shrink-0 items-center justify-between gap-1 rounded-[10px] bg-[#EBEFEB] p-1 lg:gap-1"
          >
            {GAME_LOCATIONS.map((loc) => {
              const active = loc.id === selectedLoc;
              const locEarned = GEM_LEVELS.filter((l) => l.location === loc.id).reduce(
                (s, l) => s + (meta.levelStars[l.id] ?? 0),
                0,
              );
              const complete = locEarned >= LEVELS_PER_CHAPTER * 3;
              return (
                <button
                  key={loc.id}
                  type="button"
                  role="tab"
                  title={`Ch. ${loc.chapter}: ${loc.name} (${locEarned}/${LEVELS_PER_CHAPTER * 3}★)`}
                  aria-label={`Chapter ${loc.chapter}: ${loc.name}`}
                  aria-selected={active}
                  onClick={() => setSelectedLoc(loc.id)}
                  className={`flex h-7 min-w-[28px] flex-1 items-center justify-center rounded-[7px] font-mono text-[11.5px] leading-none font-bold transition-colors lg:h-7 lg:w-7 lg:flex-none ${
                    active
                      ? 'bg-[#00513D] text-white shadow-xs'
                      : complete
                        ? 'bg-[#FDBA45] text-[#6F4B00]'
                        : 'text-[#3F4944] hover:bg-[#DAE5DE]'
                  }`}
                >
                  {loc.chapter}
                </button>
              );
            })}
          </div>
        </article>
      </header>

      {/* Level-Map Trail — Scrollable 12-node vertical path on Mobile, 4x3 serpentine path on Desktop */}
      <main className="relative z-10 flex min-h-0 w-full flex-1 flex-col overflow-hidden px-3 py-1 md:px-6 lg:px-8">
        {/* Mobile Portrait Scrollable 12-Level Trail */}
        <div className="no-scrollbar relative mx-auto flex h-full w-full max-w-[340px] flex-col-reverse gap-5 overflow-y-auto py-4 lg:hidden">
          {locEntries.map((entry, slot) => {
            const hard = isHardSlot(slot);
            const guide = slot === 1 ? guides.low : slot === 11 ? guides.top : null;
            const alignClass = MOBILE_X_OFFSETS[slot] ?? 'justify-center';
            return (
              <div key={entry.lvl.id} className={`relative flex w-full items-center ${alignClass}`}>
                <div className="flex items-center gap-2.5">
                  <div className="relative flex flex-col items-center gap-1">
                    {renderStars(entry.lvl.id)}
                    <div className="relative">
                      {renderNode(slot, 'h-12 w-12', hard)}
                      {hard && (
                        <span className="absolute -top-1.5 -right-2 rounded-full border border-white bg-[#FDBA45] px-1.5 py-0.5 font-body text-[9.5px] leading-none font-bold text-[#6F4B00] shadow-sm">
                          Hard
                        </span>
                      )}
                      {entry.lvl.tideEvery && !hard && (
                        <span
                          title={`Rising Tide every ${entry.lvl.tideEvery} moves`}
                          className="absolute -top-1.5 -right-2 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white bg-[#2474D6] text-white shadow-sm"
                        >
                          <Waves className="h-2.5 w-2.5" strokeWidth={2.6} aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="max-w-[118px] truncate rounded-full border border-[#BEC9C2] bg-white/94 px-2 py-0.5 font-body text-[10.5px] font-bold text-[#181C1A] shadow-xs">
                      {entry.lvl.title}
                    </span>
                  </div>

                  {guide && (
                    <div className="flex items-center gap-2 rounded-[14px] border-2 border-[#00513D] bg-white/95 px-2.5 py-1.5 shadow-sm">
                      <img
                        src={guide.avatar}
                        alt={guide.name}
                        className="h-8 w-8 shrink-0 rounded-full border border-[#BEC9C2] object-cover"
                      />
                      <div className="flex flex-col">
                        <span className="font-body text-[10.5px] leading-tight font-bold text-[#00513D]">
                          {guide.name}
                        </span>
                        <span className="font-body text-[11px] leading-tight font-medium text-[#181C1A]">
                          {guide.line}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop / Landscape 12-Level Serpentine Map Path */}
        <div className="relative mx-auto hidden h-full min-h-[420px] w-full max-w-6xl flex-1 lg:block">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path
              d={desktopPathD}
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="16 16"
              opacity="0.88"
            />
            <path
              d={desktopPathD}
              stroke="#00513D"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="16 16"
            />
          </svg>

          {locEntries.map((entry, idx) => {
            const pt = DESKTOP_SERPENTINE_12[idx] ?? { x: 50, y: 50 };
            const hard = isHardSlot(idx);
            return (
              <div
                key={entry.lvl.id}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
              >
                {renderStars(entry.lvl.id)}
                <div className="relative">
                  {renderNode(idx, 'h-13 w-13', hard)}
                  {hard && (
                    <span className="absolute -top-2 -right-3 rounded-full border border-white bg-[#FDBA45] px-2 py-0.5 font-body text-[9.5px] leading-none font-bold text-[#6F4B00] shadow-sm">
                      Hard
                    </span>
                  )}
                  {entry.lvl.tideEvery && !hard && (
                    <span
                      title={`Rising Tide every ${entry.lvl.tideEvery} moves`}
                      className="absolute -top-1.5 -right-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#2474D6] text-white shadow-sm"
                    >
                      <Waves className="h-3 w-3" strokeWidth={2.6} aria-hidden="true" />
                    </span>
                  )}
                </div>
                <span className="whitespace-nowrap rounded-full border border-[#BEC9C2] bg-white/95 px-2.5 py-0.5 font-body text-[11px] font-bold text-[#181C1A] shadow-sm">
                  {entry.lvl.title}
                </span>
              </div>
            );
          })}
        </div>
      </main>

      {/* Primary Play CTA + Daily Tide + Bottom Nav */}
      <footer className="relative z-10 mx-auto flex w-full max-w-md shrink-0 flex-col gap-2 px-3 pt-1 pb-3 lg:max-w-4xl lg:flex-row lg:items-center lg:gap-3">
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
