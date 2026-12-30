import { Check, Coins, Gift } from 'lucide-react';
import { STITCH_ASSETS } from '../game/assets';
import {
  SHOP_BOOSTERS,
  todayIsoDate,
  type PlayerMetaState,
  type ScreenId,
  type ShopBoosterItem,
} from '../game/store';
import { BottomNav } from './BottomNav';
import { ResourceBar } from './ResourceBar';
import { BoosterIcon } from './StitchIcons';

interface ShopViewProps {
  meta: PlayerMetaState;
  coveHasAffordable: boolean;
  onBuyBundle: () => void;
  onBuyBooster: (item: ShopBoosterItem) => void;
  onClaimDaily: () => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
}

export function ShopView({
  meta,
  coveHasAffordable,
  onBuyBundle,
  onBuyBooster,
  onClaimDaily,
  onNavigate,
  onOpenSettings,
}: ShopViewProps) {
  const dailyClaimed = meta.dailyGiftDate === todayIsoDate();
  const canAffordBundle = meta.coins >= 900;

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
      {/* Backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={STITCH_ASSETS.coveMap}
          alt="Sunlit coastal cove backdrop"
          className="h-full w-full object-cover opacity-82 saturate-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F7FAF6]/38 via-[#F7FAF6]/20 to-[#F7FAF6]/38" />
      </div>

      {/* Header */}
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

        <div className="flex items-center justify-between px-0.5">
          <h1 className="rounded-full border-2 border-[#BEC9C2] bg-white/95 px-3.5 py-1 font-display text-[20px] leading-tight font-bold text-[#181C1A] shadow-sm">
            Harbor Outfitter
          </h1>
          <span className="inline-flex items-center justify-center rounded-full border border-white/70 bg-[#FDBA45] px-2.5 py-1 font-body text-[12px] leading-none font-bold text-[#6F4B00] shadow-sm">
            Daily Stock
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-1 no-scrollbar">
        {/* Featured Tidepool Chest Bundle */}
        <article className="flex flex-col gap-2.5 rounded-[16px] border-2 border-[#00513D] bg-white p-3 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src={STITCH_ASSETS.treasureChest}
              alt="Tidepool Booster Chest"
              className="h-14 w-14 shrink-0 rounded-[8px] border-2 border-[#BEC9C2] object-cover"
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate font-display text-[18px] leading-tight font-bold text-[#181C1A]">
                  Tidepool Chest
                </h2>
                <span className="shrink-0 rounded-full bg-[#FDBA45] px-2 py-0.5 font-body text-[11px] leading-none font-bold text-[#6F4B00]">
                  Best Value
                </span>
              </div>
              <p className="font-body text-[12px] font-medium text-[#3F4944]">
                1× of every ocean booster + 250 bonus coins
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#BEC9C2] pt-2">
            <span className="font-body text-[12px] font-bold text-[#3F4944]">
              Captain&apos;s Pick
            </span>
            <button
              type="button"
              disabled={!canAffordBundle}
              onClick={onBuyBundle}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border-2 px-4 py-1.5 font-mono text-[15px] leading-none font-bold transition-transform active:translate-y-0.5 ${
                canAffordBundle
                  ? 'stitch-btn-primary border-[#176B53] bg-[#00513D] text-white hover:bg-[#176B53]'
                  : 'cursor-not-allowed border-[#BEC9C2] bg-[#E0E3E0] text-[#6F7974]'
              }`}
            >
              <Coins className="h-4 w-4 text-[#FDBA45]" strokeWidth={2.4} aria-hidden="true" />
              <span className="tabular-nums">900</span>
            </button>
          </div>
        </article>

        {/* 2x2 Individual Boosters Grid */}
        <section aria-label="Power-up boosters" className="grid grid-cols-2 gap-2.5">
          {SHOP_BOOSTERS.map((item) => {
            const owned = meta.boosters[item.id];
            const canAfford = meta.coins >= item.cost;
            return (
              <article
                key={item.id}
                className="flex h-full flex-col justify-between gap-2 rounded-[16px] border-2 border-[#BEC9C2] bg-white p-2.5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#BEC9C2] bg-[#F1F4F0]">
                    <BoosterIcon kind={item.id} className="h-8 w-8" />
                  </div>
                  <span className="inline-flex items-center justify-center rounded-full bg-[#DAE5DE] px-2 py-0.5 font-mono text-[12px] leading-none font-bold text-[#3F4944] tabular-nums">
                    ×{owned}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <h3 className="font-display text-[16px] leading-tight font-bold text-[#181C1A]">
                    {item.name}
                  </h3>
                  <p className="font-body text-[12px] leading-snug font-medium text-[#3F4944] text-balance">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyBooster(item)}
                  className={`inline-flex w-full items-center justify-center gap-1 rounded-full border-2 px-3 py-1.5 font-mono text-[14px] leading-none font-bold transition-transform active:translate-y-0.5 ${
                    canAfford
                      ? 'stitch-btn-surface border-[#BEC9C2] bg-[#F1F4F0] text-[#181C1A] hover:bg-[#E6E9E5]'
                      : 'cursor-not-allowed border-[#BEC9C2] bg-[#E0E3E0] text-[#6F7974]'
                  }`}
                >
                  <Coins className="h-4 w-4 text-[#D99B26]" strokeWidth={2.4} aria-hidden="true" />
                  <span className="tabular-nums">{item.cost}</span>
                </button>
              </article>
            );
          })}
        </section>

        {/* Noodle's Daily Find */}
        <article className="mb-1 flex items-center justify-between gap-2.5 rounded-[16px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={STITCH_ASSETS.noodle}
              alt="Noodle the Harbor Otter"
              className="h-10 w-10 shrink-0 rounded-full border border-[#BEC9C2] object-cover"
            />
            <div className="flex min-w-0 flex-col">
              <h3 className="truncate font-display text-[15px] leading-tight font-bold text-[#181C1A]">
                Noodle&apos;s Daily Find
              </h3>
              <p className="font-body text-[12px] font-medium text-[#3F4944]">
                {dailyClaimed ? 'Come back tomorrow!' : 'Free harbor coins today'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={dailyClaimed}
            onClick={onClaimDaily}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border-2 px-3 py-1.5 font-mono text-[13px] leading-none font-bold ${
              dailyClaimed
                ? 'border-[#BEC9C2] bg-[#DAE5DE] text-[#3F4944]'
                : 'stitch-btn-primary border-[#176B53] bg-[#00513D] text-white hover:bg-[#176B53]'
            }`}
          >
            {dailyClaimed ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                <span>Claimed</span>
              </>
            ) : (
              <>
                <Gift className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                <span>+100</span>
              </>
            )}
          </button>
        </article>
      </main>

      <footer className="relative z-10 px-3 pt-2 pb-4">
        <BottomNav active="shop" coveHasAffordable={coveHasAffordable} onSelect={onNavigate} />
      </footer>
    </div>
  );
}
