import { Coins, Heart, Map, Play, RefreshCw } from 'lucide-react';
import { STITCH_ASSETS } from '../game/assets';
import type { PlayerMetaState } from '../game/store';
import type { GoalState } from '../gem/types';
import { GoalPieceIcon } from './StitchIcons';

interface OutOfMovesModalProps {
  levelId: number;
  goals: GoalState[];
  meta: PlayerMetaState;
  continueCost: number;
  onPlayOn: () => void;
  onRetry: () => void;
  onGiveUp: () => void;
}

export function OutOfMovesModal({
  levelId,
  goals,
  meta,
  continueCost,
  onPlayOn,
  onRetry,
  onGiveUp,
}: OutOfMovesModalProps) {
  const remainingGoals = goals
    .map((g) => ({ ...g, left: Math.max(0, g.target - g.current) }))
    .filter((g) => g.left > 0);
  const totalLeft = remainingGoals.reduce((acc, g) => acc + g.left, 0);
  const canAfford = meta.coins >= continueCost;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-[#1A2E35]/80 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Out of moves continue prompt"
    >
      {/* Top HUD Context */}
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
          <Heart className="h-4 w-4 fill-[#D9383A] text-[#D9383A]" aria-hidden="true" />
          <span className="font-mono text-[15px] leading-none font-bold text-[#181C1A] tabular-nums">
            {meta.lives}
          </span>
        </div>
      </div>

      {/* Centered Card */}
      <div className="mx-auto flex w-full max-w-[390px] flex-1 flex-col justify-center py-2">
        <section className="flex max-h-[calc(100dvh-6.5rem)] flex-col overflow-y-auto rounded-[24px] border-2 border-[#BEC9C2] bg-white shadow-xl no-scrollbar">
          {/* Twilight Banner */}
          <div className="relative flex flex-col items-center gap-2 overflow-hidden bg-[#1A2E35] px-4 pt-5 pb-4 text-center">
            <img
              src={STITCH_ASSETS.twilightBanner}
              alt="Twilight coastal cove with glowing lantern and sea glass"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#1A2E35]/55 via-[#1A2E35]/45 to-[#1A2E35]/78" />

            <span
              role="status"
              className="relative z-10 inline-flex items-center rounded-full border border-[#181C1A]/20 bg-[#FDBA45] px-3 py-1 font-body text-[12px] leading-none font-bold text-[#6F4B00] shadow-sm"
            >
              Out of Moves
            </span>

            <h1 className="relative z-10 font-display text-[30px] leading-[34px] font-extrabold tracking-[-0.015em] text-white drop-shadow-sm">
              So Close!
            </h1>

            <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 pt-1">
              {remainingGoals.slice(0, 4).map((g) => (
                <div
                  key={g.kind}
                  className="inline-flex items-center gap-1 rounded-full border-2 border-[#BEC9C2] bg-white/95 px-2.5 py-1 shadow-sm"
                >
                  <GoalPieceIcon kind={g.kind} className="h-5 w-5 shrink-0" />
                  <span className="font-mono text-[15px] leading-none font-bold text-[#181C1A] tabular-nums">
                    {g.left}
                  </span>
                  <span className="font-body text-[11px] leading-none font-bold text-[#3F4944]">
                    left
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Body */}
          <div className="flex flex-col gap-3 p-4">
            {/* Hollis Greer Quote */}
            <div className="flex items-center gap-2.5 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-2.5">
              <img
                src={STITCH_ASSETS.hollis}
                alt="Hollis Greer"
                className="h-12 w-12 shrink-0 rounded-full border-2 border-[#BEC9C2] object-cover"
              />
              <p className="font-body text-[12.5px] leading-snug font-medium text-[#181C1A] text-balance">
                Hollis says: “Only {totalLeft} {totalLeft === 1 ? 'target' : 'targets'} left! Grab 5 extra moves to clear the tide.”
              </p>
            </div>

            {/* Continue Bundle Highlight */}
            <div className="flex items-center justify-between gap-2.5 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[#00513D]/25 bg-[#00513D]/10">
                  <span className="font-mono text-[20px] font-bold text-[#00513D] tabular-nums">
                    +5
                  </span>
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-display text-[17px] leading-tight font-bold text-[#181C1A]">
                    5 Extra Moves
                  </span>
                  <span className="truncate font-body text-[12px] font-medium text-[#3F4944]">
                    Includes 1 free Pearl Bomb
                  </span>
                </div>
              </div>
              <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#BEC9C2] bg-white px-2.5 py-1">
                <Coins className="h-4 w-4 text-[#D99B26]" strokeWidth={2.4} aria-hidden="true" />
                <span className="font-mono text-[14px] leading-none font-bold text-[#181C1A] tabular-nums">
                  {continueCost}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-0.5">
              <button
                type="button"
                disabled={!canAfford}
                onClick={onPlayOn}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-full border-2 px-6 py-3 font-display text-[18px] leading-tight font-bold transition-all ${
                  canAfford
                    ? 'stitch-btn-primary border-[#176B53] bg-[#00513D] text-white hover:bg-[#176B53]'
                    : 'cursor-not-allowed border-[#BEC9C2] bg-[#E0E3E0] text-[#6F7974]'
                }`}
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>{canAfford ? `Play On · ${continueCost}` : `Need ${continueCost} Coins`}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRetry}
                  className="stitch-btn-surface inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#BEC9C2] bg-[#F1F4F0] px-3 py-2 font-body text-[13px] font-bold text-[#181C1A] transition-colors hover:bg-[#E6E9E5]"
                >
                  <RefreshCw className="h-4 w-4 text-[#D9383A]" strokeWidth={2.4} aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={onGiveUp}
                  className="stitch-btn-surface inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#BEC9C2] bg-[#F1F4F0] px-3 py-2 font-body text-[13px] font-bold text-[#181C1A] transition-colors hover:bg-[#E6E9E5]"
                >
                  <Map className="h-4 w-4 text-[#00513D]" aria-hidden="true" />
                  <span>Give Up</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="pb-1 text-center">
        <span className="font-body text-[12px] font-bold text-white/85">
          Free retries anytime · No ads
        </span>
      </div>
    </div>
  );
}
