import { Coins, Heart, Settings, Star } from 'lucide-react';
import { STITCH_ASSETS } from '../game/assets';

interface ResourceBarProps {
  lives: number;
  coins: number;
  stars: number;
  onOpenSettings: () => void;
  onTapCoins?: () => void;
  onTapStars?: () => void;
  onTapAvatar?: () => void;
}

export function ResourceBar({
  lives,
  coins,
  stars,
  onOpenSettings,
  onTapCoins,
  onTapStars,
  onTapAvatar,
}: ResourceBarProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      {/* Captain Avatar + Lives Pill */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onTapAvatar}
          aria-label="Open Crew Gallery"
          className="h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-white bg-[#176B53] shadow-sm transition-transform duration-120 active:scale-95"
        >
          <img
            src={STITCH_ASSETS.barnaby}
            alt="Captain Barnaby"
            className="h-full w-full object-cover"
          />
        </button>

        <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#BEC9C2] bg-white/95 px-2.5 py-1 shadow-sm">
          <Heart className="h-4 w-4 shrink-0 fill-[#D9383A] text-[#D9383A]" aria-hidden="true" />
          <span className="font-mono text-[15px] leading-none font-bold text-[#181C1A] tabular-nums">
            {lives}
          </span>
          <span className="font-body text-[11px] leading-none font-bold tracking-[0.02em] text-[#00513D]">
            MAX
          </span>
        </div>
      </div>

      {/* Coins, Stars, Settings */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onTapCoins}
          className="inline-flex items-center gap-1 rounded-full border-2 border-[#BEC9C2] bg-white/95 px-2.5 py-1 shadow-sm transition-colors hover:bg-[#F1F4F0] active:translate-y-px"
          aria-label="Open Harbor Outfitter shop"
        >
          <Coins className="h-4 w-4 shrink-0 text-[#D99B26]" strokeWidth={2.4} aria-hidden="true" />
          <span className="font-mono text-[15px] leading-none font-bold text-[#181C1A] tabular-nums">
            {coins.toLocaleString()}
          </span>
        </button>

        <button
          type="button"
          onClick={onTapStars}
          className="inline-flex items-center gap-1 rounded-full border-2 border-[#BEC9C2] bg-white/95 px-2.5 py-1 shadow-sm transition-colors hover:bg-[#F1F4F0] active:translate-y-px"
          aria-label="Open Tidepool Cove restoration"
        >
          <Star className="h-4 w-4 shrink-0 fill-[#D99B26] text-[#D99B26]" aria-hidden="true" />
          <span className="font-mono text-[15px] leading-none font-bold text-[#181C1A] tabular-nums">
            {stars}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#BEC9C2] bg-white text-[#181C1A] shadow-sm transition-transform duration-120 hover:bg-[#F1F4F0] active:translate-y-0.5"
        >
          <Settings className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
