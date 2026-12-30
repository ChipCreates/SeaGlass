import { CheckCircle2, Coins, Copy, Map, Play, Sailboat, Star, Trophy } from 'lucide-react';
import { useState } from 'react';
import { STITCH_ASSETS } from '../game/assets';
import type { PlayerMetaState } from '../game/store';
import { formatDailyShareText } from '../gem/daily';
import { GEM_LEVELS } from '../gem/levels';

interface LevelCompleteModalProps {
  levelId: number;
  levelIndex: number;
  score: number;
  unusedMoves: number;
  starsEarned: number;
  coinsEarned: number;
  claimed: boolean;
  meta: PlayerMetaState;
  unlimitedMoves: boolean;
  isDaily?: boolean;
  dailyTideNumber?: number;
  movesUsed?: number;
  movesLimit?: number;
  onClaim: () => void;
  onNextLevel: () => void;
  onGoCove: () => void;
  onGoMap: () => void;
}

function CrestStar({ filled, large }: { filled: boolean; large?: boolean }) {
  return (
    <svg
      className={large ? 'h-14 w-14 -translate-y-1' : 'h-11 w-11'}
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <path
        d="M24 4 L29.5 16.5 L43 18 L33 27.2 L35.8 40.5 L24 33.8 L12.2 40.5 L15 27.2 L5 18 L18.5 16.5 Z"
        fill={filled ? '#FDBA45' : '#D7DBD7'}
        stroke="#181C1A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {filled && (
        <path d="M24 10 L26.5 17" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function LevelCompleteModal({
  levelId,
  levelIndex,
  score,
  unusedMoves,
  starsEarned,
  coinsEarned,
  claimed,
  meta,
  unlimitedMoves,
  isDaily = false,
  dailyTideNumber = 1,
  movesUsed = 0,
  movesLimit = 20,
  onClaim,
  onNextLevel,
  onGoCove,
  onGoMap,
}: LevelCompleteModalProps) {
  const [copied, setCopied] = useState(false);
  const hasNext = !isDaily && levelIndex < GEM_LEVELS.length - 1;

  const handleCopyShare = () => {
    const text = formatDailyShareText(
      dailyTideNumber,
      true,
      starsEarned,
      movesUsed,
      movesLimit,
      score,
      Math.max(1, meta.dailyTidesPlayed),
    );
    void navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const projectedChapterStars = Math.min(
    meta.chapterStarGoal,
    claimed ? meta.chapterStars : meta.chapterStars + starsEarned,
  );
  const progressPct = Math.min(100, Math.round((projectedChapterStars / meta.chapterStarGoal) * 100));

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-[#1A2E35]/78 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Level complete rewards"
    >
      {/* Top Dimmed HUD Context */}
      <div className="mx-auto flex w-full max-w-[400px] items-center justify-between gap-2 pt-1">
        <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#BEC9C2] bg-white px-2.5 py-1">
          <Coins className="h-4 w-4 text-[#D99B26]" strokeWidth={2.4} aria-hidden="true" />
          <span className="font-mono text-[15px] leading-none font-bold text-[#181C1A] tabular-nums">
            {meta.coins.toLocaleString()}
          </span>
        </div>
        <div className="inline-flex items-center rounded-full border-2 border-[#BEC9C2] bg-white px-3.5 py-1">
          <span className="font-display text-[17px] leading-none font-bold text-[#00513D]">
            Level {levelId}
          </span>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#BEC9C2] bg-white px-2.5 py-1">
          <Star className="h-4 w-4 fill-[#D99B26] text-[#D99B26]" aria-hidden="true" />
          <span className="font-mono text-[15px] leading-none font-bold text-[#181C1A] tabular-nums">
            {meta.stars}
          </span>
        </div>
      </div>

      {/* Centered Card */}
      <div className="mx-auto flex w-full max-w-[390px] flex-1 flex-col justify-center py-2">
        <section className="flex max-h-[calc(100dvh-6.5rem)] flex-col overflow-y-auto rounded-[24px] border-2 border-[#BEC9C2] bg-white shadow-xl no-scrollbar">
          {/* Victory Banner */}
          <div className="relative flex flex-col items-center gap-2 overflow-hidden bg-[#1A2E35] px-4 pt-5 pb-4 text-center">
            <img
              src={STITCH_ASSETS.victoryBanner}
              alt="Sunlit coastal waves, seashells, sea glass, and festive bunting"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#1A2E35]/55 via-[#1A2E35]/42 to-[#1A2E35]/68" />

            <span
              role="status"
              className="relative z-10 inline-flex items-center rounded-full border border-[#181C1A]/20 bg-[#FDBA45] px-3 py-1 font-body text-[12px] leading-none font-bold text-[#6F4B00] shadow-sm"
            >
              Victory!
            </span>

            <h1 className="relative z-10 font-display text-[30px] leading-[34px] font-extrabold tracking-[-0.015em] text-white drop-shadow-sm">
              {isDaily ? `Daily Tide #${dailyTideNumber}` : `Level ${levelId} Clear`}
            </h1>

            <div className="relative z-10 flex items-end justify-center gap-2 pt-1" aria-label={`${starsEarned} out of 3 stars earned`}>
              <CrestStar filled={starsEarned >= 1} />
              <CrestStar filled={starsEarned >= 2} large />
              <CrestStar filled={starsEarned >= 3} />
            </div>
          </div>

          {/* Body */}
          <div className="flex flex-col gap-3 p-4">
            {/* Noodle Cheer Strip */}
            <div className="flex items-center gap-2.5 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-2.5">
              <img
                src={STITCH_ASSETS.noodle}
                alt="Noodle the Harbor Otter cheering"
                className="h-12 w-12 shrink-0 rounded-full border-2 border-[#BEC9C2] object-cover"
              />
              <p className="font-body text-[12.5px] leading-snug font-medium text-[#181C1A] text-balance">
                {unlimitedMoves
                  ? 'Noodle says: “Relaxed tide victory! Fresh star & coins ready to bank.”'
                  : `Noodle says: “${unusedMoves} unused ${unusedMoves === 1 ? 'move' : 'moves'} turned into bonus sea coins!”`}
              </p>
            </div>

            {/* Reward Tiles */}
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col items-center gap-0.5 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-2.5 text-center">
                <Star className="h-5 w-5 fill-[#D99B26] text-[#D99B26]" aria-hidden="true" />
                <span className="font-mono text-[16px] leading-tight font-bold text-[#181C1A] tabular-nums">
                  +{starsEarned}
                </span>
                <span className="font-body text-[11px] font-bold text-[#3F4944]">
                  {starsEarned === 1 ? 'Cove Star' : 'Cove Stars'}
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-2.5 text-center">
                <Coins className="h-5 w-5 text-[#D99B26]" strokeWidth={2.4} aria-hidden="true" />
                <span className="font-mono text-[16px] leading-tight font-bold text-[#181C1A] tabular-nums">
                  +{coinsEarned}
                </span>
                <span className="font-body text-[11px] font-bold text-[#3F4944]">Coins</span>
              </div>
              <div className="flex flex-col items-center gap-0.5 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-2.5 text-center">
                <Trophy className="h-5 w-5 text-[#00513D]" strokeWidth={2.4} aria-hidden="true" />
                <span className="font-mono text-[16px] leading-tight font-bold text-[#181C1A] tabular-nums">
                  {score.toLocaleString()}
                </span>
                <span className="font-body text-[11px] font-bold text-[#3F4944]">Score</span>
              </div>
            </div>

            {/* Tidepool Cove Progress */}
            <div className="flex items-center gap-2.5 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-2.5">
              <img
                src={STITCH_ASSETS.treasureChest}
                alt="Tidepool Cove Treasure Chest"
                className="h-11 w-11 shrink-0 rounded-[8px] border border-[#BEC9C2] object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-body text-[12px] font-bold text-[#181C1A]">
                    Tidepool Cove
                  </span>
                  <span className="shrink-0 font-mono text-[12px] font-bold text-[#00513D] tabular-nums">
                    {projectedChapterStars}/{meta.chapterStarGoal}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E0E3E0]">
                  <div
                    className="h-full rounded-full bg-[#00513D] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-0.5">
              {!claimed ? (
                <button
                  type="button"
                  onClick={onClaim}
                  className="stitch-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#176B53] bg-[#00513D] px-6 py-3 font-display text-[18px] leading-tight font-bold text-white transition-all hover:bg-[#176B53]"
                >
                  <Star className="h-5 w-5 fill-[#FDBA45] text-[#FDBA45]" aria-hidden="true" />
                  <span>Collect Star &amp; Coins</span>
                </button>
              ) : hasNext ? (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="stitch-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#176B53] bg-[#00513D] px-6 py-3 font-display text-[18px] leading-tight font-bold text-white transition-all hover:bg-[#176B53]"
                >
                  <Play className="h-5 w-5 fill-white text-white" aria-hidden="true" />
                  <span>Next Level ({GEM_LEVELS[levelIndex + 1].id})</span>
                </button>
              ) : isDaily ? (
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="stitch-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#176B53] bg-[#00513D] px-6 py-3 font-display text-[17px] leading-tight font-bold text-white transition-all hover:bg-[#176B53]"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>{copied ? 'Copied to Clipboard!' : 'Copy Daily Tide Result'}</span>
                </button>
              ) : (
                <div className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#BEC9C2] bg-[#DAE5DE] px-6 py-3 font-display text-[17px] leading-tight font-bold text-[#3F4944]">
                  <CheckCircle2 className="h-5 w-5 fill-[#22A05B] text-white" aria-hidden="true" />
                  <span>Rewards Banked!</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onGoCove}
                  className="stitch-btn-surface inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#BEC9C2] bg-[#F1F4F0] px-3 py-2 font-body text-[13px] font-bold text-[#181C1A] transition-colors hover:bg-[#E6E9E5]"
                >
                  <Sailboat className="h-4 w-4 text-[#00513D]" aria-hidden="true" />
                  <span>Spend in Cove</span>
                </button>
                <button
                  type="button"
                  onClick={onGoMap}
                  className="stitch-btn-surface inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#BEC9C2] bg-[#F1F4F0] px-3 py-2 font-body text-[13px] font-bold text-[#181C1A] transition-colors hover:bg-[#E6E9E5]"
                >
                  <Map className="h-4 w-4 text-[#00513D]" aria-hidden="true" />
                  <span>Back to Map</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Helper Caption */}
      <div className="pb-1 text-center">
        <span className="font-body text-[12px] font-bold text-white/85">
          {claimed ? 'Rewards banked to your cove!' : 'Tap Collect to bank your rewards'}
        </span>
      </div>
    </div>
  );
}
