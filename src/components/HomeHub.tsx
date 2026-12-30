import { Lock, Play, Star } from 'lucide-react';
import { STITCH_ASSETS } from '../game/assets';
import type { PlayerMetaState, ScreenId } from '../game/store';
import { GEM_LEVELS } from '../gem/levels';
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

export function HomeHub({
  meta,
  activeLevelIndex,
  coveHasAffordable,
  onPlayLevel,
  onNavigate,
  onOpenSettings,
}: HomeHubProps) {
  const progressPct = Math.min(100, Math.round((meta.chapterStars / meta.chapterStarGoal) * 100));
  const nextLevelIdx = Math.max(0, Math.min(GEM_LEVELS.length - 1, activeLevelIndex));
  const nextLevel = GEM_LEVELS[nextLevelIdx];

  const renderStars = (levelId: number) => {
    const count = meta.levelStars[levelId] ?? 0;
    if (count <= 0) return null;
    return (
      <div className="flex items-center gap-0.5" aria-label={`${count} of 3 stars`}>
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

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
      {/* Illustrated Cove Map Backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={STITCH_ASSETS.coveMap}
          alt="Sunlit coastal cove and island archipelago"
          className="h-full w-full object-cover opacity-92 saturate-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F7FAF6]/34 via-[#F7FAF6]/6 to-[#F7FAF6]/32" />
      </div>

      {/* Top Resource Bar + Chapter Progress Card */}
      <header className="relative z-10 flex flex-col gap-2 px-3 pt-4 pb-2">
        <ResourceBar
          lives={meta.lives}
          coins={meta.coins}
          stars={meta.stars}
          onOpenSettings={onOpenSettings}
          onTapCoins={() => onNavigate('shop')}
          onTapStars={() => onNavigate('cove')}
          onTapAvatar={() => onNavigate('crew')}
        />

        <article className="flex items-center justify-between gap-3 rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 px-3 py-2 shadow-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={STITCH_ASSETS.treasureChest}
              alt="Tidepool Cove Treasure Chest"
              className="h-11 w-11 shrink-0 rounded-[8px] border border-[#BEC9C2] object-cover"
            />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate font-display text-[18px] leading-tight font-bold text-[#181C1A]">
                  Tidepool Cove
                </h1>
                <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#FDBA45] px-2 py-0.5 font-body text-[11px] leading-none font-bold text-[#6F4B00]">
                  Ch. 2
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-28 overflow-hidden rounded-full bg-[#E0E3E0]">
                  <div
                    className="h-full rounded-full bg-[#00513D] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="font-mono text-[12px] font-bold text-[#3F4944] tabular-nums">
                  {meta.chapterStars}/{meta.chapterStarGoal}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('cove')}
            className="shrink-0 rounded-full bg-[#DAE5DE] px-3 py-1.5 font-body text-[12px] leading-none font-bold text-[#3F4944] transition-colors hover:bg-[#CBD9D0] active:translate-y-px"
          >
            Tasks
          </button>
        </article>
      </header>

      {/* Vertical Winding Island Level-Map Trail */}
      <main className="relative z-10 flex flex-1 flex-col justify-center px-3 py-2">
        <div className="relative mx-auto flex w-full max-w-[320px] flex-col gap-7 py-3">
          {/* Dashed Trail Connector */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 320 420"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M 216 42 C 216 90, 96 90, 96 138 C 96 186, 224 186, 224 234 C 224 282, 92 282, 92 328 C 92 368, 176 376, 176 398"
              stroke="#F7FAF6"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="10 10"
              opacity="0.95"
            />
            <path
              d="M 216 42 C 216 90, 96 90, 96 138 C 96 186, 224 186, 224 234 C 224 282, 92 282, 92 328 C 92 368, 176 376, 176 398"
              stroke="#176B53"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="10 10"
              opacity="0.88"
            />
          </svg>

          {/* Level 5 (Locked Preview) */}
          <div className="relative flex items-center justify-end pr-5">
            <div className="flex items-center gap-2">
              <div className="rounded-full border border-[#BEC9C2] bg-white/90 px-2.5 py-1 shadow-sm">
                <span className="font-body text-[12px] font-bold text-[#3F4944]">
                  Lighthouse Pier
                </span>
              </div>
              <button
                type="button"
                disabled
                aria-label="Level 5 Lighthouse Pier locked"
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#BEC9C2] bg-[#E0E3E0] text-[#3F4944] opacity-90 shadow-sm"
              >
                <Lock className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Level 4 (Marina's Pearl Reef) */}
          <div className="relative flex items-center justify-start pl-3">
            <div className="flex items-center gap-2.5">
              <div className="relative flex flex-col items-center gap-1">
                {renderStars(GEM_LEVELS[3].id)}
                <button
                  type="button"
                  onClick={() => onPlayLevel(3)}
                  aria-label={`Play Level ${GEM_LEVELS[3].id}: ${GEM_LEVELS[3].title}`}
                  className={`flex items-center justify-center rounded-full border-4 border-white shadow-md transition-transform active:scale-95 ${
                    nextLevelIdx === 3
                      ? 'h-16 w-16 bg-[#00513D] text-white'
                      : (meta.levelStars[GEM_LEVELS[3].id] ?? 0) > 0
                        ? 'h-13 w-13 bg-[#FDBA45] text-[#6F4B00]'
                        : 'h-13 w-13 bg-[#176B53] text-white hover:bg-[#00513D]'
                  }`}
                >
                  <span className={`font-mono font-bold tabular-nums ${nextLevelIdx === 3 ? 'text-[22px]' : 'text-[17px]'}`}>
                    {GEM_LEVELS[3].id}
                  </span>
                </button>
                <span className="absolute -top-1.5 -right-2 rounded-full border border-white bg-[#FDBA45] px-1.5 py-0.5 font-body text-[10px] leading-none font-bold text-[#6F4B00] shadow-sm">
                  Hard
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-[14px] border-2 border-[#00513D] bg-white/95 px-2.5 py-1.5 shadow-sm">
                <img
                  src={STITCH_ASSETS.marina}
                  alt="Marina the Tide Spirit"
                  className="h-9 w-9 shrink-0 rounded-full border border-[#BEC9C2] object-cover"
                />
                <div className="flex flex-col">
                  <span className="font-body text-[11px] leading-tight font-bold text-[#00513D]">
                    Marina
                  </span>
                  <span className="font-body text-[12px] leading-tight font-medium text-[#181C1A]">
                    Pearl Reef awaits!
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Level 3 (Beacon Drop) */}
          <div className="relative flex items-center justify-end pr-6">
            <div className="flex flex-col items-center gap-1">
              {renderStars(GEM_LEVELS[2].id)}
              <button
                type="button"
                onClick={() => onPlayLevel(2)}
                aria-label={`Play Level ${GEM_LEVELS[2].id}: ${GEM_LEVELS[2].title}`}
                className={`flex items-center justify-center rounded-full border-3 border-white shadow-sm transition-transform active:scale-95 ${
                  nextLevelIdx === 2
                    ? 'h-16 w-16 bg-[#00513D] text-white'
                    : (meta.levelStars[GEM_LEVELS[2].id] ?? 0) > 0
                      ? 'h-12 w-12 bg-[#FDBA45] text-[#6F4B00]'
                      : 'h-12 w-12 bg-white text-[#181C1A] ring-2 ring-[#BEC9C2] hover:bg-[#F1F4F0]'
                }`}
              >
                <span className={`font-mono font-bold tabular-nums ${nextLevelIdx === 2 ? 'text-[22px]' : 'text-[16px]'}`}>
                  {GEM_LEVELS[2].id}
                </span>
              </button>
              <span className="rounded-full bg-white/90 px-2 py-0.5 font-body text-[11px] font-bold text-[#3F4944] shadow-xs">
                {GEM_LEVELS[2].title}
              </span>
            </div>
          </div>

          {/* Level 2 (Driftwood Pier + Pip Pin) */}
          <div className="relative flex items-center justify-start pl-4">
            <div className="flex items-center gap-2.5">
              <div className="flex flex-col items-center gap-1">
                {renderStars(GEM_LEVELS[1].id)}
                <button
                  type="button"
                  onClick={() => onPlayLevel(1)}
                  aria-label={`Play Level ${GEM_LEVELS[1].id}: ${GEM_LEVELS[1].title}`}
                  className={`flex items-center justify-center rounded-full border-3 border-white shadow-sm transition-transform active:scale-95 ${
                    nextLevelIdx === 1
                      ? 'h-16 w-16 bg-[#00513D] text-white'
                      : (meta.levelStars[GEM_LEVELS[1].id] ?? 0) > 0
                        ? 'h-12 w-12 bg-[#FDBA45] text-[#6F4B00]'
                        : 'h-12 w-12 bg-white text-[#181C1A] ring-2 ring-[#BEC9C2] hover:bg-[#F1F4F0]'
                  }`}
                >
                  <span className={`font-mono font-bold tabular-nums ${nextLevelIdx === 1 ? 'text-[22px]' : 'text-[16px]'}`}>
                    {GEM_LEVELS[1].id}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-[14px] border border-[#BEC9C2] bg-white/95 px-2.5 py-1.5 shadow-sm">
                <img
                  src={STITCH_ASSETS.pip}
                  alt="Pip the Sea Otter"
                  className="h-9 w-9 shrink-0 rounded-full border border-[#BEC9C2] object-cover"
                />
                <div className="flex flex-col">
                  <span className="font-body text-[11px] leading-tight font-bold text-[#00513D]">
                    Pip
                  </span>
                  <span className="font-body text-[12px] leading-tight font-medium text-[#181C1A]">
                    Frosty tiles ahead!
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Level 1 (Tidepool Cove) */}
          <div className="relative flex items-center justify-center pl-6">
            <div className="flex flex-col items-center gap-1">
              {renderStars(GEM_LEVELS[0].id)}
              <button
                type="button"
                onClick={() => onPlayLevel(0)}
                aria-label={`Play Level ${GEM_LEVELS[0].id}: ${GEM_LEVELS[0].title}`}
                className={`flex items-center justify-center rounded-full border-3 border-white shadow-md transition-transform active:scale-95 ${
                  nextLevelIdx === 0
                    ? 'h-16 w-16 bg-[#00513D] text-white'
                    : (meta.levelStars[GEM_LEVELS[0].id] ?? 0) > 0
                      ? 'h-12 w-12 bg-[#FDBA45] text-[#6F4B00]'
                      : 'h-12 w-12 bg-white text-[#181C1A] ring-2 ring-[#BEC9C2] hover:bg-[#F1F4F0]'
                }`}
              >
                <span className={`font-mono font-bold tabular-nums ${nextLevelIdx === 0 ? 'text-[22px]' : 'text-[16px]'}`}>
                  {GEM_LEVELS[0].id}
                </span>
              </button>
              <span className="rounded-full bg-white/90 px-2 py-0.5 font-body text-[11px] font-bold text-[#3F4944] shadow-xs">
                {GEM_LEVELS[0].title}
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Play CTA & Navigation Dock */}
      <footer className="relative z-10 flex flex-col gap-3 px-3 pt-2 pb-4">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onPlayLevel(nextLevelIdx)}
            className="stitch-btn-primary inline-flex w-full max-w-[300px] items-center justify-center gap-2 rounded-full border-2 border-[#176B53] bg-[#00513D] px-6 py-3 font-display text-[19px] leading-tight font-bold text-white transition-all hover:bg-[#176B53]"
          >
            <Play className="h-6 w-6 fill-white text-white" aria-hidden="true" />
            <span>Play Level {nextLevel.id}</span>
          </button>
        </div>

        <BottomNav active="map" coveHasAffordable={coveHasAffordable} onSelect={onNavigate} />
      </footer>
    </div>
  );
}
